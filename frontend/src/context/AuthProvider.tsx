import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { AuthContext } from "./AuthContext";
import type { AuthContextValue } from "./AuthContext";
import { isAuthUser } from "../services/authService";
import type { AuthResponse, AuthUser } from "../services/authService";

const STORAGE_KEY: string = "notesApp.session";
const FALLBACK_TOKEN_LIFETIME_MS: number = 60 * 60 * 1000;

interface StoredSession {
  token: string;
  user: AuthUser;
  expiresAt: number;
}

interface AuthProviderProps {
  children: ReactNode;
}

const isStoredSession = (value: unknown): value is StoredSession =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as Partial<StoredSession>).token === "string" &&
  typeof (value as Partial<StoredSession>).expiresAt === "number" &&
  isAuthUser((value as Partial<StoredSession>).user);

const removeStoredSession = (): void => {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage is not available (for example a private window); nothing to remove.
  }
};

const loadSession = (): StoredSession | null => {
  try {
    const raw: string | null = window.sessionStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isStoredSession(parsed) || parsed.expiresAt <= Date.now()) {
      removeStoredSession();
      return null;
    }
    return parsed;
  } catch {
    removeStoredSession();
    return null;
  }
};


const readTokenExpiry = (token: string): number | null => {
  try {
    const payloadPart: string | undefined = token.split(".")[1];
    if (payloadPart === undefined) {
      return null;
    }
    const base64: string = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
    const payload: unknown = JSON.parse(window.atob(base64));
    const exp: unknown =
      typeof payload === "object" && payload !== null
        ? (payload as { exp?: unknown }).exp
        : undefined;
    return typeof exp === "number" ? exp * 1000 : null;
  } catch {
    return null;
  }
};

const AuthProvider = ({ children }: AuthProviderProps): ReactElement => {
  const [session, setSession] = useState<StoredSession | null>(loadSession);

  const saveSession = useCallback((auth: AuthResponse): void => {
    const expiresAt: number =
      readTokenExpiry(auth.token) ?? Date.now() + FALLBACK_TOKEN_LIFETIME_MS;
    const next: StoredSession = { token: auth.token, user: auth.user, expiresAt };
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage is not available; remove any old session and keep the new one in memory only.
      removeStoredSession();
    }
    setSession(next);
  }, []);
  /** Logs the user out on this device (removes the stored token and user). */
  const clearSession = useCallback((): void => {
    removeStoredSession();
    setSession(null);
  }, []);
 
  useEffect((): (() => void) | undefined => {
    if (session === null) {
      return undefined;
    }
    const remainingMs: number = Math.max(session.expiresAt - Date.now(), 0);
    const timerId: number = window.setTimeout((): void => {
      removeStoredSession();
      setSession(null);
    }, remainingMs);
    return (): void => {
      window.clearTimeout(timerId);
    };
  }, [session]);

   const value: AuthContextValue = useMemo(
    (): AuthContextValue => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      isAuthenticated: session !== null,
      saveSession,
      clearSession,
    }),
    [session, saveSession, clearSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthProvider;