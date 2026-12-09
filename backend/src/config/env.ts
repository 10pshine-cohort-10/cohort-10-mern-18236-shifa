import dotenv from "dotenv";

dotenv.config();

interface DatabaseConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  name: string;
}

interface EnvConfig {
  nodeEnv: string;
  port: number;
  db: DatabaseConfig;
}

const getRequired = (key: string): string => {
  const value = process.env[key];
  if (value === undefined || value.trim() === "") {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
};

const getPort = (key: string, fallback: number): number => {
  const raw = process.env[key];
  if (raw === undefined || raw.trim() === "") {
    return fallback;
  }
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`${key} must be a valid port number`);
  }
  return port;
};

export const env: EnvConfig = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: getPort("PORT", 5000),
  db: {
    host: getRequired("DB_HOST"),
    port: getPort("DB_PORT", 5432),
    user: getRequired("DB_USER"),
    password: getRequired("DB_PASSWORD"),
    name: getRequired("DB_NAME"),
  },
};