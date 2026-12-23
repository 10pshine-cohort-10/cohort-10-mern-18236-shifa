import { useCallback } from "react";
import type { FormEvent, ReactElement } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import type { NavigateFunction } from "react-router-dom";
import FormField from "../components/FormField";
import RichTextEditor from "../components/RichTextEditor";
import { useNoteEditor } from "../hooks/useNoteEditor";
import type { UseNoteEditorResult } from "../hooks/useNoteEditor";
import { MAX_CONTENT_LENGTH } from "../utils/noteValidation";
import "../styles/editor.css";

const NOTE_ID_PATTERN: RegExp = /^[1-9]\d{0,9}$/;
const CONTENT_LABEL_ID: string = "note-content-label";

/** "new" (no id) means create; an invalid id becomes 0, which is never found. */
const parseRouteId = (id: string | undefined): number | null => {
  if (id === undefined) {
    return null;
  }
  return NOTE_ID_PATTERN.test(id) ? Number(id) : 0;
};

interface NoteEditorFormProps {
  noteId: number | null;
}

/** The editor for one note. It is re-created whenever the note id in the address changes. */
const NoteEditorForm = ({ noteId }: NoteEditorFormProps): ReactElement => {
  const navigate: NavigateFunction = useNavigate();

  const goToDashboard = useCallback((): void => {
    void navigate("/dashboard");
  }, [navigate]);

  const editor: UseNoteEditorResult = useNoteEditor(noteId, goToDashboard);
  const heading: string = noteId === null ? "New note" : "Edit note";

  const handleCancel = (): void => {
    if (editor.isDirty && !window.confirm("Discard your unsaved changes?")) {
      return;
    }
    editor.discardDraft();
    goToDashboard();
  };

  if (editor.status === "loading") {
    return (
      <main className="editor-page">
        <p className="notes-status" role="status">
          Loading note...
        </p>
      </main>
    );
  }

  if (editor.status === "not-found" || editor.status === "error") {
    return (
      <main className="editor-page">
        <div className="notes-status">
          <p className="form-error" role="alert">
            {editor.status === "not-found" ? "Note not found" : editor.loadError}
          </p>
          <div className="editor-actions">
            {editor.status === "error" && (
              <button type="button" className="button" onClick={editor.reload}>
                Try again
              </button>
            )}
            <Link className="button" to="/dashboard">
              Back to dashboard
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="editor-page">
      <form
        className="editor-form"
        noValidate
        onSubmit={(event: FormEvent<HTMLFormElement>): void => {
          event.preventDefault();
          void editor.save();
        }}
      >
        <h1 className="editor-heading">{heading}</h1>
        {editor.hasRestoredDraft && (
          <p className="draft-notice" role="status">
            Your unsaved changes were restored.
          </p>
        )}
        {editor.saveError !== null && (
          <p className="form-error" role="alert">
            {editor.saveError}
          </p>
        )}
        {/* A disabled fieldset locks the title while saving, so no change is lost. */}
        <fieldset className="editor-fieldset" disabled={editor.isSaving}>
          <FormField
            id="note-title"
            label="Title"
            type="text"
            autoComplete="off"
            value={editor.title}
            error={editor.fieldErrors.title}
            onChange={editor.setTitle}
          />
        </fieldset>
        <div className="form-field">
          <span id={CONTENT_LABEL_ID} className="editor-label">
            Content
          </span>
          <RichTextEditor
            initialContent={editor.content}
            labelId={CONTENT_LABEL_ID}
            disabled={editor.isSaving}
            invalid={editor.fieldErrors.content !== undefined}
            onChange={editor.setContent}
          />
          <p
            className={
              editor.content.length > MAX_CONTENT_LENGTH ? "char-count field-error" : "char-count"
            }
          >
            {editor.content.length.toLocaleString()} / {MAX_CONTENT_LENGTH.toLocaleString()} characters
            (including formatting)
          </p>
          {editor.fieldErrors.content !== undefined && (
            <p className="field-error">{editor.fieldErrors.content}</p>
          )}
        </div>
        <div className="editor-actions">
          <button type="submit" className="button button-primary" disabled={editor.isSaving}>
            {editor.isSaving ? "Saving..." : "Save"}
          </button>
          <button
            type="button"
            className="button"
            onClick={handleCancel}
            disabled={editor.isSaving}
          >
            Cancel
          </button>
        </div>
      </form>
    </main>
  );
};

/** Reads the note id from the address and gives each note its own fresh editor (key). */
const NoteEditorPage = (): ReactElement => {
  const { id } = useParams<{ id: string }>();
  return <NoteEditorForm key={id ?? "new"} noteId={parseRouteId(id)} />;
};

export default NoteEditorPage;