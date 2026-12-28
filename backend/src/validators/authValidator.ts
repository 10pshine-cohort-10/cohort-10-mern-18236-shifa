import { AppError } from "../errors/AppError";

// Domain parts cannot contain dots, so there is only one way to match (no slow backtracking).
const EMAIL_PATTERN: RegExp = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;
const NUL_CHARACTER: string = "\u0000";
const MAX_EMAIL_LENGTH: number = 255;
const MAX_NAME_LENGTH: number = 100;
const MIN_PASSWORD_LENGTH: number = 8;
const MAX_PASSWORD_LENGTH: number = 128;

export interface SignupInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

const toRecord = (body: unknown): Record<string, unknown> => {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new AppError(400, "Request body must be a JSON object");
  }
  return body as Record<string, unknown>;
};

// Signup checks the email format. Login only checks the basics, so accounts created
// under an older, looser email rule can still log in (the database lookup decides).
const readEmail = (value: unknown, checkFormat: boolean): string => {
  if (typeof value !== "string" || value.includes(NUL_CHARACTER)) {
    throw new AppError(400, "A valid email is required");
  }
  const email: string = value.trim().toLowerCase();
  if (
    email.length === 0 ||
    email.length > MAX_EMAIL_LENGTH ||
    (checkFormat && !EMAIL_PATTERN.test(email))
  ) {
    throw new AppError(400, "A valid email is required");
  }
  return email;
};

const readName = (value: unknown): string => {
  if (typeof value !== "string") {
    throw new AppError(400, "Name is required");
  }
  if (value.includes(NUL_CHARACTER)) {
    throw new AppError(400, "Name contains invalid characters");
  }
  const name: string = value.trim();
  if (name.length === 0 || name.length > MAX_NAME_LENGTH) {
    throw new AppError(400, `Name must be between 1 and ${MAX_NAME_LENGTH} characters`);
  }
  return name;
};

export const validateSignup = (body: unknown): SignupInput => {
  const data: Record<string, unknown> = toRecord(body);
  const password: unknown = data.password;
  if (
    typeof password !== "string" ||
    password.length < MIN_PASSWORD_LENGTH ||
    password.length > MAX_PASSWORD_LENGTH
  ) {
    throw new AppError(
      400,
      `Password must be between ${MIN_PASSWORD_LENGTH} and ${MAX_PASSWORD_LENGTH} characters`
    );
  }
  return { name: readName(data.name), email: readEmail(data.email, true), password };
};

export const validateLogin = (body: unknown): LoginInput => {
  const data: Record<string, unknown> = toRecord(body);
  const password: unknown = data.password;
  if (typeof password !== "string" || password.length === 0 || password.length > MAX_PASSWORD_LENGTH) {
    throw new AppError(400, "Email and password are required");
  }
  return { email: readEmail(data.email, false), password };
};