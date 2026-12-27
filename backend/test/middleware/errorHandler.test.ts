import { expect } from "chai";
import { Request } from "express";
import sinon from "sinon";
import { AppError } from "../../src/errors/AppError";
import { errorHandler } from "../../src/middleware/errorHandler";
import { createNext, createResponse, FakeResponse } from "../helpers";

const request: Request = { method: "GET", path: "/api/test" } as unknown as Request;

describe("errorHandler", () => {
  afterEach(() => {
    sinon.restore();
  });

  it("shows the AppError message with its status", () => {
    const response: FakeResponse = createResponse();
    const { next } = createNext();
    errorHandler(new AppError(404, "Note not found"), request, response.res, next);
    expect(response.status.calledWith(404)).to.equal(true);
    expect(response.json.firstCall.args[0]).to.deep.equal({ message: "Note not found" });
  });

  it("keeps a 4xx status from other errors but hides their message", () => {
    const response: FakeResponse = createResponse();
    const { next } = createNext();
    const parseError: Error = Object.assign(new Error("Unexpected token in JSON at 12"), { status: 400 });
    errorHandler(parseError, request, response.res, next);
    expect(response.status.calledWith(400)).to.equal(true);
    expect(response.json.firstCall.args[0]).to.deep.equal({ message: "Invalid request" });
  });

  it("returns a generic 500 with no internal details for unknown errors", () => {
    const response: FakeResponse = createResponse();
    const { next } = createNext();
    errorHandler(new Error("database password rejected"), request, response.res, next);
    expect(response.status.calledWith(500)).to.equal(true);
    expect(response.json.firstCall.args[0]).to.deep.equal({ message: "Internal server error" });
  });

  it("passes the error on when the response was already sent", () => {
    const response: FakeResponse = createResponse(true);
    const { next, spy } = createNext();
    const error: Error = new Error("late failure");
    errorHandler(error, request, response.res, next);
    expect(spy.calledOnceWithExactly(error)).to.equal(true);
    expect(response.status.called).to.equal(false);
  });
});
