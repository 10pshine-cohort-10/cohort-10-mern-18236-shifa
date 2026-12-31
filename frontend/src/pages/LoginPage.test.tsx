import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { UserEvent } from "@testing-library/user-event";
import LoginPage from "./LoginPage";
import { ApiError, login } from "../services/authService";
import type { AuthResponse } from "../services/authService";
import type { AuthContextValue } from "../context/AuthContext";
import { createAuthValue, createDeferred, FAKE_TOKEN, renderPage, TEST_USER } from "../test/testUtils";
import type { Deferred } from "../test/testUtils";

jest.mock("../services/authService", (): typeof import("../services/authService") => ({
  ...jest.requireActual<typeof import("../services/authService")>("../services/authService"),
  login: jest.fn(),
}));

const mockedLogin: jest.MockedFunction<typeof login> = login as jest.MockedFunction<typeof login>;
const PASSWORD: string = "fake-password-1";
const AUTH_RESPONSE: AuthResponse = { user: TEST_USER, token: FAKE_TOKEN };

const renderLogin = (auth: AuthContextValue = createAuthValue()): UserEvent => {
  renderPage(<LoginPage />, { route: "/login", path: "/login", auth });
  return userEvent.setup();
};

const fillAndSubmit = async (user: UserEvent, email: string, password: string): Promise<void> => {
  await user.type(screen.getByLabelText("Email"), email);
  await user.type(screen.getByLabelText("Password"), password);
  await user.click(screen.getByRole("button", { name: "Log in" }));
};

describe("LoginPage", () => {
  it("renders the email and password fields", () => {
    renderLogin();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Log in" })).toBeEnabled();
  });

  it("shows validation errors and does not call login for empty fields", async () => {
    const user: UserEvent = renderLogin();
    await user.click(screen.getByRole("button", { name: "Log in" }));
    expect(screen.getByText("Email is required")).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();
    expect(mockedLogin).not.toHaveBeenCalled();
  });

  it("calls login with the trimmed email, saves the session and goes to the dashboard", async () => {
    mockedLogin.mockResolvedValue(AUTH_RESPONSE);
    const auth: AuthContextValue = createAuthValue({ isAuthenticated: false, user: null, token: null });
    const user: UserEvent = renderLogin(auth);
    await fillAndSubmit(user, "  test@example.com  ", PASSWORD);
    expect(mockedLogin).toHaveBeenCalledWith({ email: "test@example.com", password: PASSWORD });
    expect(await screen.findByText("Dashboard page")).toBeInTheDocument();
    expect(auth.saveSession).toHaveBeenCalledWith(AUTH_RESPONSE);
  });

  it("shows the backend message for a 401", async () => {
    mockedLogin.mockRejectedValue(new ApiError(401, "Invalid email or password"));
    const user: UserEvent = renderLogin();
    await fillAndSubmit(user, "test@example.com", PASSWORD);
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
  });

  it("ignores a late login response after the user has left the page", async () => {
    const deferred: Deferred<AuthResponse> = createDeferred<AuthResponse>();
    mockedLogin.mockReturnValue(deferred.promise);
    const auth: AuthContextValue = createAuthValue();
    renderPage(<LoginPage />, { route: "/login", path: "/login", auth });
    const user: UserEvent = userEvent.setup();
    await fillAndSubmit(user, "test@example.com", PASSWORD);
    cleanup();
    deferred.resolve(AUTH_RESPONSE);
    await deferred.promise;
    expect(auth.saveSession).not.toHaveBeenCalled();
  });

  it("disables the button while logging in", async () => {
    const deferred: Deferred<AuthResponse> = createDeferred<AuthResponse>();
    mockedLogin.mockReturnValue(deferred.promise);
    const user: UserEvent = renderLogin();
    await fillAndSubmit(user, "test@example.com", PASSWORD);
    expect(screen.getByRole("button", { name: "Logging in..." })).toBeDisabled();
    deferred.resolve(AUTH_RESPONSE);
    await waitFor((): void => {
      expect(screen.getByText("Dashboard page")).toBeInTheDocument();
    });
  });
});
