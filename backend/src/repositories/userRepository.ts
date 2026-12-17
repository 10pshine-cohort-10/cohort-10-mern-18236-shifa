import { QueryResult } from "pg";
import { pool } from "../config/database";

export type UserRow = {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  token_version: number;
  created_at: Date;
};

const USER_COLUMNS: string = "id, name, email, password_hash, token_version, created_at";

export const findUserByEmail = async (email: string): Promise<UserRow | undefined> => {
  const result: QueryResult<UserRow> = await pool.query<UserRow>(
    `SELECT ${USER_COLUMNS} FROM users WHERE email = $1`,
    [email]
  );
  return result.rows[0];
};

export const findUserById = async (id: number): Promise<UserRow | undefined> => {
  const result: QueryResult<UserRow> = await pool.query<UserRow>(
    `SELECT ${USER_COLUMNS} FROM users WHERE id = $1`,
    [id]
  );
  return result.rows[0];
};

export const createUser = async (
  name: string,
  email: string,
  passwordHash: string
): Promise<UserRow> => {
  const result: QueryResult<UserRow> = await pool.query<UserRow>(
    `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING ${USER_COLUMNS}`,
    [name, email, passwordHash]
  );
  const user: UserRow | undefined = result.rows[0];
  if (user === undefined) {
    throw new Error("User insert returned no row");
  }
  return user;
};

export const incrementTokenVersion = async (
  id: number,
  expectedVersion: number
): Promise<boolean> => {
  const result: QueryResult = await pool.query(
    "UPDATE users SET token_version = token_version + 1 WHERE id = $1 AND token_version = $2",
    [id, expectedVersion]
  );
  return result.rowCount === 1;
};
