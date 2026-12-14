import nextEnv from "@next/env";
import { createHmac } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import {
  assertStagingTarget,
  beginBootstrapSignup,
  claimBootstrapAttempt,
  completeBootstrapAttempt,
  connectToStagingTarget,
  invalidateClaimedAttempt,
  STAGING_DATABASE_NAME,
} from "./bootstrap-state.mjs";

const BOOTSTRAP_ID = "flametrack-initial-technician-v1";
const USER_COLLECTION = "user";
const ACCOUNT_COLLECTION = "account";
const SESSION_COLLECTION = "session";
const VERIFICATION_COLLECTION = "verification";
const AUTH_COLLECTIONS = [
  USER_COLLECTION,
  ACCOUNT_COLLECTION,
  SESSION_COLLECTION,
  VERIFICATION_COLLECTION,
];
const REQUIRED_EMAIL_INDEX = "user_email_uidx";

class BootstrapError extends Error {}

function printUsage() {
  stdout.write(
    "Usage: npm run bootstrap:technician [-- --recover]\n" +
      "Creates the single initial technician in the flametrack_staging database.\n" +
      "Use --recover to inspect or invalidate a pre-signup claim; ambiguous signup attempts cannot be retried automatically.\n",
  );
}

function delay(milliseconds) {
  return new Promise((resolveDelay) => setTimeout(resolveDelay, milliseconds));
}

async function promptLine(prompt) {
  const readline = createInterface({ input: stdin, output: stdout });
  try {
    return await readline.question(prompt);
  } finally {
    readline.close();
  }
}

function promptHidden(prompt) {
  if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
    throw new BootstrapError("Run the bootstrap command in an interactive terminal.");
  }

  return new Promise((resolvePassword, rejectPassword) => {
    let password = "";
    const finish = (error) => {
      stdin.off("data", onData);
      stdin.setRawMode(false);
      stdout.write("\n");
      if (error) rejectPassword(error);
      else resolvePassword(password);
    };
    const onData = (chunk) => {
      for (const character of String(chunk)) {
        if (character === "\u0003" || character === "\u0004") {
          finish(new BootstrapError("Password entry cancelled."));
          return;
        }
        if (character === "\r" || character === "\n") {
          finish();
          return;
        }
        if (character === "\u007f" || character === "\b") {
          password = password.slice(0, -1);
          continue;
        }
        if (character >= " ") password += character;
      }
    };

    stdout.write(prompt);
    stdin.setEncoding("utf8");
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on("data", onData);
  });
}

async function collectionExists(db, name) {
  return db.listCollections({ name }, { nameOnly: true }).hasNext();
}

async function getAuthCollectionCounts(db) {
  const counts = {};
  for (const name of AUTH_COLLECTIONS) {
    counts[name] = (await collectionExists(db, name))
      ? await db.collection(name).countDocuments({})
      : 0;
  }
  return counts;
}

function hasAuthRecords(counts) {
  return AUTH_COLLECTIONS.some((name) => counts[name] !== 0);
}

async function waitForUniqueEmailIndex(db) {
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    if (await collectionExists(db, USER_COLLECTION)) {
      try {
        const indexes = await db.collection(USER_COLLECTION).listIndexes().toArray();
        if (indexes.some((index) =>
          index.name === REQUIRED_EMAIL_INDEX &&
          index.unique === true &&
          Object.keys(index.key).length === 1 &&
          index.key.email === 1
        )) return;
      } catch {
        // The adapter may still be creating its user collection/index.
      }
    }
    await delay(200);
  }
  throw new BootstrapError("Better Auth's unique user email index is not ready; no account was created.");
}

async function getBootstrapControl(db) {
  if (!(await collectionExists(db, "bootstrapControl"))) {
    throw new BootstrapError("The existing bootstrapControl collection is unavailable; it was not created.");
  }
  return db.collection("bootstrapControl");
}

async function markCompleted(control, attemptId, userId) {
  if (!(await completeBootstrapAttempt(control, BOOTSTRAP_ID, attemptId, userId))) {
    throw new BootstrapError("The account was created, but its bootstrap claim changed; inspect before continuing.");
  }
}

