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
  allowInsecureHttp: boolean;
  port: number;
  jwtSecret: string;
  trustProxy: false | number | string;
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

// TRUST_PROXY: "false" (default), the exact number of trusted proxy hops (for example 1),
// or a comma-separated list of trusted proxy IPs/CIDRs (for example "10.0.0.1,10.0.0.0/8").
// "true" is rejected on purpose: it trusts any X-Forwarded-* header, so a client could fake
// HTTPS or its own IP. Only use this when the app port is reachable only through the proxy,
// and the proxy overwrites (not appends) X-Forwarded-For and X-Forwarded-Proto.
const getTrustProxy = (): false | number | string => {
  const raw: string = (process.env.TRUST_PROXY ?? "").trim();
  if (raw === "" || raw === "false") {
    return false;
  }
  if (raw === "true") {
    throw new Error("TRUST_PROXY=true is not allowed; use a hop count or trusted proxy IPs");
  }
  if (/^\d+$/.test(raw)) {
    const hops: number = Number(raw);
    if (hops < 1) {
      throw new Error("TRUST_PROXY hop count must be at least 1");
    }
    return hops;
  }
  return raw;
};

const nodeEnv: string = process.env.NODE_ENV ?? "production";
export const env: EnvConfig = {
  nodeEnv,
  isProduction: nodeEnv === "production",
  allowInsecureHttp: nodeEnv === "development" || nodeEnv === "test",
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