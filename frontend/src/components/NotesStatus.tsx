import type { ReactElement } from "react";

type NotesStatusProps =
  | { kind: "loading" }
  | { kind: "empty" }
  | { kind: "error"; message: string; onRetry: () => void };

const SKELETON_CARDS: number[] = [1, 2, 3];

/** Loading, empty and error states for the notes list. */
const NotesStatus = (props: NotesStatusProps): ReactElement => {
  if (props.kind === "loading") {
    return (
      <div className="notes-status">
        <p className="notes-status-text" role="status">
          Loading notes...
        </p>
        <div className="skeleton-grid" aria-hidden="true">
          {SKELETON_CARDS.map(
            (card: number): ReactElement => (
              <div key={card} className="skeleton-card" />
            )
          )}
        </div>
      </div>
    );
  }
  if (props.kind === "empty") {
    return (
      <div className="notes-empty">
        <svg className="notes-empty-art" viewBox="0 0 160 120" aria-hidden="true" focusable="false">
          <rect x="34" y="18" width="78" height="92" rx="14" className="art-page-back" />
          <rect x="46" y="10" width="78" height="92" rx="14" className="art-page" />
          <path d="M62 40h46M62 54h46M62 68h30" className="art-lines" />
          <circle cx="122" cy="92" r="16" className="art-bloom" />
          <path
            d="M122 82c1.6 4 3.6 6 7.5 7.5-3.9 1.6-5.9 3.6-7.5 7.5-1.6-3.9-3.6-5.9-7.5-7.5 3.9-1.5 5.9-3.5 7.5-7.5z"
            className="art-sparkle"
          />
        </svg>
        <p className="notes-empty-title">No notes yet</p>
        <p className="notes-empty-text">Click "New note" to plant your first idea.</p>
      </div>
    );
  }
  return (
    <div className="notes-status">
      <p className="form-error" role="alert">
        {props.message}
      </p>
      <button type="button" className="button" onClick={props.onRetry}>
        Try again
      </button>
    </div>
  );
};

export default NotesStatus;