async function verifySingleTechnician(db, expectedEmail, expectedId) {
  const users = await db.collection(USER_COLLECTION)
    .find({}, { projection: { _id: 1, email: 1 } })
    .toArray();
  if (users.length !== 1) throw new BootstrapError("Bootstrap verification did not find exactly one user.");

  const [user] = users;
  if (user.email !== expectedEmail || String(user._id) !== String(expectedId)) {
    throw new BootstrapError("Bootstrap verification found a different user than the account just created.");
  }

  const counts = await getAuthCollectionCounts(db);
  const credentials = await db.collection(ACCOUNT_COLLECTION).countDocuments({
    userId: user._id,
    providerId: "credential",
  });
  if (counts.account !== 1 || credentials !== 1 || counts.session !== 0 || counts.verification !== 0) {
    throw new BootstrapError("Bootstrap verification found unexpected authentication records.");
  }
  return String(user._id);
}

function createEmailProof(email, secret) {
  return createHmac("sha256", secret).update(email).digest("hex");
}

async function claimBootstrap(control, emailProof) {
  const attemptId = await claimBootstrapAttempt(control, BOOTSTRAP_ID, emailProof);
  if (!attemptId) {
    throw new BootstrapError("Another operator changed the bootstrap claim; no account was created by this attempt.");
  }
  return attemptId;
}

async function bootstrap(db, bootstrapAuth, control, secret) {
  const priorControl = await control.findOne({ _id: BOOTSTRAP_ID }, { projection: { _id: 1, status: 1 } });
  if (priorControl && priorControl.status !== "invalidated") {
    throw new BootstrapError("Bootstrap is already claimed or complete; use --recover to inspect it.");
  }

  let counts = await getAuthCollectionCounts(db);
  if (hasAuthRecords(counts)) {
    throw new BootstrapError("Authentication records already exist; bootstrap refused without changing them.");
  }

  const name = (await promptLine("Technician name: ")).trim();
  const email = (await promptLine("Technician email: ")).trim().toLowerCase();
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new BootstrapError("Enter a technician name and valid email address. No bootstrap claim was acquired.");
  }
  let password = await promptHidden("Password (input hidden): ");
  if (password.length < 8 || password.length > 128) {
    password = "";
    throw new BootstrapError("Password length must meet Better Auth's configured 8–128 character limits. No bootstrap claim was acquired.");
  }

  counts = await getAuthCollectionCounts(db);
  if (hasAuthRecords(counts)) {
    password = "";
    throw new BootstrapError("Authentication records changed during credential entry; bootstrap was not claimed.");
  }

  let attemptId;
  try {
    attemptId = await claimBootstrap(control, createEmailProof(email, secret));
  } catch (error) {
    password = "";
    throw error;
  }

  counts = await getAuthCollectionCounts(db);
  if (hasAuthRecords(counts)) {
    await invalidateClaimedAttempt(control, BOOTSTRAP_ID, attemptId);
    password = "";
    throw new BootstrapError("Authentication records changed after the claim; no sign-up was attempted. Inspect with --recover.");
  }

  if (!(await beginBootstrapSignup(control, BOOTSTRAP_ID, attemptId))) {
    password = "";
    throw new BootstrapError("This attempt no longer owns the signup gate; no signup was attempted.");
  }

  let result;
  try {
    result = await bootstrapAuth.api.signUpEmail({
      body: { name, email, password },
    });
  } catch {
    password = "";
    throw new BootstrapError("Better Auth could not confirm technician creation. The claim remains signup_started; inspect it before any retry.");
  }
  password = "";

  if (!result?.user?.id) {
    throw new BootstrapError("Better Auth returned no created-user identity. The claim remains signup_started; inspect it before any retry.");
  }

  const userId = await verifySingleTechnician(db, email, result.user.id);
  await markCompleted(control, attemptId, userId);
  stdout.write("Technician created and verified. Bootstrap is complete; public signup remains disabled.\n");
}

