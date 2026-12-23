import type { NoteInput } from "../services/noteService";

// Same rules as the backend (backend/src/validators/noteValidator.ts).
export const MAX_TITLE_LENGTH: number = 255;
export const MAX_CONTENT_LENGTH: number = 50000;
const NUL_CHARACTER: string = "\u0000";
const EMPTY_EDITOR_PATTERN: RegExp = /^(<p>\s*<\/p>)*$/i;

export interface NoteFormErrors {
  title?: string;
  content?: string;
}

/** An empty editor gives "<p></p>"; treat that (and only whitespace) as no content. */
export const normalizeContent = (html: string): string =>
  EMPTY_EDITOR_PATTERN.test(html.trim()) ? "" : html;

export const validateNoteForm = (input: NoteInput): NoteFormErrors => {
  const errors: NoteFormErrors = {};
  const title: string = input.title.trim();
  if (input.title.includes(NUL_CHARACTER)) {
    errors.title = "Title contains invalid characters";
  } else if (title.length === 0 || title.length > MAX_TITLE_LENGTH) {
    errors.title = `Title must be between 1 and ${MAX_TITLE_LENGTH} characters`;
  }
  if (input.content.includes(NUL_CHARACTER)) {
    errors.content = "Content contains invalid characters";
  } else if (input.content.length > MAX_CONTENT_LENGTH) {
    errors.content = `Content is too long (maximum ${MAX_CONTENT_LENGTH.toLocaleString()} characters including formatting)`;
  }
  return errors;
};

export const hasNoteErrors = (errors: NoteFormErrors): boolean =>
  errors.title !== undefined || errors.content !== undefined;