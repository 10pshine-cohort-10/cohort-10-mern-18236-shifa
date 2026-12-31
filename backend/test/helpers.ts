import { expect } from "chai";
import { NextFunction, Response } from "express";
import jwt from "jsonwebtoken";
import { QueryResult } from "pg";
import sinon, { SinonSpy, SinonStub } from "sinon";
import { env } from "../src/config/env";
import { pool } from "../src/config/database";
import { logger } from "../src/config/logger";
import { AppError } from "../src/errors/AppError";

// Keep the test output clean: no log lines while the tests run.
logger.level = "silent";

/** pool.query has many overloads, so the stub is given one simple type. */
export type QueryStub = SinonStub<unknown[], Promise<unknown>>;

/** Replaces the real database call. No test ever talks to PostgreSQL. */
export const stubQuery = (): QueryStub => sinon.stub(pool, "query") as unknown as QueryStub;

export const queryResult = <T>(rows: T[], rowCount: number = rows.length): QueryResult => ({
  rows,
  rowCount,
  command: "",
  oid: 0,
  fields: [],
});

/** The SQL text and the parameters of one recorded pool.query call. */
export const queryCall = (stub: QueryStub, index: number = 0): { sql: string; params: unknown[] } => {
  const args: unknown[] = stub.getCall(index).args;
  return { sql: String(args[0]), params: Array.isArray(args[1]) ? (args[1] as unknown[]) : [] };
};

/** Awaits a promise that must fail and returns the error, so tests do not repeat try/catch. */
export const expectRejection = async (promise: Promise<unknown>): Promise<unknown> => {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("Expected the promise to reject, but it resolved");
};

export const expectAppError = (error: unknown, statusCode: number, message?: string): void => {
  expect(error).to.be.instanceOf(AppError);
  const appError: AppError = error as AppError;
  expect(appError.statusCode).to.equal(statusCode);
  if (message !== undefined) {
    expect(appError.message).to.equal(message);
  }
};

/** Runs a function that must throw synchronously and returns the error. */
export const captureThrow = (action: () => unknown): unknown => {
  try {
    action();
  } catch (error) {
    return error;
  }
  throw new Error("Expected the function to throw, but it did not");
};

export interface FakeResponse {
  res: Response;
  status: SinonStub;
  json: SinonStub;
}

export const createResponse = (headersSent: boolean = false): FakeResponse => {
  const fake: { status: SinonStub; json: SinonStub; headersSent: boolean } = {
    status: sinon.stub(),
    json: sinon.stub(),
    headersSent,
  };
  fake.status.returns(fake);
  fake.json.returns(fake);
  return { res: fake as unknown as Response, status: fake.status, json: fake.json };
};

export const createNext = (): { next: NextFunction; spy: SinonSpy } => {
  const spy: SinonSpy = sinon.spy();
  return { next: spy as unknown as NextFunction, spy };
};

/** The error passed to next(error), or undefined if next() was called without one. */
export const nextError = (spy: SinonSpy): unknown => spy.firstCall.args[0];

export interface TestUserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  token_version: number;
  created_at: Date;
}

export const testUserRow = (overrides: Partial<TestUserRow> = {}): TestUserRow => ({
  id: 7,
  name: "Test User",
  email: "test@example.com",
  password_hash: "00:00",
  token_version: 0,
  created_at: new Date("2026-01-01T00:00:00.000Z"),
  ...overrides,
});

/** Signs a token the same way the auth service does, using the fake test secret. */
export const createTestToken = (userId: number, tokenVersion: number): string =>
  jwt.sign({ tokenVersion }, env.jwtSecret, {
    algorithm: "HS256",
    subject: String(userId),
    issuer: "notes-app-api",
    audience: "notes-app-client",
    expiresIn: 60,
  });
