import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "./useAuth";
import { ApiError, GENERIC_ERROR_MESSAGE, isAbortError } from "../services/api";
import { createNote, fetchNotes, updateNote } from "../services/noteService";
import type { Note, NoteInput } from "../services/noteService";
import { hasNoteErrors, normalizeContent, validateNoteForm } from "../utils/noteValidation";
import type { NoteFormErrors } from "../utils/noteValidation";

export type NoteLoadStatus = "loading" | "ready" | "not-found" | "error";

export interface UseNoteEditorResult {
  title: string;
  content: string;
  status: NoteLoadStatus;
  loadError: string | null;
  saveError: string | null;
  fieldErrors: NoteFormErrors;
  isSaving: boolean;
  isDirty: boolean;
  setTitle: (value: string) => void;
  setContent: (html: string) => void;
  reload: () => void;
  save: () => Promise<void>;
}

/**
 * Loads (for editing), validates and saves one note.
 * noteId null means "create a new note". onSaved runs after a successful save.
 */
export const useNoteEditor = (noteId: number | null, onSaved: () => void): UseNoteEditorResult => {
  const { token, clearSession } = useAuth();
  const [title, setTitleValue] = useState<string>("");
  const [content, setContentValue] = useState<string>("");
  const [status, setStatus] = useState<NoteLoadStatus>(noteId === null ? "ready" : "loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<NoteFormErrors>({});
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isDirty, setIsDirty] = useState<boolean>(false);
  const [reloadCount, setReloadCount] = useState<number>(0);
  const saveControllerRef = useRef<AbortController | null>(null);

  // Safe message for the user; a 401 also clears the session (ProtectedRoute then redirects to /login).
  const toErrorMessage = useCallback(
    (error: unknown): string => {
      if (error instanceof ApiError) {
        if (error.status === 401) {
          clearSession();
        }
        return error.message;
      }
      return GENERIC_ERROR_MESSAGE;
    },
    [clearSession]
  );

  // Load the note when editing. The API has no "get one note" route, so we find it in the list.
  useEffect((): (() => void) | undefined => {
    if (noteId === null || token === null) {
      return undefined;
    }
    const controller: AbortController = new AbortController();
    const load = async (): Promise<void> => {
      try {
        const notes: Note[] = await fetchNotes(token, controller.signal);
        const note: Note | undefined = notes.find((item: Note): boolean => item.id === noteId);
        if (note === undefined) {
          setStatus("not-found");
          return;
        }
        setTitleValue(note.title);
        setContentValue(note.content);
        setStatus("ready");
      } catch (error) {
        if (isAbortError(error)) {
          return;
        }
        setLoadError(toErrorMessage(error));
        setStatus("error");
      }
    };
    void load();
    return (): void => {
      controller.abort();
    };
  }, [noteId, token, reloadCount, toErrorMessage]);

  // Cancel a save that is still running if the user leaves the page.
  useEffect((): (() => void) => {
    return (): void => {
      saveControllerRef.current?.abort();
    };
  }, []);

  const setTitle = useCallback((value: string): void => {
    setTitleValue(value);
    setIsDirty(true);
    setFieldErrors((current: NoteFormErrors): NoteFormErrors => ({ ...current, title: undefined }));
  }, []);

  const setContent = useCallback((html: string): void => {
    setContentValue(html);
    setIsDirty(true);
    setFieldErrors((current: NoteFormErrors): NoteFormErrors => ({ ...current, content: undefined }));
  }, []);

  const reload = useCallback((): void => {
    setStatus("loading");
    setLoadError(null);
    setReloadCount((count: number): number => count + 1);
  }, []);

  const save = useCallback(async (): Promise<void> => {
    const input: NoteInput = { title: title.trim(), content: normalizeContent(content) };
    const errors: NoteFormErrors = validateNoteForm({ title, content: input.content });
    setFieldErrors(errors);
    setSaveError(null);
    if (hasNoteErrors(errors) || token === null) {
      return;
    }
    const controller: AbortController = new AbortController();
    saveControllerRef.current = controller;
    setIsSaving(true);
    try {
      if (noteId === null) {
        await createNote(token, input, controller.signal);
      } else {
        await updateNote(token, noteId, input, controller.signal);
      }
      setIsDirty(false);
      onSaved();
    } catch (error) {
      if (!isAbortError(error)) {
        setSaveError(toErrorMessage(error));
      }
    } finally {
      setIsSaving(false);
    }
  }, [title, content, token, noteId, onSaved, toErrorMessage]);

  return {
    title,
    content,
    status,
    loadError,
    saveError,
    fieldErrors,
    isSaving,
    isDirty,
    setTitle,
    setContent,
    reload,
    save,
  };
};