import dotenv from "dotenv";

dotenv.config();

const MIN_JWT_SECRET_LENGTH: number = 32;
const PLACEHOLDER_SECRETS: string[] = ["your_jwt_secret_here", "changeme", "secret"];

interface DatabaseConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  name: string;
}

interface EnvConfig {
  nodeEnv: string;
  isProduction: boolean;
  port: number;
  jwtSecret: string;
  trustProxy: boolean | number;
  db: DatabaseConfig;
}

const getRequired = (key: string): string => {
  const value: string | undefined = process.env[key];
  if (value === undefined || value.trim() === "") {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
};

const getPort = (key: string, fallback: number): number => {
  const raw: string | undefined = process.env[key];
  if (raw === undefined || raw.trim() === "") {
    return fallback;
  }
  const port: number = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`${key} must be a valid port number`);
  }
  return port;
};

const getJwtSecret = (): string => {
  const secret: string = getRequired("JWT_SECRET");
  if (secret.length < MIN_JWT_SECRET_LENGTH) {
    throw new Error(`JWT_SECRET must be at least ${MIN_JWT_SECRET_LENGTH} characters long`);
  }
  if (PLACEHOLDER_SECRETS.includes(secret.toLowerCase())) {
    throw new Error("JWT_SECRET must not be a placeholder value");
  }
  return secret;
};

// TRUST_PROXY: "false" (default), "true", or the number of proxies in front of the app.
// Needed behind a reverse proxy so rate limiting and HTTPS checks see the real client.
const getTrustProxy = (): boolean | number => {
  const raw: string | undefined = process.env.TRUST_PROXY;
  if (raw === undefined || raw.trim() === "" || raw === "false") {
    return false;
  }
  if (raw === "true") {
    return true;
  }
  const hops: number = Number(raw);
  if (!Number.isInteger(hops) || hops < 0) {
    throw new Error("TRUST_PROXY must be true, false or a non-negative integer");
  }
  return hops;
};

const nodeEnv: string = process.env.NODE_ENV ?? "development";

export const env: EnvConfig = {
  nodeEnv,
  isProduction: nodeEnv === "production",
  port: getPort("PORT", 5000),
  jwtSecret: getJwtSecret(),
  trustProxy: getTrustProxy(),
  db: {
    host: getRequired("DB_HOST"),
    port: getPort("DB_PORT", 5432),
    user: getRequired("DB_USER"),
    password: getRequired("DB_PASSWORD"),
    name: getRequired("DB_NAME"),
  },
};