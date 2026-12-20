import { useCallback, useEffect, useState } from "react";
import { useAuth } from "./useAuth";
import { ApiError, GENERIC_ERROR_MESSAGE, isAbortError } from "../services/api";
import { deleteNote, fetchNotes } from "../services/noteService";
import type { Note } from "../services/noteService";

export type NotesLoadStatus = "loading" | "ready" | "error";

export interface UseNotesResult {
  notes: Note[];
  status: NotesLoadStatus;
  loadError: string | null;
  deleteError: string | null;
  deletingIds: number[];
  reload: () => void;
  removeNote: (id: number) => Promise<void>;
}

export const useNotes = (): UseNotesResult => {
  const { token, clearSession } = useAuth();
  const [notes, setNotes] = useState<Note[]>([]);
  const [status, setStatus] = useState<NotesLoadStatus>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletingIds, setDeletingIds] = useState<number[]>([]);
  const [reloadCount, setReloadCount] = useState<number>(0);

  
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

  useEffect((): (() => void) | undefined => {
    if (token === null) {
      return undefined;
    }
    const controller: AbortController = new AbortController();
    const load = async (): Promise<void> => {
      try {
        const loaded: Note[] = await fetchNotes(token, controller.signal);
        setNotes(loaded);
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
  }, [token, reloadCount, toErrorMessage]);

  const reload = useCallback((): void => {
    setStatus("loading");
    setLoadError(null);
    setReloadCount((count: number): number => count + 1);
  }, []);

  const removeNote = useCallback(
    async (id: number): Promise<void> => {
      if (token === null) {
        return;
      }
      setDeletingIds((current: number[]): number[] => [...current, id]);
      setDeleteError(null);
      try {
        await deleteNote(token, id);
        setNotes((current: Note[]): Note[] => current.filter((note: Note): boolean => note.id !== id));
      } catch (error) {
        setDeleteError(toErrorMessage(error));
      } finally {
        setDeletingIds((current: number[]): number[] => current.filter((pendingId: number): boolean => pendingId !== id));
      }
    },
    [token, toErrorMessage]
  );

  return { notes, status, loadError, deleteError, deletingIds, reload, removeNote };
};