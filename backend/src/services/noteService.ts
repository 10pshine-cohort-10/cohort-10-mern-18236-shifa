import { logger } from "../config/logger";
import { AppError } from "../errors/AppError";
import {
  createNote as insertNote,
  deleteNote as removeNote,
  findNotesByUserId,
  NoteRow,
  updateNote as saveNote,
} from "../repositories/noteRepository";
import { NoteInput } from "../validators/noteValidator";

export interface Note {
  id: number;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

const NOTE_NOT_FOUND_MESSAGE: string = "Note not found";

const toNote = (row: NoteRow): Note => ({
  id: row.id,
  title: row.title,
  content: row.content,
  createdAt: row.created_at.toISOString(),
  updatedAt: row.updated_at.toISOString(),
});


const logUnexpected = (error: unknown, action: string, context: Record<string, number>): void => {
  if (!(error instanceof AppError)) {
    logger.error({ err: error, ...context }, `Unexpected error during ${action}`);
  }
};

export const createNote = async (userId: number, input: NoteInput): Promise<Note> => {
  try {
    const row: NoteRow = await insertNote(userId, input);
    return toNote(row);
  } catch (error) {
    logUnexpected(error, "note create", { userId });
    throw error;
  }
};

export const listNotes = async (userId: number): Promise<Note[]> => {
  try {
    const rows: NoteRow[] = await findNotesByUserId(userId);
    return rows.map(toNote);
  } catch (error) {
    logUnexpected(error, "note list", { userId });
    throw error;
  }
};

export const updateNote = async (
  noteId: number,
  userId: number,
  input: NoteInput
): Promise<Note> => {
  try {
    const row: NoteRow | undefined = await saveNote(noteId, userId, input);
    if (row === undefined) {
      throw new AppError(404, NOTE_NOT_FOUND_MESSAGE);
    }
    return toNote(row);
  } catch (error) {
    logUnexpected(error, "note update", { userId, noteId });
    throw error;
  }
};

export const deleteNote = async (noteId: number, userId: number): Promise<void> => {
  try {
    const wasDeleted: boolean = await removeNote(noteId, userId);
    if (!wasDeleted) {
      throw new AppError(404, NOTE_NOT_FOUND_MESSAGE);
    }
  } catch (error) {
    logUnexpected(error, "note delete", { userId, noteId });
    throw error;
  }
};