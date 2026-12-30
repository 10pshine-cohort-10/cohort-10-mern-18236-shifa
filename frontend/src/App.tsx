import type { ReactElement } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import AuthShell from "./components/AuthShell";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./hooks/useAuth";
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/LoginPage";
import NoteEditorPage from "./pages/NoteEditorPage";
import SignupPage from "./pages/SignupPage";

/** "/" opens the dashboard when logged in, otherwise the log in page. */
const RootRedirect = (): ReactElement => {
  const { isAuthenticated } = useAuth();
  return <Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />;
};

const App = (): ReactElement => (
  <Routes>
    <Route path="/" element={<RootRedirect />} />
    <Route element={<AuthShell />}>
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/login" element={<LoginPage />} />
    </Route>
    <Route
      path="/dashboard"
      element={
        <ProtectedRoute>
          <DashboardPage />
        </ProtectedRoute>
      }
    />
    <Route
      path="/notes/new"
      element={
        <ProtectedRoute>
          <NoteEditorPage />
        </ProtectedRoute>
      }
    />
    <Route
      path="/notes/:id"
      element={
        <ProtectedRoute>
          <NoteEditorPage />
        </ProtectedRoute>
      }
    />
    {/* Any other page goes to the dashboard (which sends logged-out users to /login). */}
    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Routes>
);

export default App;
