import "server-only";

import { MongoClient } from "mongodb";
import { getServerEnvironment } from "./env.js";

const CONNECTION_KEY = Symbol.for("flametrack.mongodb.connection");

function getConnectionState() {
  if (!globalThis[CONNECTION_KEY]) {
    globalThis[CONNECTION_KEY] = { client: null, promise: null, mongoUri: null, databaseName: null };
  }
  return globalThis[CONNECTION_KEY];
}

function getConfiguredClient() {
  const { mongoUri, databaseName } = getServerEnvironment();
  const state = getConnectionState();

  if (state.client && (state.mongoUri !== mongoUri || state.databaseName !== databaseName)) {
    throw new Error("MongoDB database configuration changed after the shared client was initialized.");
  }

  if (!state.client) {
    state.client = new MongoClient(mongoUri);
    state.mongoUri = mongoUri;
    state.databaseName = databaseName;
  }

  return { client: state.client, db: state.client.db(databaseName), state };
}

const configuredConnection = getConfiguredClient();

export const mongoClient = configuredConnection.client;
export const db = configuredConnection.db;

export async function connectToMongo() {
  const { client, db: database, state } = getConfiguredClient();

  if (!state.promise) {
    state.promise = client.connect().then(() => client).catch((error) => {
      state.promise = null;
      const safeError = new Error("Unable to connect to the configured MongoDB database.");
      safeError.mongoErrorName = typeof error?.name === "string" ? error.name : "UnknownMongoError";
      if (typeof error?.code === "string" || typeof error?.code === "number") {
        safeError.mongoErrorCode = error.code;
      }
      throw safeError;
    });
  }

  await state.promise;
  return { client, db: database };
}
