import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import { AuthContext } from "../context/AuthContext";
import type { AuthContextValue } from "../context/AuthContext";
import { createAuthValue } from "../test/testUtils";

const renderProtected = (auth: AuthContextValue): void => {
  render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={["/dashboard"]}>
        <Routes>
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <p>Secret page</p>
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<p>Login page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
};

describe("ProtectedRoute", () => {
  it("redirects to /login when the user is logged out", () => {
    renderProtected(createAuthValue({ isAuthenticated: false, user: null, token: null }));
    expect(screen.getByText("Login page")).toBeInTheDocument();
    expect(screen.queryByText("Secret page")).not.toBeInTheDocument();
  });

  it("shows the page when the user is logged in", () => {
    renderProtected(createAuthValue());
    expect(screen.getByText("Secret page")).toBeInTheDocument();
  });
});
