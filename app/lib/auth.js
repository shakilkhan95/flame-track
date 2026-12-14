import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { db, mongoClient } from "./mongodb";
import { getServerEnvironment } from "./env";

const { betterAuthSecret, betterAuthUrl } = getServerEnvironment();

export const auth = betterAuth({
  baseURL: betterAuthUrl,
  secret: betterAuthSecret,
  database: mongodbAdapter(db, {
    client: mongoClient,
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
  },
});
