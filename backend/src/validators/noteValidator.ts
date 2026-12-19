import { AppError } from "../errors/AppError";

const NUL_CHARACTER: string = "\u0000";
const MAX_TITLE_LENGTH: number = 255;
const MAX_CONTENT_LENGTH: number = 50000;
const MAX_NOTE_ID: number = 2147483647;
const NOTE_ID_PATTERN: RegExp = /^[1-9]\d{0,9}$/;

export interface NoteInput {
  title: string;
  content: string;
}

const toRecord = (body: unknown): Record<string, unknown> => {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new AppError(400, "Request body must be a JSON object");
  }
  return body as Record<string, unknown>;
};

const readTitle = (value: unknown): string => {
  if (typeof value !== "string") {
    throw new AppError(400, "Title is required");
  }
  if (value.includes(NUL_CHARACTER)) {
    throw new AppError(400, "Title contains invalid characters");
  }
  const title: string = value.trim();
  if (title.length === 0 || title.length > MAX_TITLE_LENGTH) {
    throw new AppError(400, `Title must be between 1 and ${MAX_TITLE_LENGTH} characters`);
  }
  return title;
};

const readContent = (value: unknown): string => {
  if (value === undefined) {
    return "";
  }
  if (typeof value !== "string") {
    throw new AppError(400, "Content must be a string");
  }
  if (value.includes(NUL_CHARACTER)) {
    throw new AppError(400, "Content contains invalid characters");
  }
  if (value.length > MAX_CONTENT_LENGTH) {
    throw new AppError(400, `Content must be at most ${MAX_CONTENT_LENGTH} characters`);
  }
  return value;
};

export const validateNoteInput = (body: unknown): NoteInput => {
  const data: Record<string, unknown> = toRecord(body);
  return { title: readTitle(data.title), content: readContent(data.content) };
};

export const parseNoteId = (value: unknown): number => {
  if (typeof value !== "string" || !NOTE_ID_PATTERN.test(value)) {
    throw new AppError(400, "Note id must be a positive integer");
  }
  const id: number = Number(value);
  if (id > MAX_NOTE_ID) {
    throw new AppError(400, "Note id must be a positive integer");
  }
  return id;
};