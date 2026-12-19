import { QueryResult } from "pg";
import { pool } from "../config/database";
import { logger } from "../config/logger";
import { NoteInput } from "../validators/noteValidator";

export type NoteRow = {
  id: number;
  user_id: number;
  title: string;
  content: string;
  created_at: Date;
  updated_at: Date;
};

const NOTE_COLUMNS: string = "id, user_id, title, content, created_at, updated_at";

const logQueryError = (error: unknown, query: string): void => {
  const code: unknown =
    typeof error === "object" && error !== null ? (error as { code?: unknown }).code : undefined;
  logger.debug({ query, code }, "Database query failed");
};

export const createNote = async (userId: number, input: NoteInput): Promise<NoteRow> => {
  try {
    const result: QueryResult<NoteRow> = await pool.query<NoteRow>(
      `INSERT INTO notes (user_id, title, content) VALUES ($1, $2, $3) RETURNING ${NOTE_COLUMNS}`,
      [userId, input.title, input.content]
    );
    const note: NoteRow | undefined = result.rows[0];
    if (note === undefined) {
      throw new Error("Note insert returned no row");
    }
    return note;
  } catch (error) {
    logQueryError(error, "createNote");
    throw error;
  }
};

export const findNotesByUserId = async (userId: number): Promise<NoteRow[]> => {
  try {
    const result: QueryResult<NoteRow> = await pool.query<NoteRow>(
      `SELECT ${NOTE_COLUMNS} FROM notes WHERE user_id = $1 ORDER BY updated_at DESC, id DESC`,
      [userId]
    );
    return result.rows;
  } catch (error) {
    logQueryError(error, "findNotesByUserId");
    throw error;
  }
};

export const updateNote = async (
  id: number,
  userId: number,
  input: NoteInput
): Promise<NoteRow | undefined> => {
  try {
    const result: QueryResult<NoteRow> = await pool.query<NoteRow>(
      `UPDATE notes SET title = $1, content = $2, updated_at = NOW()
       WHERE id = $3 AND user_id = $4
       RETURNING ${NOTE_COLUMNS}`,
      [input.title, input.content, id, userId]
    );
    return result.rows[0];
  } catch (error) {
    logQueryError(error, "updateNote");
    throw error;
  }
};

export const deleteNote = async (id: number, userId: number): Promise<boolean> => {
  try {
    const result: QueryResult = await pool.query(
      "DELETE FROM notes WHERE id = $1 AND user_id = $2",
      [id, userId]
    );
    return result.rowCount === 1;
  } catch (error) {
    logQueryError(error, "deleteNote");
    throw error;
  }
};