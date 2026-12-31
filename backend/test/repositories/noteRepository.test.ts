import { expect } from "chai";
import sinon from "sinon";
import {
  createNote,
  deleteNote,
  findNotesByUserId,
  NoteRow,
  updateNote,
} from "../../src/repositories/noteRepository";
import { expectRejection, QueryStub, queryCall, queryResult, stubQuery } from "../helpers";

const noteRow: NoteRow = {
  id: 1,
  user_id: 7,
  title: "Title",
  content: "Body",
  created_at: new Date("2026-01-01T00:00:00.000Z"),
  updated_at: new Date("2026-01-02T00:00:00.000Z"),
};

describe("noteRepository", () => {
  let query: QueryStub;

  beforeEach(() => {
    query = stubQuery();
  });

  afterEach(() => {
    sinon.restore();
  });

  it("createNote inserts the user id, title and content", async () => {
    query.resolves(queryResult([noteRow]));
    const result: NoteRow = await createNote(7, { title: "Title", content: "Body" });
    expect(result).to.deep.equal(noteRow);
    expect(queryCall(query).params).to.deep.equal([7, "Title", "Body"]);
  });

  it("createNote fails when the insert returns no row", async () => {
    query.resolves(queryResult([]));
    const error: unknown = await expectRejection(createNote(7, { title: "T", content: "" }));
    expect((error as Error).message).to.equal("Note insert returned no row");
  });

  it("findNotesByUserId only reads the user's notes, newest updated first", async () => {
    query.resolves(queryResult([noteRow]));
    const result: NoteRow[] = await findNotesByUserId(7);
    expect(result).to.deep.equal([noteRow]);
    expect(queryCall(query).sql).to.include("WHERE user_id = $1");
    expect(queryCall(query).sql).to.include("ORDER BY updated_at DESC");
    expect(queryCall(query).params).to.deep.equal([7]);
  });

  it("updateNote checks ownership inside the SQL", async () => {
    query.resolves(queryResult([noteRow]));
    const result: NoteRow | undefined = await updateNote(1, 7, { title: "New", content: "Text" });
    expect(result).to.deep.equal(noteRow);
    expect(queryCall(query).sql).to.include("WHERE id = $3 AND user_id = $4");
    expect(queryCall(query).sql).to.include("updated_at = NOW()");
    expect(queryCall(query).params).to.deep.equal(["New", "Text", 1, 7]);
  });

  it("updateNote returns undefined for a missing or another user's note", async () => {
    query.resolves(queryResult([]));
    const result: NoteRow | undefined = await updateNote(1, 8, { title: "New", content: "" });
    expect(result).to.equal(undefined);
  });

  it("deleteNote checks ownership inside the SQL", async () => {
    query.resolves(queryResult([], 1));
    const result: boolean = await deleteNote(1, 7);
    expect(result).to.equal(true);
    expect(queryCall(query).sql).to.include("WHERE id = $1 AND user_id = $2");
    expect(queryCall(query).params).to.deep.equal([1, 7]);
  });

  it("deleteNote returns false when nothing was deleted", async () => {
    query.resolves(queryResult([], 0));
    const result: boolean = await deleteNote(1, 8);
    expect(result).to.equal(false);
  });

  it("passes database errors up unchanged", async () => {
    const dbError: Error = new Error("connection lost");
    query.rejects(dbError);
    const error: unknown = await expectRejection(findNotesByUserId(7));
    expect(error).to.equal(dbError);
  });
});
