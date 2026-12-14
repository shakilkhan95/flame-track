import nextEnv from "@next/env";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
  assertStagingTarget,
  beginBootstrapSignup,
  claimBootstrapAttempt,
  connectToStagingTarget,
  invalidateClaimedAttempt,
  STAGING_CLUSTER_HOSTS,
  STAGING_DATABASE_NAME,
} from "./bootstrap-state.mjs";

nextEnv.loadEnvConfig(process.cwd());
const environment = await import("../app/lib/env.js").then(({ getServerEnvironment }) => getServerEnvironment());
assertStagingTarget(environment.mongoUri, environment.databaseName);

let rejectedTargetConnects = 0;
const wrongHost = `mongodb+srv://synthetic:synthetic@not-approved.example.mongodb.net/?retryWrites=true`;
await assert.rejects(
  connectToStagingTarget(wrongHost, STAGING_DATABASE_NAME, async () => {
    rejectedTargetConnects += 1;
  }),
  /not an approved staging MongoDB target/,
);
await assert.rejects(
  connectToStagingTarget(environment.mongoUri, "flame-track", async () => {
    rejectedTargetConnects += 1;
  }),
  /not an approved staging MongoDB target/,
);
assert.equal(rejectedTargetConnects, 0, "Rejected targets must fail before invoking the connector.");
assertStagingTarget(
  `mongodb+srv://synthetic:synthetic@${STAGING_CLUSTER_HOSTS[0]}/?retryWrites=true`,
  STAGING_DATABASE_NAME,
);
console.log("Target validation tests passed (approved hostname, wrong hostname, wrong database; rejected targets did not connect).");

let client;
const testIds = Array.from({ length: 5 }, () => `flametrack-bootstrap-safety-${randomUUID()}`);
let control;
let baselineAuthCounts;
try {
  const connection = await connectToStagingTarget(
    environment.mongoUri,
    environment.databaseName,
    async () => {
      const mongo = await import("../app/lib/mongodb.js");
      if (mongo.db.databaseName !== STAGING_DATABASE_NAME) {
        throw new Error("Safety tests require the staging database.");
      }
      client = mongo.mongoClient;
      await mongo.connectToMongo();
      return mongo;
    },
  );
  client = connection.mongoClient;
  const db = connection.db;
  if (!(await db.listCollections({ name: "bootstrapControl" }, { nameOnly: true }).hasNext())) {
    throw new Error("The existing bootstrapControl collection is unavailable; the test did not create it.");
  }
  control = db.collection("bootstrapControl");
  const existingTestRecords = await control.find(
    { _id: { $in: testIds } },
    { projection: { _id: 1 } },
  ).toArray();
  assert.equal(existingTestRecords.length, 0, "Random temporary test IDs must not already exist.");
  baselineAuthCounts = {};
  for (const collectionName of ["user", "account", "session", "verification"]) {
    const exists = await db.listCollections({ name: collectionName }, { nameOnly: true }).hasNext();
    baselineAuthCounts[collectionName] = exists
      ? await db.collection(collectionName).countDocuments({})
      : 0;
  }
  assert.ok(Object.values(baselineAuthCounts).every((count) => count === 0),
    "Safety tests require empty Better Auth collections and never create auth records.");

  const concurrentClaims = await Promise.all([
    claimBootstrapAttempt(control, testIds[0], "synthetic-email-proof"),
    claimBootstrapAttempt(control, testIds[0], "synthetic-email-proof"),
  ]);
  assert.equal(concurrentClaims.filter(Boolean).length, 1, "Exactly one initial claim must win.");

  const staleId = testIds[2];
  const staleAttempt = await claimBootstrapAttempt(control, staleId, "synthetic-email-proof");
  assert.ok(staleAttempt);
  assert.equal(await invalidateClaimedAttempt(control, staleId, staleAttempt), true);
  assert.equal(await beginBootstrapSignup(control, staleId, staleAttempt), false,
    "An invalidated attempt must fail the signup gate.");
  const replacementAttempt = await claimBootstrapAttempt(control, staleId, "synthetic-email-proof");
  assert.ok(replacementAttempt);
  assert.notEqual(replacementAttempt, staleAttempt);
  const gateResults = await Promise.all([
    beginBootstrapSignup(control, staleId, staleAttempt),
    beginBootstrapSignup(control, staleId, replacementAttempt),
  ]);
  assert.equal(gateResults.filter(Boolean).length, 1, "Only the current attempt may pass the signup gate.");

  const gateId = testIds[4];
  const gateAttempt = await claimBootstrapAttempt(control, gateId, "synthetic-email-proof");
  assert.ok(gateAttempt);
  const duplicateGateResults = await Promise.all([
    beginBootstrapSignup(control, gateId, gateAttempt),
    beginBootstrapSignup(control, gateId, gateAttempt),
  ]);
  assert.equal(duplicateGateResults.filter(Boolean).length, 1,
    "The same attempt must not acquire the signup gate twice.");

  const ambiguousId = testIds[3];
  const ambiguousAttempt = await claimBootstrapAttempt(control, ambiguousId, "synthetic-email-proof");
  assert.ok(ambiguousAttempt);
  assert.equal(await beginBootstrapSignup(control, ambiguousId, ambiguousAttempt), true);
  assert.equal(await invalidateClaimedAttempt(control, ambiguousId, ambiguousAttempt), false,
    "An ambiguous signup_started attempt must never be invalidated for retry.");
  const ambiguous = await control.findOne({ _id: ambiguousId });
  assert.equal(ambiguous.status, "signup_started",
    "An empty auth state is not used to rearm an ambiguous attempt.");

  console.log("Atomic claim and signup-fencing tests passed.");
} finally {
  if (control) {
    for (const _id of testIds) await control.deleteOne({ _id });
    const leftovers = await control.find({ _id: { $in: testIds } }, { projection: { _id: 1 } }).toArray();
    assert.equal(leftovers.length, 0, "Temporary test records must be removed.");
    for (const [collectionName, baselineCount] of Object.entries(baselineAuthCounts ?? {})) {
      const exists = await client.db(STAGING_DATABASE_NAME)
        .listCollections({ name: collectionName }, { nameOnly: true })
        .hasNext();
      const finalCount = exists
        ? await client.db(STAGING_DATABASE_NAME).collection(collectionName).countDocuments({})
        : 0;
      assert.equal(finalCount, baselineCount, `Safety tests must not change ${collectionName} records.`);
    }
    console.log("Temporary bootstrapControl test records cleaned; no auth records were created.");
  }
  await client?.close().catch(() => {});
}
