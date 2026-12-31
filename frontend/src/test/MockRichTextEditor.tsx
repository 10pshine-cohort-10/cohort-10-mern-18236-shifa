import type { ChangeEvent, ReactElement } from "react";

interface MockRichTextEditorProps {
  initialContent: string;
  labelId: string;
  disabled: boolean;
  invalid: boolean;
  onChange: (html: string) => void;
}

/** Simple stand-in for the Tiptap editor, which does not work fully inside jsdom. */
const MockRichTextEditor = ({
  initialContent,
  labelId,
  disabled,
  onChange,
}: MockRichTextEditorProps): ReactElement => (
  <textarea
    aria-labelledby={labelId}
    defaultValue={initialContent}
    disabled={disabled}
    onChange={(event: ChangeEvent<HTMLTextAreaElement>): void => onChange(event.target.value)}
  />
);

export default MockRichTextEditor;
