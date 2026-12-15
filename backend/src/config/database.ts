import { Pool } from "pg";
import { env } from "./env";
import { logger } from "./logger";

export const pool: Pool = new Pool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.name,
  max: 10,
  connectionTimeoutMillis: 5000,
  query_timeout: 5000,
});

pool.on("error", (error: Error) => {
  logger.error({ err: error }, "Unexpected database pool error");
});

export const checkDatabaseConnection = async (): Promise<boolean> => {
  try {
    await pool.query("SELECT 1");
    return true;
  } catch (error) {
    logger.error({ err: error }, "Database connection check failed");
    return false;
  }
};

export const closeDatabase = async (): Promise<void> => {
  await pool.end();
};