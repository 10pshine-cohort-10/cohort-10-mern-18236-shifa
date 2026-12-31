import { expect } from "chai";
import sinon from "sinon";
import {
  createNoteHandler,
  deleteNoteHandler,
  listNotesHandler,
  updateNoteHandler,
} from "../../src/controllers/noteController";
import { AuthenticatedRequest } from "../../src/middleware/authMiddleware";
import { NoteRow } from "../../src/repositories/noteRepository";
import {
  createNext,
  createResponse,
  expectAppError,
  FakeResponse,
  nextError,
  QueryStub,
  queryResult,
  stubQuery,
} from "../helpers";

const noteRow: NoteRow = {
  id: 1,
  user_id: 7,
  title: "Title",
  content: "Body",
  created_at: new Date("2026-01-01T00:00:00.000Z"),
  updated_at: new Date("2026-01-02T00:00:00.000Z"),
};

const authedRequest = (params: Record<string, string> = {}, body: unknown = {}): AuthenticatedRequest =>
  ({
    user: { id: 7, name: "Test User", email: "test@example.com" },
    tokenVersion: 0,
    params,
    body,
  }) as unknown as AuthenticatedRequest;

describe("noteController", () => {
  let query: QueryStub;

  beforeEach(() => {
    query = stubQuery();
  });

  afterEach(() => {
    sinon.restore();
  });

  it("createNoteHandler responds 201 with the note", async () => {
    query.resolves(queryResult([noteRow]));
    const response: FakeResponse = createResponse();
    const { next, spy } = createNext();
    await createNoteHandler(authedRequest({}, { title: "Title", content: "Body" }), response.res, next);
    expect(response.status.calledWith(201)).to.equal(true);
    expect(response.json.firstCall.args[0]).to.include({ id: 1, title: "Title" });
    expect(spy.called).to.equal(false);
  });

  it("listNotesHandler responds 200 with { notes }", async () => {
    query.resolves(queryResult([noteRow]));
    const response: FakeResponse = createResponse();
    const { next } = createNext();
    await listNotesHandler(authedRequest(), response.res, next);
    expect(response.status.calledWith(200)).to.equal(true);
    const body: { notes: unknown[] } = response.json.firstCall.args[0];
    expect(body.notes).to.have.length(1);
  });

  it("updateNoteHandler passes an invalid id to next as 400", async () => {
    const response: FakeResponse = createResponse();
    const { next, spy } = createNext();
    await updateNoteHandler(authedRequest({ id: "abc" }, { title: "T" }), response.res, next);
    expectAppError(nextError(spy), 400);
    expect(query.called).to.equal(false);
  });

  it("updateNoteHandler passes 404 to next for another user's note", async () => {
    query.resolves(queryResult([]));
    const response: FakeResponse = createResponse();
    const { next, spy } = createNext();
    await updateNoteHandler(authedRequest({ id: "1" }, { title: "T" }), response.res, next);
    expectAppError(nextError(spy), 404, "Note not found");
  });

  it("deleteNoteHandler responds 200 with a success message", async () => {
    query.resolves(queryResult([], 1));
    const response: FakeResponse = createResponse();
    const { next } = createNext();
    await deleteNoteHandler(authedRequest({ id: "1" }), response.res, next);
    expect(response.status.calledWith(200)).to.equal(true);
    expect(response.json.firstCall.args[0]).to.deep.equal({ message: "Note deleted successfully" });
  });

  it("passes 401 to next when there is no logged-in user", async () => {
    const response: FakeResponse = createResponse();
    const { next, spy } = createNext();
    await listNotesHandler({} as unknown as AuthenticatedRequest, response.res, next);
    expectAppError(nextError(spy), 401);
  });

  it("passes unexpected database errors to next unchanged", async () => {
    const dbError: Error = new Error("connection lost");
    query.rejects(dbError);
    const response: FakeResponse = createResponse();
    const { next, spy } = createNext();
    await listNotesHandler(authedRequest(), response.res, next);
    expect(nextError(spy)).to.equal(dbError);
  });
});
