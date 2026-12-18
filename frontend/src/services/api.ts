const configuredUrl: unknown = import.meta.env.VITE_API_URL;

export const API_BASE_URL: string =
  typeof configuredUrl === "string" && configuredUrl.trim() !== "" ? configuredUrl : "/api";