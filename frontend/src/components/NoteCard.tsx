import type { ReactElement } from "react";
import { Link } from "react-router-dom";
import { Icon } from "./Icon";
import type { Note } from "../services/noteService";
import { formatUpdatedAt, toPlainTextPreview } from "../utils/notePreview";

interface NoteCardProps {
  note: Note;
  isDeleting: boolean;
  onDelete: (note: Note) => void;
}

/** One note: title, plain-text preview, last updated date and a delete button. */
const NoteCard = ({ note, isDeleting, onDelete }: NoteCardProps): ReactElement => {
  const preview: string = toPlainTextPreview(note.content);
  return (
    <li className="note-card">
      <Link className="note-card-link" to={`/notes/${note.id}`}>
        <h3>{note.title}</h3>
        <p className="note-preview">{preview === "" ? "No content" : preview}</p>
      </Link>
      <div className="note-card-footer">
        <span className="note-date">
          <Icon name="calendar" size={14} />
          Updated {formatUpdatedAt(note.updatedAt)}
        </span>
        <button
          type="button"
          className="icon-button icon-button-danger"
          onClick={(): void => onDelete(note)}
          disabled={isDeleting}
          aria-label={`Delete note ${note.title}`}
          title="Delete note"
        >
          <Icon name="trash" />
          {isDeleting && <span className="icon-button-text">Deleting...</span>}
        </button>
      </div>
    </li>
  );
};

export default NoteCard;
