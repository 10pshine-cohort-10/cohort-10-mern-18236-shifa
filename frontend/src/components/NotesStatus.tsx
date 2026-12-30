import type { ReactElement } from "react";

type NotesStatusProps =
  | { kind: "loading" }
  | { kind: "empty" }
  | { kind: "error"; message: string; onRetry: () => void };

const NotesStatus = (props: NotesStatusProps): ReactElement => {
  if (props.kind === "loading") {
    return (
      <p className="notes-status" role="status">
        Loading notes...
      </p>
    );
  }
  if (props.kind === "empty") {
    return <p className="notes-status">No notes yet. Click "Create Note" to add one.</p>;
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