const configuredUrl: unknown = import.meta.env.VITE_API_URL;

export const API_BASE_URL: string =
  typeof configuredUrl === "string" && configuredUrl.trim() !== "" ? configuredUrl : "/api";

export const NETWORK_ERROR_MESSAGE: string =
  "Cannot reach the server. Please check your connection and try again.";
export const GENERIC_ERROR_MESSAGE: string = "Something went wrong. Please try again.";

export class ApiError extends Error {
  public readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const isAbortError = (error: unknown): boolean =>
  error instanceof DOMException && error.name === "AbortError";

export const readJson = async (response: Response): Promise<unknown> => {
  try {
    const data: unknown = await response.json();
    return data;
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    return undefined;
  }
};

export const readErrorMessage = (data: unknown): string =>
  isRecord(data) && typeof data.message === "string" ? data.message : GENERIC_ERROR_MESSAGE;