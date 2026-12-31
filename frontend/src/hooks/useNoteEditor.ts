import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "./useAuth";
import { ApiError, GENERIC_ERROR_MESSAGE, isAbortError } from "../services/api";
import { createNote, fetchNotes, updateNote } from "../services/noteService";
import type { Note, NoteInput } from "../services/noteService";
import { hasNoteErrors, normalizeContent, validateNoteForm } from "../utils/noteValidation";
import type { NoteFormErrors } from "../utils/noteValidation";

interface NoteDraft {
  title: string;
  content: string;
  /** updatedAt of the saved note this draft started from (null for a new note). */
  baseUpdatedAt: string | null;
}

const DRAFT_KEY_PREFIX: string = "notesApp.draft";

/** Drafts are saved per account and per note, so another account never sees them. */
const draftKeyFor = (userId: number | undefined, noteId: number | null): string | null =>
  userId === undefined ? null : `${DRAFT_KEY_PREFIX}.${userId}.${noteId ?? "new"}`;

const removeDraft = (key: string | null): void => {
  if (key === null) {
    return;
  }
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // Storage is not available, so there is no saved draft to remove.
  }
};

const readDraft = (key: string | null): NoteDraft | null => {
  if (key === null) {
    return null;
  }
  try {
    const raw: string | null = window.sessionStorage.getItem(key);
    if (raw === null) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    const draft: Partial<NoteDraft> =
      typeof parsed === "object" && parsed !== null ? (parsed as Partial<NoteDraft>) : {};
    const base: unknown = draft.baseUpdatedAt;
    if (
      typeof draft.title !== "string" ||
      typeof draft.content !== "string" ||
      (base !== null && typeof base !== "string")
    ) {
      removeDraft(key);
      return null;
    }
    return { title: draft.title, content: draft.content, baseUpdatedAt: base };
  } catch {
    removeDraft(key);
    return null;
  }
};

const writeDraft = (key: string, draft: NoteDraft): void => {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(draft));
  } catch {
    // Storage is full or not available: remove any older draft so it is never restored by mistake.
    removeDraft(key);
  }
};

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
  hasRestoredDraft: boolean;
  setTitle: (value: string) => void;
  setContent: (html: string) => void;
  reload: () => void;
  save: () => Promise<void>;
  discardDraft: () => void;
}

/**
 * Loads (for editing), validates and saves one note.
 * noteId null means "create a new note". onSaved runs after a successful save.
 */
export const useNoteEditor = (noteId: number | null, onSaved: () => void): UseNoteEditorResult => {
  const { token, user, clearSession } = useAuth();
  const draftKey: string | null = draftKeyFor(user?.id, noteId);
  // A new note starts from a saved draft if there is one (for example after the session expired).
  const [title, setTitleValue] = useState<string>(
    (): string => (noteId === null ? (readDraft(draftKey)?.title ?? "") : "")
  );
  const [content, setContentValue] = useState<string>(
    (): string => (noteId === null ? (readDraft(draftKey)?.content ?? "") : "")
  );
  const [status, setStatus] = useState<NoteLoadStatus>(noteId === null ? "ready" : "loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<NoteFormErrors>({});
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isDirty, setIsDirty] = useState<boolean>(
    (): boolean => noteId === null && readDraft(draftKey) !== null
  );
  const [hasRestoredDraft, setHasRestoredDraft] = useState<boolean>(
    (): boolean => noteId === null && readDraft(draftKey) !== null
  );
  const [baseUpdatedAt, setBaseUpdatedAt] = useState<string | null>(null);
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
        // Restore a draft only if it started from this exact saved version. If the note was saved
        // again since then (for example in another tab), the newer saved note wins.
        const savedDraft: NoteDraft | null = readDraft(draftKey);
        const draft: NoteDraft | null =
          savedDraft !== null && savedDraft.baseUpdatedAt === note.updatedAt ? savedDraft : null;
        if (savedDraft !== null && draft === null) {
          removeDraft(draftKey);
        }
        setBaseUpdatedAt(note.updatedAt);
        setTitleValue(draft?.title ?? note.title);
        setContentValue(draft?.content ?? note.content);
        if (draft !== null) {
          setIsDirty(true);
          setHasRestoredDraft(true);
        }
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
  }, [noteId, token, draftKey, reloadCount, toErrorMessage]);

  // Keep unsaved changes in this tab's storage, so they survive an expired session or a refresh.
  useEffect((): void => {
    if (!isDirty || draftKey === null) {
      return;
    }
    writeDraft(draftKey, { title, content, baseUpdatedAt });
  }, [isDirty, draftKey, title, content, baseUpdatedAt]);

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
      removeDraft(draftKey);
      onSaved();
    } catch (error) {
      if (!isAbortError(error)) {
        setSaveError(toErrorMessage(error));
      }
    } finally {
      setIsSaving(false);
    }
  }, [title, content, token, noteId, draftKey, onSaved, toErrorMessage]);

  const discardDraft = useCallback((): void => {
    removeDraft(draftKey);
  }, [draftKey]);

  return {
    title,
    content,
    status,
    loadError,
    saveError,
    fieldErrors,
    isSaving,
    isDirty,
    hasRestoredDraft,
    setTitle,
    setContent,
    reload,
    save,
    discardDraft,
  };
};
