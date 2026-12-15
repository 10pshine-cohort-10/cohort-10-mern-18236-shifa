import { pool, closeDatabase } from "../config/database";
import { logger } from "../config/logger";

const createTablesSql = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  token_version INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS notes (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notes_user_id ON notes(user_id);
`;

const initDatabase = async (): Promise<void> => {
  try {
    await pool.query(createTablesSql);
    logger.info("Database tables are ready");
  } catch (error) {
    logger.error({ err: error }, "Failed to create database tables");
    process.exitCode = 1;
  } finally {
    try {
      await closeDatabase();
    } catch (error) {
      logger.error({ err: error }, "Failed to close the database connection");
      process.exitCode = 1;
    }
  }
};

void initDatabase();