import { render } from "@testing-library/react";
import type { RenderResult } from "@testing-library/react";
import type { ReactElement } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import type { AuthContextValue } from "../context/AuthContext";
import type { AuthUser } from "../services/authService";

export const TEST_USER: AuthUser = { id: 1, name: "Test User", email: "test@example.com" };
export const FAKE_TOKEN: string = "fake-test-token";

/** A logged-in auth context with mock functions; override any field per test. */
export const createAuthValue = (overrides: Partial<AuthContextValue> = {}): AuthContextValue => ({
  user: TEST_USER,
  token: FAKE_TOKEN,
  isAuthenticated: true,
  saveSession: jest.fn(),
  clearSession: jest.fn(),
  ...overrides,
});

interface RenderPageOptions {
  route: string;
  path: string;
  auth?: AuthContextValue;
}

/**
 * Renders one page at a route, inside a fake auth context and a memory router.
 * /login and /dashboard show simple markers, so tests can check redirects.
 */
export const renderPage = (page: ReactElement, options: RenderPageOptions): RenderResult => {
  const auth: AuthContextValue = options.auth ?? createAuthValue();
  return render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={[options.route]}>
        <Routes>
          <Route path={options.path} element={page} />
          {options.path !== "/login" && <Route path="/login" element={<p>Login page</p>} />}
          {options.path !== "/dashboard" && <Route path="/dashboard" element={<p>Dashboard page</p>} />}
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
};

export interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
}

/** A promise the test resolves by hand, to check loading states without timers. */
export const createDeferred = <T,>(): Deferred<T> => {
  let resolve: (value: T) => void = (): void => undefined;
  const promise: Promise<T> = new Promise<T>((done: (value: T) => void): void => {
    resolve = done;
  });
  return { promise, resolve };
};
