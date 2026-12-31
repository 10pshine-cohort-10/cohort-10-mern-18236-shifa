import { randomBytes, scryptSync } from "node:crypto";
import { expect } from "chai";
import sinon from "sinon";
import {
  AuthenticatedSession,
  AuthResult,
  getUserFromToken,
  login,
  logout,
  signup,
} from "../../src/services/authService";
import {
  createTestToken,
  expectAppError,
  expectRejection,
  QueryStub,
  queryCall,
  queryResult,
  stubQuery,
  testUserRow,
} from "../helpers";

const PASSWORD: string = ["Test", "Pass", "123"].join("-");

/** Builds a stored hash in the same "salt:key" format as the service. */
const makeHash = (password: string): string => {
  const salt: Buffer = randomBytes(16);
  return `${salt.toString("hex")}:${scryptSync(password, salt, 64).toString("hex")}`;
};

describe("authService", () => {
  let query: QueryStub;

  beforeEach(() => {
    query = stubQuery();
  });

  afterEach(() => {
    sinon.restore();
  });

  describe("signup", () => {
    it("stores a salted hash, never the plain password", async () => {
      query.resolves(queryResult([testUserRow()]));
      await signup({ name: "Test User", email: "test@example.com", password: PASSWORD });
      const storedHash: unknown = queryCall(query).params[2];
      expect(storedHash).to.be.a("string");
      expect(storedHash).to.not.equal(PASSWORD);
      expect(storedHash).to.match(/^[0-9a-f]{32}:[0-9a-f]{128}$/);
    });

    it("returns the public user (no password hash) and a token", async () => {
      query.resolves(queryResult([testUserRow()]));
      const result: AuthResult = await signup({ name: "Test User", email: "test@example.com", password: PASSWORD });
      expect(result.user).to.deep.equal({ id: 7, name: "Test User", email: "test@example.com" });
      expect(result.token).to.be.a("string").and.not.equal("");
    });

    it("gives 409 when the email is already registered", async () => {
      query.rejects(Object.assign(new Error("duplicate"), { code: "23505" }));
      const error: unknown = await expectRejection(
        signup({ name: "Test User", email: "test@example.com", password: PASSWORD })
      );
      expectAppError(error, 409, "Email is already registered");
    });
  });

  describe("login", () => {
    it("returns the user and a token for the correct password", async () => {
      query.resolves(queryResult([testUserRow({ password_hash: makeHash(PASSWORD) })]));
      const result: AuthResult = await login({ email: "test@example.com", password: PASSWORD });
      expect(result.user.id).to.equal(7);
      expect(result.token).to.be.a("string");
    });

    it("gives 401 for a wrong password", async () => {
      query.resolves(queryResult([testUserRow({ password_hash: makeHash(PASSWORD) })]));
      const error: unknown = await expectRejection(login({ email: "test@example.com", password: "wrong-password" }));
      expectAppError(error, 401, "Invalid email or password");
    });

    it("gives the same 401 for an unknown email", async () => {
      query.resolves(queryResult([]));
      const error: unknown = await expectRejection(login({ email: "nobody@example.com", password: PASSWORD }));
      expectAppError(error, 401, "Invalid email or password");
    });
  });

  describe("getUserFromToken", () => {
    it("accepts a valid token whose version matches the user", async () => {
      query.resolves(queryResult([testUserRow({ token_version: 2 })]));
      const session: AuthenticatedSession = await getUserFromToken(createTestToken(7, 2));
      expect(session.user).to.deep.equal({ id: 7, name: "Test User", email: "test@example.com" });
      expect(session.tokenVersion).to.equal(2);
    });

    it("gives 401 for a logged-out (old version) token", async () => {
      query.resolves(queryResult([testUserRow({ token_version: 3 })]));
      const error: unknown = await expectRejection(getUserFromToken(createTestToken(7, 2)));
      expectAppError(error, 401, "Invalid or expired token");
    });

    it("gives 401 for a token that is not a valid JWT", async () => {
      const error: unknown = await expectRejection(getUserFromToken("not-a-real-token"));
      expectAppError(error, 401, "Invalid or expired token");
      expect(query.called).to.equal(false);
    });

    it("gives 401 when the user no longer exists", async () => {
      query.resolves(queryResult([]));
      const error: unknown = await expectRejection(getUserFromToken(createTestToken(7, 0)));
      expectAppError(error, 401);
    });
  });

  describe("logout", () => {
    it("revokes only the matching token version", async () => {
      query.resolves(queryResult([], 1));
      await logout(7, 4);
      expect(queryCall(query).params).to.deep.equal([7, 4]);
    });

    it("gives 401 when the token version was already revoked", async () => {
      query.resolves(queryResult([], 0));
      const error: unknown = await expectRejection(logout(7, 4));
      expectAppError(error, 401, "Invalid or expired token");
    });
  });
});
