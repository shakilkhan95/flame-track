import "server-only";

import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { db, mongoClient } from "./mongodb.js";
import { getServerEnvironment } from "./env.js";

const { betterAuthSecret, betterAuthUrl } = getServerEnvironment();

// This instance is imported only by the local bootstrap CLI, never by a route.
export const bootstrapAuth = betterAuth({
  baseURL: betterAuthUrl,
  secret: betterAuthSecret,
  database: mongodbAdapter(db, { client: mongoClient }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: false,
    autoSignIn: false,
  },
  logger: { disabled: true },
});
