import { randomUUID } from "node:crypto";

export const STAGING_DATABASE_NAME = "flametrack_staging";
export const STAGING_CLUSTER_HOSTS = Object.freeze([
  "cluster0.ivw10kl.mongodb.net",
]);
const STATE_WRITE_OPTIONS = { writeConcern: { w: "majority" } };

export function assertStagingTarget(mongoUri, databaseName) {
  let parsed;
  try {
    parsed = new URL(mongoUri);
  } catch {
    throw new Error("Bootstrap target is not an approved staging MongoDB target.");
  }

  const host = parsed.hostname.toLowerCase();
  if (
    parsed.protocol !== "mongodb+srv:" ||
    parsed.port ||
    !STAGING_CLUSTER_HOSTS.includes(host) ||
    databaseName !== STAGING_DATABASE_NAME
  ) {
    throw new Error("Bootstrap target is not an approved staging MongoDB target.");
  }
  return { host, databaseName };
}

export async function connectToStagingTarget(mongoUri, databaseName, connect) {
  assertStagingTarget(mongoUri, databaseName);
  return connect();
}

export async function claimBootstrapAttempt(control, controlId, emailProof) {
  const attemptId = randomUUID();
  const now = new Date();
  const current = await control.findOne(
    { _id: controlId },
    { projection: { status: 1, attemptId: 1 } },
  );

  if (!current) {
    try {
      await control.insertOne(
        {
          _id: controlId,
          status: "claimed",
          attemptId,
          emailProof,
          claimedAt: now,
          updatedAt: now,
        },
        STATE_WRITE_OPTIONS,
      );
      return attemptId;
    } catch (error) {
      if (error?.code === 11000) return null;
      throw error;
    }
  }

  if (current.status !== "invalidated") return null;

  const result = await control.updateOne(
    { _id: controlId, status: "invalidated", attemptId: current.attemptId },
    {
      $set: {
        status: "claimed",
        attemptId,
        emailProof,
        claimedAt: now,
        updatedAt: now,
      },
      $unset: { signupStartedAt: "", invalidatedAt: "", userId: "", completedAt: "" },
    },
    STATE_WRITE_OPTIONS,
  );
  return result.matchedCount === 1 ? attemptId : null;
}

export async function beginBootstrapSignup(control, controlId, attemptId) {
  const now = new Date();
  const result = await control.updateOne(
    { _id: controlId, status: "claimed", attemptId },
    { $set: { status: "signup_started", signupStartedAt: now, updatedAt: now } },
    STATE_WRITE_OPTIONS,
  );
  return result.matchedCount === 1;
}

export async function invalidateClaimedAttempt(control, controlId, attemptId) {
  const now = new Date();
  const result = await control.updateOne(
    { _id: controlId, status: "claimed", attemptId },
    { $set: { status: "invalidated", invalidatedAt: now, updatedAt: now } },
    STATE_WRITE_OPTIONS,
  );
  return result.matchedCount === 1;
}

export async function completeBootstrapAttempt(control, controlId, attemptId, userId) {
  const now = new Date();
  const result = await control.updateOne(
    { _id: controlId, status: "signup_started", attemptId },
    { $set: { status: "completed", userId, completedAt: now, updatedAt: now } },
    STATE_WRITE_OPTIONS,
  );
  return result.matchedCount === 1;
}
