import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { AppError } from "../errors/AppError";
import {
  createUser,
  findUserByEmail,
  findUserById,
  incrementTokenVersion,
  UserRow,
} from "../repositories/userRepository";
import { LoginInput, SignupInput } from "../validators/authValidator";

const KEY_LENGTH = 64;
const SALT_LENGTH = 16;
const TOKEN_EXPIRES_IN_SECONDS = 60 * 60;
const UNIQUE_VIOLATION_CODE = "23505";
const DUMMY_PASSWORD_HASH = `${"00".repeat(SALT_LENGTH)}:${"00".repeat(KEY_LENGTH)}`;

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
    scrypt(password, salt, KEY_LENGTH, (error: Error | null, key: Buffer) => {
      if (error !== null) {
        reject(error);
        return;
      }
      resolve(key);
    });
  });

const hashPassword = async (password: string): Promise<string> => {
  const salt: Buffer = randomBytes(SALT_LENGTH);
  const key: Buffer = await deriveKey(password, salt);
  return `${salt.toString("hex")}:${key.toString("hex")}`;
};

const verifyPassword = async (password: string, storedHash: string): Promise<boolean> => {
  const [saltHex, keyHex] = storedHash.split(":");
  if (saltHex === undefined || keyHex === undefined) {
    return false;
  }
  const expectedKey: Buffer = Buffer.from(keyHex, "hex");
  const actualKey: Buffer = await deriveKey(password, Buffer.from(saltHex, "hex"));
  return expectedKey.length === actualKey.length && timingSafeEqual(expectedKey, actualKey);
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
    expiresIn: TOKEN_EXPIRES_IN_SECONDS,
  });

const verifyToken = (token: string): TokenPayload => {
  try {
    const decoded = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });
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

export const signup = async (input: SignupInput): Promise<AuthResult> => {
  try {
    const passwordHash: string = await hashPassword(input.password);
    const user: UserRow = await createUser(input.name, input.email, passwordHash);
    return { user: toPublicUser(user), token: createToken(user) };
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError(409, "Email is already registered");
    }
    throw error;
  }
};

export const login = async (input: LoginInput): Promise<AuthResult> => {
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
};

export const logout = async (userId: number, tokenVersion: number): Promise<void> => {
  try {
    const wasRevoked: boolean = await incrementTokenVersion(userId, tokenVersion);
    if (!wasRevoked) {
      throw new AppError(401, "Invalid or expired token");
    }
  } catch (error) {
    // Pass the same error up, so database errors are not changed into login errors.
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
    // Pass the same error up, so database errors are not changed into login errors.
    throw error;
  }
};