import {
  API_BASE_URL,
  ApiError,
  GENERIC_ERROR_MESSAGE,
  NETWORK_ERROR_MESSAGE,
  isAbortError,
  isRecord,
  readErrorMessage,
  readJson,
} from "./api";

export interface Note {
  id: number;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface NoteInput {
  title: string;
  content: string;
}

const isNote = (value: unknown): value is Note =>
  isRecord(value) &&
  typeof value.id === "number" &&
  typeof value.title === "string" &&
  typeof value.content === "string" &&
  typeof value.createdAt === "string" &&
  typeof value.updatedAt === "string";

const readNotes = (data: unknown): Note[] | null => {
  if (!isRecord(data) || !Array.isArray(data.notes)) {
    return null;
  }
  const items: unknown[] = data.notes;
  return items.every(isNote) ? items : null;
};

const authHeader = (token: string): Record<string, string> => ({
  Authorization: `Bearer ${token}`,
});

export const fetchNotes = async (token: string, signal: AbortSignal): Promise<Note[]> => {
  try {
    const response: Response = await fetch(`${API_BASE_URL}/notes`, {
      headers: authHeader(token),
      signal,
    });
    const data: unknown = await readJson(response);
    if (!response.ok) {
      throw new ApiError(response.status, readErrorMessage(data));
    }
    const notes: Note[] | null = readNotes(data);
    if (notes === null) {
      throw new ApiError(response.status, GENERIC_ERROR_MESSAGE);
    }
    return notes;
  } catch (error) {
    if (error instanceof ApiError || isAbortError(error)) {
      throw error;
    }
    throw new ApiError(0, NETWORK_ERROR_MESSAGE);
  }
};

/** Sends a note to POST /api/notes (create) or PUT /api/notes/:id (update). */
const sendNote = async (
  token: string,
  method: "POST" | "PUT",
  path: string,
  input: NoteInput,
  signal: AbortSignal
): Promise<Note> => {
  try {
    const response: Response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: { ...authHeader(token), "Content-Type": "application/json" },
      body: JSON.stringify(input),
      signal,
    });
    const data: unknown = await readJson(response);
    if (!response.ok) {
      throw new ApiError(response.status, readErrorMessage(data));
    }
    if (!isNote(data)) {
      throw new ApiError(response.status, GENERIC_ERROR_MESSAGE);
    }
    return data;
  } catch (error) {
    if (error instanceof ApiError || isAbortError(error)) {
      throw error;
    }
    throw new ApiError(0, NETWORK_ERROR_MESSAGE);
  }
};

export const createNote = (token: string, input: NoteInput, signal: AbortSignal): Promise<Note> =>
  sendNote(token, "POST", "/notes", input, signal);

export const updateNote = (
  token: string,
  id: number,
  input: NoteInput,
  signal: AbortSignal
): Promise<Note> => sendNote(token, "PUT", `/notes/${id}`, input, signal);

export const deleteNote = async (token: string, id: number): Promise<void> => {
  try {
    const response: Response = await fetch(`${API_BASE_URL}/notes/${id}`, {
      method: "DELETE",
      headers: authHeader(token),
    });
    if (!response.ok) {
      const data: unknown = await readJson(response);
      throw new ApiError(response.status, readErrorMessage(data));
    }
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(0, NETWORK_ERROR_MESSAGE);
  }
};