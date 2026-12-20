import type { ReactElement } from "react";
import { Link } from "react-router-dom";
import type { Note } from "../services/noteService";
import { formatUpdatedAt, toPlainTextPreview } from "../utils/notePreview";

interface NoteCardProps {
  note: Note;
  isDeleting: boolean;
  onDelete: (note: Note) => void;
}

const NoteCard = ({ note, isDeleting, onDelete }: NoteCardProps): ReactElement => {
  const preview: string = toPlainTextPreview(note.content);
  return (
    <li className="note-card">
      <Link className="note-card-link" to={`/notes/${note.id}`}>
        <h3>{note.title}</h3>
        <p className="note-preview">{preview === "" ? "No content" : preview}</p>
        <p className="note-date">Updated {formatUpdatedAt(note.updatedAt)}</p>
      </Link>
      <button
        type="button"
        className="button button-danger"
        onClick={(): void => onDelete(note)}
        disabled={isDeleting}
        aria-label={`Delete note ${note.title}`}
      >
        {isDeleting ? "Deleting..." : "Delete"}
      </button>
    </li>
  );
};

export default NoteCard;