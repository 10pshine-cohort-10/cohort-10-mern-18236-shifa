import { expect } from "chai";
import sinon from "sinon";
import {
  createUser,
  findUserByEmail,
  findUserById,
  incrementTokenVersion,
  UserRow,
} from "../../src/repositories/userRepository";
import { expectRejection, QueryStub, queryCall, queryResult, stubQuery, testUserRow } from "../helpers";

describe("userRepository", () => {
  let query: QueryStub;

  beforeEach(() => {
    query = stubQuery();
  });

  afterEach(() => {
    sinon.restore();
  });

  it("findUserByEmail sends the email as a parameter and returns the row", async () => {
    const row: UserRow = testUserRow();
    query.resolves(queryResult([row]));
    const result: UserRow | undefined = await findUserByEmail("test@example.com");
    expect(result).to.deep.equal(row);
    expect(queryCall(query).params).to.deep.equal(["test@example.com"]);
    expect(queryCall(query).sql).to.include("WHERE email = $1");
  });

  it("findUserById returns undefined when no user exists", async () => {
    query.resolves(queryResult([]));
    const result: UserRow | undefined = await findUserById(99);
    expect(result).to.equal(undefined);
    expect(queryCall(query).params).to.deep.equal([99]);
  });

  it("createUser inserts the name, email and password hash", async () => {
    const row: UserRow = testUserRow();
    query.resolves(queryResult([row]));
    const result: UserRow = await createUser("Test User", "test@example.com", "salt:hash");
    expect(result).to.deep.equal(row);
    expect(queryCall(query).params).to.deep.equal(["Test User", "test@example.com", "salt:hash"]);
  });

  it("createUser fails when the insert returns no row", async () => {
    query.resolves(queryResult([]));
    const error: unknown = await expectRejection(createUser("A", "a@b.com", "x:y"));
    expect((error as Error).message).to.equal("User insert returned no row");
  });

  it("passes database errors up unchanged, keeping the PostgreSQL code", async () => {
    const dbError: Error & { code: string } = Object.assign(new Error("duplicate"), { code: "23505" });
    query.rejects(dbError);
    const error: unknown = await expectRejection(createUser("A", "a@b.com", "x:y"));
    expect(error).to.equal(dbError);
  });

  describe("incrementTokenVersion (logout race condition)", () => {
    it("only updates when the token version still matches", async () => {
      query.resolves(queryResult([], 1));
      const result: boolean = await incrementTokenVersion(7, 3);
      expect(result).to.equal(true);
      expect(queryCall(query).sql).to.include("WHERE id = $1 AND token_version = $2");
      expect(queryCall(query).params).to.deep.equal([7, 3]);
    });

    it("returns false when the version already changed", async () => {
      query.resolves(queryResult([], 0));
      const result: boolean = await incrementTokenVersion(7, 3);
      expect(result).to.equal(false);
    });
  });
});
