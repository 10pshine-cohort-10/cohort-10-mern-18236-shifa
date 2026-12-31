import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { UserEvent } from "@testing-library/user-event";
import SignupPage from "./SignupPage";
import { ApiError, signup } from "../services/authService";
import type { AuthResponse } from "../services/authService";
import type { AuthContextValue } from "../context/AuthContext";
import { createAuthValue, createDeferred, FAKE_TOKEN, renderPage, TEST_USER } from "../test/testUtils";
import type { Deferred } from "../test/testUtils";

jest.mock("../services/authService", (): typeof import("../services/authService") => ({
  ...jest.requireActual<typeof import("../services/authService")>("../services/authService"),
  signup: jest.fn(),
}));

const mockedSignup: jest.MockedFunction<typeof signup> = signup as jest.MockedFunction<typeof signup>;
const PASSWORD: string = "fake-password-1";
const AUTH_RESPONSE: AuthResponse = { user: TEST_USER, token: FAKE_TOKEN };

const renderSignup = (auth: AuthContextValue = createAuthValue()): UserEvent => {
  renderPage(<SignupPage />, { route: "/signup", path: "/signup", auth });
  return userEvent.setup();
};

const fillAndSubmit = async (user: UserEvent, name: string, email: string, password: string): Promise<void> => {
  await user.type(screen.getByLabelText("Name"), name);
  await user.type(screen.getByLabelText("Email"), email);
  await user.type(screen.getByLabelText("Password"), password);
  await user.click(screen.getByRole("button", { name: "Sign up" }));
};

describe("SignupPage", () => {
  it("renders the name, email and password fields", () => {
    renderSignup();
    expect(screen.getByLabelText("Name")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
  });

  it("shows validation errors for bad input and does not call signup", async () => {
    const user: UserEvent = renderSignup();
    await fillAndSubmit(user, " ", "not-an-email", "short");
    expect(screen.getByText("Name must be between 1 and 100 characters")).toBeInTheDocument();
    expect(screen.getByText("Enter a valid email address")).toBeInTheDocument();
    expect(screen.getByText("Password must be between 8 and 128 characters")).toBeInTheDocument();
    expect(mockedSignup).not.toHaveBeenCalled();
  });

  it("clears a field's error when the user edits it", async () => {
    const user: UserEvent = renderSignup();
    await user.click(screen.getByRole("button", { name: "Sign up" }));
    expect(screen.getByText("Email is required")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Email"), "a");
    expect(screen.queryByText("Email is required")).not.toBeInTheDocument();
  });

  it("calls signup with trimmed data, saves the session and goes to the dashboard", async () => {
    mockedSignup.mockResolvedValue(AUTH_RESPONSE);
    const auth: AuthContextValue = createAuthValue({ isAuthenticated: false, user: null, token: null });
    const user: UserEvent = renderSignup(auth);
    await fillAndSubmit(user, "  Test User ", " test@example.com ", PASSWORD);
    expect(mockedSignup).toHaveBeenCalledWith({
      name: "Test User",
      email: "test@example.com",
      password: PASSWORD,
    });
    expect(await screen.findByText("Dashboard page")).toBeInTheDocument();
    expect(auth.saveSession).toHaveBeenCalledWith(AUTH_RESPONSE);
  });

  it("shows the backend message when the email is already registered", async () => {
    mockedSignup.mockRejectedValue(new ApiError(409, "Email is already registered"));
    const user: UserEvent = renderSignup();
    await fillAndSubmit(user, "Test User", "test@example.com", PASSWORD);
    expect(await screen.findByRole("alert")).toHaveTextContent("Email is already registered");
  });

  it("disables the button while creating the account", async () => {
    const deferred: Deferred<AuthResponse> = createDeferred<AuthResponse>();
    mockedSignup.mockReturnValue(deferred.promise);
    const user: UserEvent = renderSignup();
    await fillAndSubmit(user, "Test User", "test@example.com", PASSWORD);
    expect(screen.getByRole("button", { name: "Creating account..." })).toBeDisabled();
    deferred.resolve(AUTH_RESPONSE);
    await waitFor((): void => {
      expect(screen.getByText("Dashboard page")).toBeInTheDocument();
    });
  });
});
