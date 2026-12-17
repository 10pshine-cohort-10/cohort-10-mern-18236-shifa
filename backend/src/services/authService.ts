import { randomBytes, scrypt, ScryptOptions, timingSafeEqual } from "node:crypto";
import jwt, { JwtPayload } from "jsonwebtoken";
import { env } from "../config/env";
import { logger } from "../config/logger";
import { AppError } from "../errors/AppError";
import {
  createUser,
  findUserByEmail,
  findUserById,
  incrementTokenVersion,
  UserRow,
} from "../repositories/userRepository";
import { LoginInput, SignupInput } from "../validators/authValidator";

const KEY_LENGTH: number = 64;
const SALT_LENGTH: number = 16;
const TOKEN_EXPIRES_IN_SECONDS: number = 60 * 60;
const TOKEN_ISSUER: string = "notes-app-api";
const TOKEN_AUDIENCE: string = "notes-app-client";
const UNIQUE_VIOLATION_CODE: string = "23505";
const DUMMY_PASSWORD_HASH: string = `${"00".repeat(SALT_LENGTH)}:${"00".repeat(KEY_LENGTH)}`;

// Explicit scrypt cost settings, so password hashing strength is set in code and not left to defaults.
const SCRYPT_OPTIONS: ScryptOptions = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

export interface PublicUser {
  id: number;
  name: string;
  email: string;
}

export interface AuthResult {
  user: PublicUser;
  token: string;
}

export interface AuthenticatedSession {
  user: PublicUser;
  tokenVersion: number;
}

interface TokenPayload {
  userId: number;
  tokenVersion: number;
}

const deriveKey = (password: string, salt: Buffer): Promise<Buffer> =>
  new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, KEY_LENGTH, SCRYPT_OPTIONS, (error: Error | null, key: Buffer) => {
      if (error !== null) {
        reject(error);
        return;
      }
      resolve(key);
    });
  });

const hashPassword = async (password: string): Promise<string> => {
  try {
    const salt: Buffer = randomBytes(SALT_LENGTH);
    const key: Buffer = await deriveKey(password, salt);
    return `${salt.toString("hex")}:${key.toString("hex")}`;
  } catch (error) {
    logger.error({ err: error }, "Failed to hash password");
    throw error;
  }
};

const verifyPassword = async (password: string, storedHash: string): Promise<boolean> => {
  const [saltHex, keyHex]: string[] = storedHash.split(":");
  if (saltHex === undefined || keyHex === undefined) {
    return false;
  }
  try {
    const expectedKey: Buffer = Buffer.from(keyHex, "hex");
    const actualKey: Buffer = await deriveKey(password, Buffer.from(saltHex, "hex"));
    return expectedKey.length === actualKey.length && timingSafeEqual(expectedKey, actualKey);
  } catch (error) {
    logger.error({ err: error }, "Failed to verify password");
    throw error;
  }
};

const toPublicUser = (user: UserRow): PublicUser => ({
  id: user.id,
  name: user.name,
  email: user.email,
});

const createToken = (user: UserRow): string =>
  jwt.sign({ tokenVersion: user.token_version }, env.jwtSecret, {
    algorithm: "HS256",
    subject: String(user.id),
    issuer: TOKEN_ISSUER,
    audience: TOKEN_AUDIENCE,
    expiresIn: TOKEN_EXPIRES_IN_SECONDS,
  });

const verifyToken = (token: string): TokenPayload => {
  try {
    const decoded: string | JwtPayload = jwt.verify(token, env.jwtSecret, {
      algorithms: ["HS256"],
      issuer: TOKEN_ISSUER,
      audience: TOKEN_AUDIENCE,
    });
    if (typeof decoded === "string") {
      throw new Error("Unexpected token payload");
    }
    const userId: number = Number(decoded.sub);
    const tokenVersion: unknown = decoded.tokenVersion;
    if (!Number.isInteger(userId) || typeof tokenVersion !== "number") {
      throw new Error("Invalid token payload");
    }
    return { userId, tokenVersion };
  } catch {
    throw new AppError(401, "Invalid or expired token");
  }
};

const isUniqueViolation = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  (error as { code?: unknown }).code === UNIQUE_VIOLATION_CODE;

// Expected errors (AppError) pass up unchanged. Unexpected ones (for example database errors)
// are logged with context and passed up unchanged, so they still become a 500 response.
const logUnexpected = (error: unknown, action: string, context: Record<string, unknown>): void => {
  if (!(error instanceof AppError)) {
    logger.error({ err: error, ...context }, `Unexpected error during ${action}`);
  }
};

export const signup = async (input: SignupInput): Promise<AuthResult> => {
  try {
    const passwordHash: string = await hashPassword(input.password);
    const user: UserRow = await createUser(input.name, input.email, passwordHash);
    return { user: toPublicUser(user), token: createToken(user) };
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError(409, "Email is already registered");
    }
    logUnexpected(error, "signup", {});
    throw error;
  }
};

export const login = async (input: LoginInput): Promise<AuthResult> => {
  try {
    const user: UserRow | undefined = await findUserByEmail(input.email);
    // Always check a password hash, even for unknown emails, so response time does not reveal which emails exist.
    const isPasswordValid: boolean = await verifyPassword(
      input.password,
      user?.password_hash ?? DUMMY_PASSWORD_HASH
    );
    if (user === undefined || !isPasswordValid) {
      throw new AppError(401, "Invalid email or password");
    }
    return { user: toPublicUser(user), token: createToken(user) };
  } catch (error) {
    logUnexpected(error, "login", {});
    throw error;
  }
};

export const logout = async (userId: number, tokenVersion: number): Promise<void> => {
  try {
    const wasRevoked: boolean = await incrementTokenVersion(userId, tokenVersion);
    if (!wasRevoked) {
      throw new AppError(401, "Invalid or expired token");
    }
  } catch (error) {
    logUnexpected(error, "logout", { userId });
    throw error;
  }
};

export const getUserFromToken = async (token: string): Promise<AuthenticatedSession> => {
  try {
    const payload: TokenPayload = verifyToken(token);
    const user: UserRow | undefined = await findUserById(payload.userId);
    if (user === undefined || user.token_version !== payload.tokenVersion) {
      throw new AppError(401, "Invalid or expired token");
    }
    return { user: toPublicUser(user), tokenVersion: user.token_version };
  } catch (error) {
    logUnexpected(error, "token check", {});
    throw error;
  }
};
