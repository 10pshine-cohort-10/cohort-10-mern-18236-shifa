import type { ReactElement } from "react";
import NoteCard from "./NoteCard";
import type { Note } from "../services/noteService";

interface NotesListProps {
  notes: Note[];
  deletingIds: number[]
  onDelete: (note: Note) => void;
}

const NotesList = ({ notes, deletingIds, onDelete }: NotesListProps): ReactElement => (
  <ul className="notes-list">
    {notes.map(
      (note: Note): ReactElement => (
        <NoteCard
          key={note.id}
          note={note}
          isDeleting={deletingIds.includes(note.id)}
          onDelete={onDelete}
        />
      )
    )}
  </ul>
);

export default NotesList;