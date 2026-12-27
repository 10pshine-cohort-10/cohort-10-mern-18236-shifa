import { expect } from "chai";
import sinon from "sinon";
import { NoteRow } from "../../src/repositories/noteRepository";
import { createNote, deleteNote, listNotes, Note, updateNote } from "../../src/services/noteService";
import { expectAppError, expectRejection, QueryStub, queryResult, stubQuery } from "../helpers";

const noteRow: NoteRow = {
  id: 1,
  user_id: 7,
  title: "Title",
  content: "Body",
  created_at: new Date("2026-01-01T00:00:00.000Z"),
  updated_at: new Date("2026-01-02T00:00:00.000Z"),
};

const expectedNote: Note = {
  id: 1,
  title: "Title",
  content: "Body",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
};

describe("noteService", () => {
  let query: QueryStub;

  beforeEach(() => {
    query = stubQuery();
  });

  afterEach(() => {
    sinon.restore();
  });

  it("createNote returns the note shape without user_id", async () => {
    query.resolves(queryResult([noteRow]));
    const note: Note = await createNote(7, { title: "Title", content: "Body" });
    expect(note).to.deep.equal(expectedNote);
  });

  it("listNotes returns the user's notes", async () => {
    query.resolves(queryResult([noteRow]));
    const notes: Note[] = await listNotes(7);
    expect(notes).to.deep.equal([expectedNote]);
  });

  it("updateNote returns the updated note", async () => {
    query.resolves(queryResult([noteRow]));
    const note: Note = await updateNote(1, 7, { title: "Title", content: "Body" });
    expect(note).to.deep.equal(expectedNote);
  });

  it("updateNote gives 404 for a missing or another user's note", async () => {
    query.resolves(queryResult([]));
    const error: unknown = await expectRejection(updateNote(1, 8, { title: "T", content: "" }));
    expectAppError(error, 404, "Note not found");
  });

  it("deleteNote succeeds when the note was deleted", async () => {
    query.resolves(queryResult([], 1));
    await deleteNote(1, 7);
    expect(query.calledOnce).to.equal(true);
  });

  it("deleteNote gives 404 for a missing or another user's note", async () => {
    query.resolves(queryResult([], 0));
    const error: unknown = await expectRejection(deleteNote(1, 8));
    expectAppError(error, 404, "Note not found");
  });

  it("passes unexpected database errors up unchanged", async () => {
    const dbError: Error = new Error("connection lost");
    query.rejects(dbError);
    const error: unknown = await expectRejection(listNotes(7));
    expect(error).to.equal(dbError);
  });
});
