import { NextFunction, Response } from "express";
import { logger } from "../config/logger";
import { AppError } from "../errors/AppError";
import { AuthenticatedRequest } from "../middleware/authMiddleware";
import { createNote, deleteNote, listNotes, Note, updateNote } from "../services/noteService";
import { NoteInput, parseNoteId, validateNoteInput } from "../validators/noteValidator";

const getUserId = (req: AuthenticatedRequest): number => {
  if (req.user === undefined) {
    throw new AppError(401, "Authentication required");
  }
  return req.user.id;
};

export const createNoteHandler = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId: number = getUserId(req);
    const input: NoteInput = validateNoteInput(req.body);
    const note: Note = await createNote(userId, input);
    logger.info({ userId, noteId: note.id }, "Note created");
    res.status(201).json(note);
  } catch (error) {
    next(error);
  }
};

export const listNotesHandler = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId: number = getUserId(req);
    const notes: Note[] = await listNotes(userId);
    res.status(200).json({ notes });
  } catch (error) {
    next(error);
  }
};

export const updateNoteHandler = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId: number = getUserId(req);
    const noteId: number = parseNoteId(req.params.id);
    const input: NoteInput = validateNoteInput(req.body);
    const note: Note = await updateNote(noteId, userId, input);
    logger.info({ userId, noteId }, "Note updated");
    res.status(200).json(note);
  } catch (error) {
    next(error);
  }
};

export const deleteNoteHandler = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId: number = getUserId(req);
    const noteId: number = parseNoteId(req.params.id);
    await deleteNote(noteId, userId);
    logger.info({ userId, noteId }, "Note deleted");
    res.status(200).json({ message: "Note deleted successfully" });
  } catch (error) {
    next(error);
  }
};