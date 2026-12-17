import { QueryResult } from "pg";
import { pool } from "../config/database";
import { logger } from "../config/logger";

export type UserRow = {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  token_version: number;
  created_at: Date;
};

const USER_COLUMNS: string = "id, name, email, password_hash, token_version, created_at";

// Logs which query failed, then rethrows the original error unchanged
// (so PostgreSQL codes like 23505 still reach the service and become 409).
const logQueryError = (error: unknown, query: string): void => {
  const code: unknown =
    typeof error === "object" && error !== null ? (error as { code?: unknown }).code : undefined;
  logger.debug({ query, code }, "Database query failed");
};

export const findUserByEmail = async (email: string): Promise<UserRow | undefined> => {
  try {
    const result: QueryResult<UserRow> = await pool.query<UserRow>(
      `SELECT ${USER_COLUMNS} FROM users WHERE email = $1`,
      [email]
    );
    return result.rows[0];
  } catch (error) {
    logQueryError(error, "findUserByEmail");
    throw error;
  }
};

export const findUserById = async (id: number): Promise<UserRow | undefined> => {
  try {
    const result: QueryResult<UserRow> = await pool.query<UserRow>(
      `SELECT ${USER_COLUMNS} FROM users WHERE id = $1`,
      [id]
    );
    return result.rows[0];
  } catch (error) {
    logQueryError(error, "findUserById");
    throw error;
  }
};

export const createUser = async (
  name: string,
  email: string,
  passwordHash: string
): Promise<UserRow> => {
  try {
    const result: QueryResult<UserRow> = await pool.query<UserRow>(
      `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING ${USER_COLUMNS}`,
      [name, email, passwordHash]
    );
    const user: UserRow | undefined = result.rows[0];
    if (user === undefined) {
      throw new Error("User insert returned no row");
    }
    return user;
  } catch (error) {
    logQueryError(error, "createUser");
    throw error;
  }
};

export const incrementTokenVersion = async (
  id: number,
  expectedVersion: number
): Promise<boolean> => {
  try {
    const result: QueryResult = await pool.query(
      "UPDATE users SET token_version = token_version + 1 WHERE id = $1 AND token_version = $2",
      [id, expectedVersion]
    );
    return result.rowCount === 1;
  } catch (error) {
    logQueryError(error, "incrementTokenVersion");
    throw error;
  }
};