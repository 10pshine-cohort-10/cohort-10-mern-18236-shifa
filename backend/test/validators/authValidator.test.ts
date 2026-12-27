import { expect } from "chai";
import { LoginInput, SignupInput, validateLogin, validateSignup } from "../../src/validators/authValidator";
import { captureThrow, expectAppError } from "../helpers";

const validSignup: Record<string, unknown> = {
  name: "  Test User  ",
  email: "  Test@Example.COM ",
  password: "Password123",
};

describe("authValidator", () => {
  describe("validateSignup", () => {
    it("returns trimmed name, lower-case email and the password", () => {
      const result: SignupInput = validateSignup(validSignup);
      expect(result).to.deep.equal({
        name: "Test User",
        email: "test@example.com",
        password: "Password123",
      });
    });

    it("rejects a body that is not an object", () => {
      expectAppError(captureThrow(() => validateSignup(["not", "an", "object"])), 400);
    });

    it("rejects an invalid email", () => {
      expectAppError(captureThrow(() => validateSignup({ ...validSignup, email: "not-an-email" })), 400);
    });

    it("rejects a password shorter than 8 characters", () => {
      expectAppError(captureThrow(() => validateSignup({ ...validSignup, password: "short" })), 400);
    });

    it("rejects a password longer than 128 characters", () => {
      expectAppError(
        captureThrow(() => validateSignup({ ...validSignup, password: "a".repeat(129) })),
        400
      );
    });

    it("rejects a missing name", () => {
      expectAppError(captureThrow(() => validateSignup({ ...validSignup, name: undefined })), 400);
    });

    it("rejects a NUL character in the name", () => {
      expectAppError(
        captureThrow(() => validateSignup({ ...validSignup, name: "A\u0000B" })),
        400,
        "Name contains invalid characters"
      );
    });

    it("rejects a NUL character in the email", () => {
      expectAppError(captureThrow(() => validateSignup({ ...validSignup, email: "a\u0000@b.com" })), 400);
    });
  });

  describe("validateLogin", () => {
    it("returns the normalized email and the password", () => {
      const result: LoginInput = validateLogin({ email: " USER@example.com ", password: "anything" });
      expect(result).to.deep.equal({ email: "user@example.com", password: "anything" });
    });

    it("rejects a missing password", () => {
      expectAppError(captureThrow(() => validateLogin({ email: "user@example.com" })), 400);
    });

    it("rejects a missing email", () => {
      expectAppError(captureThrow(() => validateLogin({ password: "Password123" })), 400);
    });
  });
});
