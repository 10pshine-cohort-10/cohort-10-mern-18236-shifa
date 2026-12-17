import { pool } from "../config/database";

export type UserRow = {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  token_version: number;
  created_at: Date;
};

const USER_COLUMNS = "id, name, email, password_hash, token_version, created_at";

export const findUserByEmail = (email: string): Promise<UserRow | undefined> =>
  pool
    .query<UserRow>(`SELECT ${USER_COLUMNS} FROM users WHERE email = $1`, [email])
    .then((result) => result.rows[0]);

export const findUserById = (id: number): Promise<UserRow | undefined> =>
  pool
    .query<UserRow>(`SELECT ${USER_COLUMNS} FROM users WHERE id = $1`, [id])
    .then((result) => result.rows[0]);

export const createUser = (name: string, email: string, passwordHash: string): Promise<UserRow> =>
  pool
    .query<UserRow>(
      `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING ${USER_COLUMNS}`,
      [name, email, passwordHash]
    )
    .then((result) => result.rows[0]);

export const incrementTokenVersion = (id: number, expectedVersion: number): Promise<boolean> =>
  pool
    .query(
      "UPDATE users SET token_version = token_version + 1 WHERE id = $1 AND token_version = $2",
      [id, expectedVersion]
    )
    .then((result) => result.rowCount === 1);