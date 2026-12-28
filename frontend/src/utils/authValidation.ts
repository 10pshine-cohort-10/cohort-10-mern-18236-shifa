import type { LoginRequest, SignupRequest } from "../services/authService";

// Domain parts cannot contain dots, so there is only one way to match (no slow backtracking).
const EMAIL_PATTERN: RegExp = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;
const MAX_EMAIL_LENGTH: number = 255;
const MAX_NAME_LENGTH: number = 100;
const MIN_PASSWORD_LENGTH: number = 8;
const MAX_PASSWORD_LENGTH: number = 128;

export type SignupField = "name" | "email" | "password";
export type LoginField = "email" | "password";
export type FieldErrors<T extends string> = Partial<Record<T, string>>;

const validateEmail = (email: string): string | undefined => {
  const trimmed: string = email.trim();
  if (trimmed === "") {
    return "Email is required";
  }
  if (trimmed.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(trimmed)) {
    return "Enter a valid email address";
  }
  return undefined;
};

export const validateSignup = (values: SignupRequest): FieldErrors<SignupField> => {
  const errors: FieldErrors<SignupField> = {};
  const name: string = values.name.trim();
  if (name.length === 0 || name.length > MAX_NAME_LENGTH) {
    errors.name = `Name must be between 1 and ${MAX_NAME_LENGTH} characters`;
  }
  const emailError: string | undefined = validateEmail(values.email);
  if (emailError !== undefined) {
    errors.email = emailError;
  }
  if (
    values.password.length < MIN_PASSWORD_LENGTH ||
    values.password.length > MAX_PASSWORD_LENGTH
  ) {
    errors.password = `Password must be between ${MIN_PASSWORD_LENGTH} and ${MAX_PASSWORD_LENGTH} characters`;
  }
  return errors;
};

export const validateLogin = (values: LoginRequest): FieldErrors<LoginField> => {
  const errors: FieldErrors<LoginField> = {};
  const emailError: string | undefined = validateEmail(values.email);
  if (emailError !== undefined) {
    errors.email = emailError;
  }
  if (values.password.length === 0) {
    errors.password = "Password is required";
  } else if (values.password.length > MAX_PASSWORD_LENGTH) {
    errors.password = `Password must be at most ${MAX_PASSWORD_LENGTH} characters`;
  }
  return errors;
};

export const hasErrors = (errors: Partial<Record<string, string>>): boolean =>
  Object.values(errors).some((message: string | undefined): boolean => message !== undefined);