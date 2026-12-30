import { API_BASE_URL } from "./api";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
}

export interface AuthResponse {
  user: AuthUser;
  token: string;
}

export interface SignupRequest {
  name: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export class ApiError extends Error {
  public readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const NETWORK_ERROR_MESSAGE: string =
  "Cannot reach the server. Please check your connection and try again.";
const GENERIC_ERROR_MESSAGE: string = "Something went wrong. Please try again.";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const isAuthUser = (value: unknown): value is AuthUser =>
  isRecord(value) &&
  typeof value.id === "number" &&
  typeof value.name === "string" &&
  typeof value.email === "string";

const isAuthResponse = (value: unknown): value is AuthResponse =>
  isRecord(value) && typeof value.token === "string" && isAuthUser(value.user);

const readJson = async (response: Response): Promise<unknown> => {
  try {
    const data: unknown = await response.json();
    return data;
  } catch {
    return undefined;
  }
};

const postAuth = async (
  path: string,
  body: SignupRequest | LoginRequest
): Promise<AuthResponse> => {
  try {
    const response: Response = await fetch(`${API_BASE_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data: unknown = await readJson(response);

    if (!response.ok) {
      const message: string =
        isRecord(data) && typeof data.message === "string" ? data.message : GENERIC_ERROR_MESSAGE;
      throw new ApiError(response.status, message);
    }
    if (!isAuthResponse(data)) {
      throw new ApiError(response.status, GENERIC_ERROR_MESSAGE);
    }
    return data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(0, NETWORK_ERROR_MESSAGE);
  }
};

export const signup = (input: SignupRequest): Promise<AuthResponse> =>
  postAuth("/auth/signup", input);

export const login = (input: LoginRequest): Promise<AuthResponse> =>
  postAuth("/auth/login", input);