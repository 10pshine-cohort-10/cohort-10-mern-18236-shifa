import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { UserEvent } from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import DashboardPage from "./DashboardPage";
import ProtectedRoute from "../components/ProtectedRoute";
import AuthProvider from "../context/AuthProvider";
import type { AuthContextValue } from "../context/AuthContext";
import { ApiError, logout } from "../services/authService";
import { deleteNote, fetchNotes } from "../services/noteService";
import type { Note } from "../services/noteService";
import { createAuthValue, createDeferred, FAKE_TOKEN, renderPage, TEST_USER } from "../test/testUtils";
import type { Deferred } from "../test/testUtils";

jest.mock("../services/authService", (): typeof import("../services/authService") => ({
  ...jest.requireActual<typeof import("../services/authService")>("../services/authService"),
  logout: jest.fn(),
}));

jest.mock("../services/noteService", (): typeof import("../services/noteService") => ({
  ...jest.requireActual<typeof import("../services/noteService")>("../services/noteService"),
  fetchNotes: jest.fn(),
  deleteNote: jest.fn(),
}));

const mockedFetchNotes: jest.MockedFunction<typeof fetchNotes> = fetchNotes as jest.MockedFunction<typeof fetchNotes>;
const mockedDeleteNote: jest.MockedFunction<typeof deleteNote> = deleteNote as jest.MockedFunction<typeof deleteNote>;
const mockedLogout: jest.MockedFunction<typeof logout> = logout as jest.MockedFunction<typeof logout>;

const SHOPPING_NOTE: Note = {
  id: 1,
  title: "Shopping",
  content: "<p>Milk &amp; <b>eggs</b></p>",
  createdAt: "2026-01-01T10:00:00.000Z",
  updatedAt: "2026-01-02T10:00:00.000Z",
};

const renderDashboard = (auth: AuthContextValue = createAuthValue()): UserEvent => {
  renderPage(<DashboardPage />, { route: "/dashboard", path: "/dashboard", auth });
  return userEvent.setup();
};

describe("DashboardPage", () => {
  it("shows the user's name and email", async () => {
    mockedFetchNotes.mockResolvedValue([]);
    renderDashboard();
    expect(screen.getByRole("heading", { name: TEST_USER.name })).toBeInTheDocument();
    expect(screen.getByText(TEST_USER.email)).toBeInTheDocument();
    expect(await screen.findByText(/No notes yet/)).toBeInTheDocument();
  });

  it("shows the loading state while notes load", async () => {
    const deferred: Deferred<Note[]> = createDeferred<Note[]>();
    mockedFetchNotes.mockReturnValue(deferred.promise);
    renderDashboard();
    expect(screen.getByRole("status")).toHaveTextContent("Loading notes...");
    deferred.resolve([]);
    expect(await screen.findByText(/No notes yet/)).toBeInTheDocument();
  });

  it("shows the empty state when there are no notes", async () => {
    mockedFetchNotes.mockResolvedValue([]);
    renderDashboard();
    expect(await screen.findByText(/No notes yet/)).toBeInTheDocument();
    expect(mockedFetchNotes).toHaveBeenCalledWith(FAKE_TOKEN, expect.any(AbortSignal));
  });

  it("shows the notes with a plain-text preview", async () => {
    mockedFetchNotes.mockResolvedValue([SHOPPING_NOTE]);
    renderDashboard();
    expect(await screen.findByRole("heading", { name: "Shopping" })).toBeInTheDocument();
    expect(screen.getByText("Milk & eggs")).toBeInTheDocument();
  });

  it("shows an error with a retry button that loads the notes again", async () => {
    mockedFetchNotes.mockRejectedValueOnce(new ApiError(500, "Server is down")).mockResolvedValueOnce([]);
    const user: UserEvent = renderDashboard();
    expect(await screen.findByRole("alert")).toHaveTextContent("Server is down");
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText(/No notes yet/)).toBeInTheDocument();
    expect(mockedFetchNotes).toHaveBeenCalledTimes(2);
  });

  it("deletes a note after confirmation and removes it from the list", async () => {
    mockedFetchNotes.mockResolvedValue([SHOPPING_NOTE]);
    mockedDeleteNote.mockResolvedValue(undefined);
    jest.spyOn(window, "confirm").mockReturnValue(true);
    const user: UserEvent = renderDashboard();
    await user.click(await screen.findByRole("button", { name: "Delete note Shopping" }));
    await waitFor((): void => {
      expect(screen.queryByRole("heading", { name: "Shopping" })).not.toBeInTheDocument();
    });
    expect(mockedDeleteNote).toHaveBeenCalledWith(FAKE_TOKEN, SHOPPING_NOTE.id);
  });

  it("does not delete when the confirmation is cancelled", async () => {
    mockedFetchNotes.mockResolvedValue([SHOPPING_NOTE]);
    jest.spyOn(window, "confirm").mockReturnValue(false);
    const user: UserEvent = renderDashboard();
    await user.click(await screen.findByRole("button", { name: "Delete note Shopping" }));
    expect(mockedDeleteNote).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "Shopping" })).toBeInTheDocument();
  });

  it("shows the error when a delete fails", async () => {
    mockedFetchNotes.mockResolvedValue([SHOPPING_NOTE]);
    mockedDeleteNote.mockRejectedValue(new ApiError(404, "Note not found"));
    jest.spyOn(window, "confirm").mockReturnValue(true);
    const user: UserEvent = renderDashboard();
    await user.click(await screen.findByRole("button", { name: "Delete note Shopping" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Note not found");
  });

  it("logs out: clears the session, calls logout and goes to /login", async () => {
    mockedFetchNotes.mockResolvedValue([]);
    mockedLogout.mockResolvedValue(undefined);
    const auth: AuthContextValue = createAuthValue();
    const user: UserEvent = renderDashboard(auth);
    await user.click(screen.getByRole("button", { name: "Log out" }));
    expect(await screen.findByText("Login page")).toBeInTheDocument();
    expect(auth.clearSession).toHaveBeenCalled();
    expect(mockedLogout).toHaveBeenCalledWith(FAKE_TOKEN);
  });

  it("clears the session and redirects to /login on a 401", async () => {
    // Real AuthProvider and ProtectedRoute, with a fake stored session.
    window.sessionStorage.setItem(
      "notesApp.session",
      JSON.stringify({ token: FAKE_TOKEN, user: TEST_USER, expiresAt: Date.now() + 60 * 60 * 1000 })
    );
    mockedFetchNotes.mockRejectedValue(new ApiError(401, "Invalid or expired token"));
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={["/dashboard"]}>
          <Routes>
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route path="/login" element={<p>Login page</p>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );
    expect(await screen.findByText("Login page")).toBeInTheDocument();
    expect(window.sessionStorage.getItem("notesApp.session")).toBeNull();
  });
});