async function recover(db, control, secret) {
  const state = await control.findOne({ _id: BOOTSTRAP_ID });
  if (!state) {
    stdout.write("No bootstrap claim exists; there is nothing to recover.\n");
    return;
  }

  const users = (await collectionExists(db, USER_COLLECTION))
    ? await db.collection(USER_COLLECTION)
      .find({}, { projection: { _id: 1, email: 1 } })
      .toArray()
    : [];
  const counts = await getAuthCollectionCounts(db);

  if (users.length === 1) {
    const [user] = users;
    const emailMatchesAttempt =
      typeof user.email === "string" &&
      createEmailProof(user.email, secret) === state.emailProof;
    const linkedCredentialAccounts = await db.collection(ACCOUNT_COLLECTION).countDocuments({
      userId: user._id,
      providerId: "credential",
    });
    if (
      state.status === "signup_started" &&
      counts.user === 1 && counts.account === 1 && linkedCredentialAccounts === 1 &&
      counts.session === 0 && counts.verification === 0 && emailMatchesAttempt
    ) {
      await markCompleted(control, state.attemptId, String(user._id));
      stdout.write("Existing bootstrap account verified and marked complete; no account was created or changed.\n");
      return;
    }
    if (
      state.status === "completed" && counts.user === 1 && counts.account === 1 &&
      linkedCredentialAccounts === 1 && counts.session === 0 && counts.verification === 0 && emailMatchesAttempt
    ) {
      stdout.write("Bootstrap is already complete and its single account is present.\n");
      return;
    }
    throw new BootstrapError("Authentication state does not match the bootstrap claim. Stop for manual operator review.");
  }

  if (users.length !== 0 || counts.account !== 0 || counts.session !== 0 || counts.verification !== 0) {
    throw new BootstrapError("Authentication state is not empty or has multiple users. No records were changed; stop for manual review.");
  }
  if (state.status === "signup_started") {
    throw new BootstrapError("Signup may still be executing. Empty collections cannot prove it stopped; automatic recovery is refused.");
  }
  if (state.status === "claimed") {
    if (hasAuthRecords(counts)) {
      throw new BootstrapError("Authentication records exist while signup has not started. No state changed; inspect manually.");
    }
    stdout.write("No Better Auth records exist and the attempt has not entered signup.\n");
    const confirmation = await promptLine("Type INVALIDATE to fence this attempt and permit a new claim, or anything else to stop: ");
    if (confirmation !== "INVALIDATE") {
      stdout.write("Recovery cancelled. The claimed attempt remains unchanged.\n");
      return;
    }
    if (!(await invalidateClaimedAttempt(control, BOOTSTRAP_ID, state.attemptId))) {
      throw new BootstrapError("The attempt changed state during recovery. No retry was authorized.");
    }
    stdout.write("The pre-signup attempt was atomically invalidated. Its stale signup gate can no longer pass. Run bootstrap again to claim it.\n");
    return;
  }
  if (state.status === "invalidated") {
    if (hasAuthRecords(counts)) {
      throw new BootstrapError("Authentication records exist after invalidation. No retry was authorized; inspect manually.");
    }
    stdout.write("The prior attempt is invalidated and cannot pass its signup gate. A new attempt may claim the control.\n");
    return;
  }
  throw new BootstrapError("Bootstrap state is ambiguous or terminal. No records were changed; stop for manual review.");
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--help")) return printUsage();
  if (args.some((arg) => arg !== "--recover") || args.filter((arg) => arg === "--recover").length > 1) {
    throw new BootstrapError("Unsupported arguments. Use --help for local operator instructions.");
  }
  if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
    throw new BootstrapError("Run the bootstrap command in an interactive terminal.");
  }

  let mongoClient;
  try {
    nextEnv.loadEnvConfig(process.cwd());
    const { getServerEnvironment } = await import("../app/lib/env.js");
    const environment = getServerEnvironment();
    assertStagingTarget(environment.mongoUri, environment.databaseName);
    const connection = await connectToStagingTarget(
      environment.mongoUri,
      environment.databaseName,
      async () => {
        const candidate = await import("../app/lib/mongodb.js");
        if (candidate.db.databaseName !== STAGING_DATABASE_NAME) {
          throw new BootstrapError("Resolved MongoDB database is not the approved staging database; no connection was opened.");
        }
        await candidate.connectToMongo();
        if (candidate.db.databaseName !== STAGING_DATABASE_NAME) {
          throw new BootstrapError("Connected MongoDB database is not the approved staging database; bootstrap stopped.");
        }
        return candidate;
      },
    );
    const { db } = connection;
    mongoClient = connection.mongoClient;

    const { bootstrapAuth } = await import("../app/lib/auth-bootstrap.js");
    await waitForUniqueEmailIndex(db);
    const control = await getBootstrapControl(db);

    if (args.includes("--recover")) await recover(db, control, environment.betterAuthSecret);
    else await bootstrap(db, bootstrapAuth, control, environment.betterAuthSecret);
  } finally {
    await mongoClient?.close().catch(() => {});
  }
}

main().catch((error) => {
  const message = error instanceof BootstrapError
    ? error.message
    : "Bootstrap stopped. Credentials and database settings were not logged. If a claim was acquired, inspect with --recover before retrying.";
  stdout.write(`${message}\n`);
  process.exitCode = 1;
});
