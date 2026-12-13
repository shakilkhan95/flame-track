import "server-only";

const REQUIRED_ENV_VARS = [
  "MONGODB_URI",
  "MONGODB_DB_NAME",
  "BETTER_AUTH_URL",
  "BETTER_AUTH_SECRET",
];

export function getServerEnvironment() {
  const missing = REQUIRED_ENV_VARS.filter((name) => !process.env[name]?.trim());
  if (missing.length) {
    throw new Error(`Missing required server environment variables: ${missing.join(", ")}.`);
  }

  const mongoUri = process.env.MONGODB_URI.trim();
  if (!/^mongodb(?:\+srv)?:\/\//i.test(mongoUri)) {
    throw new Error("MONGODB_URI must use the mongodb:// or mongodb+srv:// scheme.");
  }

  const databaseName = process.env.MONGODB_DB_NAME.trim();
  if (databaseName.includes(".") || databaseName.startsWith(".") || databaseName.endsWith(".") || /[/$"*<>:|?\\]/.test(databaseName)) {
    throw new Error("MONGODB_DB_NAME contains characters that are not valid for a MongoDB database name.");
  }

  try {
    const authUrl = new URL(process.env.BETTER_AUTH_URL);
    if (!["http:", "https:"].includes(authUrl.protocol)) throw new Error();
  } catch {
    throw new Error("BETTER_AUTH_URL must be a valid HTTP or HTTPS URL.");
  }

  if (process.env.BETTER_AUTH_SECRET.trim().length < 32) {
    throw new Error("BETTER_AUTH_SECRET must be at least 32 characters long.");
  }

  return {
    mongoUri,
    databaseName,
    betterAuthUrl: process.env.BETTER_AUTH_URL.trim(),
    betterAuthSecret: process.env.BETTER_AUTH_SECRET,
  };
}
