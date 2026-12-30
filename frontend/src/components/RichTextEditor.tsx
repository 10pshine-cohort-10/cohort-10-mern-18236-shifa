import { useEffect } from "react";
import type { ReactElement } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import type { Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import EditorToolbar from "./EditorToolbar";

interface RichTextEditorProps {
  initialContent: string;
  labelId: string;
  disabled: boolean;
  invalid: boolean;
  onChange: (html: string) => void;
}

/**
 * Tiptap editor. Tiptap loads HTML through its own schema, so only the formatting
 * the toolbar supports is kept (for example <script> tags are dropped).
 */
const RichTextEditor = ({
  initialContent,
  labelId,
  disabled,
  invalid,
  onChange,
}: RichTextEditorProps): ReactElement => {
  const editor: Editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2] },
        blockquote: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        link: false,
        strike: false,
        underline: false,
      }),
    ],
    content: initialContent,
    editorProps: {
      attributes: {
        class: "rich-text-content",
        role: "textbox",
        "aria-multiline": "true",
        "aria-labelledby": labelId,
      },
    },
    onUpdate: ({ editor: current }: { editor: Editor }): void => {
      onChange(current.isEmpty ? "" : current.getHTML());
    },
  });

  // Lock the editor while saving. "false" stops this from counting as a user change.
  useEffect((): void => {
    editor.setEditable(!disabled, false);
  }, [editor, disabled]);

  return (
    <div className={invalid ? "rich-text-editor is-invalid" : "rich-text-editor"}>
      <EditorToolbar editor={editor} disabled={disabled} />
      <EditorContent editor={editor} />
    </div>
  );
};

export default RichTextEditor;