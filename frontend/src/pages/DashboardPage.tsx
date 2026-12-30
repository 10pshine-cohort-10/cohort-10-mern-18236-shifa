import { useState } from "react";
import type { ReactElement } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { NavigateFunction } from "react-router-dom";
import DashboardHeader from "../components/DashboardHeader";
import { Icon } from "../components/Icon";
import NotesList from "../components/NotesList";
import NotesStatus from "../components/NotesStatus";
import { useAuth } from "../hooks/useAuth";
import { useNotes } from "../hooks/useNotes";
import type { UseNotesResult } from "../hooks/useNotes";
import { ApiError, logout } from "../services/authService";
import type { Note } from "../services/noteService";

const DashboardPage = (): ReactElement => {
  const { user, token, clearSession } = useAuth();
  const navigate: NavigateFunction = useNavigate();
  const { notes, status, loadError, deleteError, deletingIds, reload, removeNote }: UseNotesResult =
    useNotes();
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);

  const handleLogout = async (): Promise<void> => {
    setIsLoggingOut(true);
    const currentToken: string | null = token;
    // Log out on this device first, so a slow server can never keep the user signed in.
    clearSession();
    void navigate("/login", { replace: true });
    if (currentToken === null) {
      return;
    }
    try {
      await logout(currentToken);
    } catch (error) {
      const status: number | string = error instanceof ApiError ? error.status : "unknown";
      console.warn(`Server logout failed (status ${status}); logged out on this device only.`);
    }
  };

  const handleDelete = (note: Note): void => {
    if (!window.confirm(`Delete "${note.title}"? This cannot be undone.`)) {
      return;
    }
    void removeNote(note.id);
  };

  const renderNotes = (): ReactElement => {
    if (status === "loading") {
      return <NotesStatus kind="loading" />;
    }
    if (status === "error") {
      return <NotesStatus kind="error" message={loadError ?? "Could not load notes."} onRetry={reload} />;
    }
    if (notes.length === 0) {
      return <NotesStatus kind="empty" />;
    }
    return <NotesList notes={notes} deletingIds={deletingIds} onDelete={handleDelete} />;
  };

  return (
    <main className="dashboard-page">
      <DashboardHeader
        name={user?.name ?? ""}
        email={user?.email ?? ""}
        isLoggingOut={isLoggingOut}
        onLogout={(): void => {
          void handleLogout();
        }}
      />
      <section className="notes-section" aria-labelledby="notes-heading">
        <div className="notes-toolbar">
          <div>
            <h2 id="notes-heading">My notes</h2>
            <p className="notes-subtitle">
              {status === "ready" && notes.length > 0 ? `${notes.length} ${notes.length === 1 ? "note" : "notes"} · ` : ""}
              Every big idea starts as a small page.
            </p>
          </div>
          <Link className="button button-primary" to="/notes/new">
            <Icon name="plus" />
            <span>New note</span>
          </Link>
        </div>
        {deleteError !== null && (
          <p className="form-error" role="alert">
            {deleteError}
          </p>
        )}
        {renderNotes()}
      </section>
    </main>
  );
};

export default DashboardPage;
