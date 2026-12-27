import { expect } from "chai";
import { Request } from "express";
import sinon from "sinon";
import { loginHandler, logoutHandler, signupHandler } from "../../src/controllers/authController";
import { AuthenticatedRequest } from "../../src/middleware/authMiddleware";
import {
  createNext,
  createResponse,
  expectAppError,
  FakeResponse,
  nextError,
  QueryStub,
  queryResult,
  stubQuery,
  testUserRow,
} from "../helpers";

const PASSWORD: string = ["Test", "Pass", "123"].join("-");

const asRequest = (body: unknown): Request => ({ body }) as unknown as Request;

describe("authController", () => {
  let query: QueryStub;

  beforeEach(() => {
    query = stubQuery();
  });

  afterEach(() => {
    sinon.restore();
  });

  it("signupHandler responds 201 with the user and a token", async () => {
    query.resolves(queryResult([testUserRow()]));
    const response: FakeResponse = createResponse();
    const { next, spy } = createNext();
    await signupHandler(
      asRequest({ name: "Test User", email: "test@example.com", password: PASSWORD }),
      response.res,
      next
    );
    expect(response.status.calledWith(201)).to.equal(true);
    const body: { user: unknown; token: unknown } = response.json.firstCall.args[0];
    expect(body.user).to.deep.equal({ id: 7, name: "Test User", email: "test@example.com" });
    expect(body.token).to.be.a("string");
    expect(spy.called).to.equal(false);
  });

  it("signupHandler passes validation errors to next", async () => {
    const response: FakeResponse = createResponse();
    const { next, spy } = createNext();
    await signupHandler(asRequest({ email: "bad" }), response.res, next);
    expectAppError(nextError(spy), 400);
    expect(response.status.called).to.equal(false);
  });

  it("loginHandler passes a wrong login to next as 401", async () => {
    query.resolves(queryResult([]));
    const response: FakeResponse = createResponse();
    const { next, spy } = createNext();
    await loginHandler(asRequest({ email: "test@example.com", password: PASSWORD }), response.res, next);
    expectAppError(nextError(spy), 401);
  });

  it("logoutHandler responds 200 when the token is revoked", async () => {
    query.resolves(queryResult([], 1));
    const response: FakeResponse = createResponse();
    const { next, spy } = createNext();
    const req: AuthenticatedRequest = {
      user: { id: 7, name: "Test User", email: "test@example.com" },
      tokenVersion: 0,
    } as unknown as AuthenticatedRequest;
    await logoutHandler(req, response.res, next);
    expect(response.status.calledWith(200)).to.equal(true);
    expect(response.json.firstCall.args[0]).to.deep.equal({ message: "Logged out successfully" });
    expect(spy.called).to.equal(false);
  });

  it("logoutHandler passes 401 to next when there is no user", async () => {
    const response: FakeResponse = createResponse();
    const { next, spy } = createNext();
    await logoutHandler({} as unknown as AuthenticatedRequest, response.res, next);
    expectAppError(nextError(spy), 401);
  });
});
