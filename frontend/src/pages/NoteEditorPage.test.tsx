import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { UserEvent } from "@testing-library/user-event";
import NoteEditorPage from "./NoteEditorPage";
import { createNote, fetchNotes, updateNote } from "../services/noteService";
import type { Note } from "../services/noteService";
import { FAKE_TOKEN, renderPage } from "../test/testUtils";

// Tiptap does not work fully inside jsdom, so a simple textarea stands in for it.
jest.mock("../components/RichTextEditor", (): typeof import("../test/MockRichTextEditor") =>
  jest.requireActual<typeof import("../test/MockRichTextEditor")>("../test/MockRichTextEditor")
);

jest.mock("../services/noteService", (): typeof import("../services/noteService") => ({
  ...jest.requireActual<typeof import("../services/noteService")>("../services/noteService"),
  fetchNotes: jest.fn(),
  createNote: jest.fn(),
  updateNote: jest.fn(),
}));

const mockedFetchNotes: jest.MockedFunction<typeof fetchNotes> = fetchNotes as jest.MockedFunction<typeof fetchNotes>;
const mockedCreateNote: jest.MockedFunction<typeof createNote> = createNote as jest.MockedFunction<typeof createNote>;
const mockedUpdateNote: jest.MockedFunction<typeof updateNote> = updateNote as jest.MockedFunction<typeof updateNote>;

const EXISTING_NOTE: Note = {
  id: 5,
  title: "Old title",
  content: "<p>Old text</p>",
  createdAt: "2026-01-01T10:00:00.000Z",
  updatedAt: "2026-01-02T10:00:00.000Z",
};

const renderNewNote = (): UserEvent => {
  renderPage(<NoteEditorPage />, { route: "/notes/new", path: "/notes/new" });
  return userEvent.setup();
};

const renderEditNote = (id: number): UserEvent => {
  renderPage(<NoteEditorPage />, { route: `/notes/${id}`, path: "/notes/:id" });
  return userEvent.setup();
};

const contentBox = (): HTMLElement => screen.getByRole("textbox", { name: "Content" });

describe("NoteEditorPage", () => {
  it("renders the title field and the editor for a new note", () => {
    renderNewNote();
    expect(screen.getByRole("heading", { name: "New note" })).toBeInTheDocument();
    expect(screen.getByLabelText("Title")).toBeInTheDocument();
    expect(contentBox()).toBeInTheDocument();
  });

  it("shows an error for an empty title and does not save", async () => {
    const user: UserEvent = renderNewNote();
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByText("Title must be between 1 and 255 characters")).toBeInTheDocument();
    expect(mockedCreateNote).not.toHaveBeenCalled();
  });

  it("shows an error for a title longer than 255 characters", async () => {
    const user: UserEvent = renderNewNote();
    await user.click(screen.getByLabelText("Title"));
    await user.paste("a".repeat(256));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByText("Title must be between 1 and 255 characters")).toBeInTheDocument();
    expect(mockedCreateNote).not.toHaveBeenCalled();
  });

  it("shows an error for content longer than 50,000 characters", async () => {
    const user: UserEvent = renderNewNote();
    await user.type(screen.getByLabelText("Title"), "Long note");
    await user.click(contentBox());
    await user.paste("a".repeat(50001));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByText(/Content is too long/)).toBeInTheDocument();
    expect(mockedCreateNote).not.toHaveBeenCalled();
  });

  it("creates a new note and goes back to the dashboard", async () => {
    mockedCreateNote.mockResolvedValue({ ...EXISTING_NOTE, id: 9, title: "Shopping" });
    const user: UserEvent = renderNewNote();
    await user.type(screen.getByLabelText("Title"), "  Shopping  ");
    await user.type(contentBox(), "Milk");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Dashboard page")).toBeInTheDocument();
    expect(mockedCreateNote).toHaveBeenCalledWith(
      FAKE_TOKEN,
      { title: "Shopping", content: "Milk" },
      expect.any(AbortSignal)
    );
    expect(mockedUpdateNote).not.toHaveBeenCalled();
  });

  it("loads an existing note and saves it with update", async () => {
    mockedFetchNotes.mockResolvedValue([EXISTING_NOTE]);
    mockedUpdateNote.mockResolvedValue({ ...EXISTING_NOTE, title: "New title" });
    const user: UserEvent = renderEditNote(EXISTING_NOTE.id);
    const title: HTMLElement = await screen.findByLabelText("Title");
    expect(title).toHaveValue("Old title");
    await user.clear(title);
    await user.type(title, "New title");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Dashboard page")).toBeInTheDocument();
    expect(mockedUpdateNote).toHaveBeenCalledWith(
      FAKE_TOKEN,
      EXISTING_NOTE.id,
      { title: "New title", content: "<p>Old text</p>" },
      expect.any(AbortSignal)
    );
    expect(mockedCreateNote).not.toHaveBeenCalled();
  });

  it("Cancel goes back to the dashboard without saving", async () => {
    const user: UserEvent = renderNewNote();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(await screen.findByText("Dashboard page")).toBeInTheDocument();
    expect(mockedCreateNote).not.toHaveBeenCalled();
  });

  it("asks before discarding unsaved changes on Cancel", async () => {
    const confirmSpy: jest.SpyInstance<boolean, [message?: string]> = jest
      .spyOn(window, "confirm")
      .mockReturnValue(false);
    const user: UserEvent = renderNewNote();
    await user.type(screen.getByLabelText("Title"), "Draft");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(confirmSpy).toHaveBeenCalledWith("Discard your unsaved changes?");
    expect(screen.getByRole("heading", { name: "New note" })).toBeInTheDocument();
  });

  it("shows 'Note not found' for an unknown id", async () => {
    mockedFetchNotes.mockResolvedValue([EXISTING_NOTE]);
    renderEditNote(999999);
    expect(await screen.findByRole("alert")).toHaveTextContent("Note not found");
    expect(screen.getByRole("link", { name: "Back to dashboard" })).toBeInTheDocument();
  });
});

describe("NoteEditorPage drafts", () => {
  const draftKey: string = `notesApp.draft.1.${EXISTING_NOTE.id}`;

  it("restores a draft made from the same saved version", async () => {
    window.sessionStorage.setItem(
      draftKey,
      JSON.stringify({ title: "Draft title", content: "<p>Draft</p>", baseUpdatedAt: EXISTING_NOTE.updatedAt })
    );
    mockedFetchNotes.mockResolvedValue([EXISTING_NOTE]);
    renderEditNote(EXISTING_NOTE.id);
    expect(await screen.findByLabelText("Title")).toHaveValue("Draft title");
    expect(screen.getByText("Your unsaved changes were restored.")).toBeInTheDocument();
  });

  it("ignores an older draft when the note was saved again since", async () => {
    window.sessionStorage.setItem(
      draftKey,
      JSON.stringify({ title: "Old draft", content: "<p>Old</p>", baseUpdatedAt: "2025-12-31T00:00:00.000Z" })
    );
    mockedFetchNotes.mockResolvedValue([EXISTING_NOTE]);
    renderEditNote(EXISTING_NOTE.id);
    expect(await screen.findByLabelText("Title")).toHaveValue("Old title");
    expect(window.sessionStorage.getItem(draftKey)).toBeNull();
  });
});
