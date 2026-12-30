import type { ReactElement } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardPage from "./pages/DashboardPage";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import NoteEditorPage from "./pages/NoteEditorPage";
import SignupPage from "./pages/SignupPage";

const App = (): ReactElement => (
  <Routes>
    <Route path="/" element={<HomePage />} />
    <Route path="/signup" element={<SignupPage />} />
    <Route path="/login" element={<LoginPage />} />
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
    {/* Any other page goes to the dashboard. */}
    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Routes>
);

export default App;