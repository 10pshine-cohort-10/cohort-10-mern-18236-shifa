import {
  API_BASE_URL,
  ApiError,
  GENERIC_ERROR_MESSAGE,
  NETWORK_ERROR_MESSAGE,
  isRecord,
  readErrorMessage,
  readJson,
} from "./api";

export { ApiError } from "./api";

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

export const isAuthUser = (value: unknown): value is AuthUser =>
  isRecord(value) &&
  typeof value.id === "number" &&
  typeof value.name === "string" &&
  typeof value.email === "string";

const isAuthResponse = (value: unknown): value is AuthResponse =>
  isRecord(value) && typeof value.token === "string" && isAuthUser(value.user);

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
      throw new ApiError(response.status, readErrorMessage(data));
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

export const logout = async (token: string): Promise<void> => {
  try {
    const response: Response = await fetch(`${API_BASE_URL}/auth/logout`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      const data: unknown = await readJson(response);
      throw new ApiError(response.status, readErrorMessage(data));
    }
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(0, NETWORK_ERROR_MESSAGE);
  }
};