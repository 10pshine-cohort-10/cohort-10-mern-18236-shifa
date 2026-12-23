import { createContext } from "react";
import type { Context } from "react";
import type { AuthResponse, AuthUser } from "../services/authService";

export interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  saveSession: (auth: AuthResponse) => void;
  clearSession: () => void;
}

export const AuthContext: Context<AuthContextValue | undefined> = createContext<
  AuthContextValue | undefined
>(undefined);