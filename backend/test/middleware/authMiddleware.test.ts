import { expect } from "chai";
import { Response } from "express";
import sinon from "sinon";
import { authenticate, AuthenticatedRequest } from "../../src/middleware/authMiddleware";
import {
  createNext,
  createTestToken,
  expectAppError,
  nextError,
  QueryStub,
  queryResult,
  stubQuery,
  testUserRow,
} from "../helpers";

const requestWithHeader = (authorization?: string): AuthenticatedRequest =>
  ({ headers: authorization === undefined ? {} : { authorization } }) as unknown as AuthenticatedRequest;

const response: Response = {} as Response;

describe("authMiddleware", () => {
  let query: QueryStub;

  beforeEach(() => {
    query = stubQuery();
  });

  afterEach(() => {
    sinon.restore();
  });

  it("gives 401 when the Authorization header is missing", async () => {
    const { next, spy } = createNext();
    await authenticate(requestWithHeader(), response, next);
    expectAppError(nextError(spy), 401, "Authentication token is missing");
  });

  it("gives 401 for a scheme that is not Bearer", async () => {
    const { next, spy } = createNext();
    await authenticate(requestWithHeader("Basic abc123"), response, next);
    expectAppError(nextError(spy), 401);
  });

  it("gives 401 for an empty token", async () => {
    const { next, spy } = createNext();
    await authenticate(requestWithHeader("Bearer    "), response, next);
    expectAppError(nextError(spy), 401, "Authentication token is missing");
  });

  it("accepts a lower-case 'bearer' and sets req.user and req.tokenVersion", async () => {
    query.resolves(queryResult([testUserRow({ token_version: 1 })]));
    const req: AuthenticatedRequest = requestWithHeader(`bearer ${createTestToken(7, 1)}`);
    const { next, spy } = createNext();
    await authenticate(req, response, next);
    expect(spy.calledOnceWithExactly()).to.equal(true);
    expect(req.user).to.deep.equal({ id: 7, name: "Test User", email: "test@example.com" });
    expect(req.tokenVersion).to.equal(1);
  });

  it("gives 401 for a revoked token", async () => {
    query.resolves(queryResult([testUserRow({ token_version: 2 })]));
    const { next, spy } = createNext();
    await authenticate(requestWithHeader(`Bearer ${createTestToken(7, 1)}`), response, next);
    expectAppError(nextError(spy), 401, "Invalid or expired token");
  });
});
