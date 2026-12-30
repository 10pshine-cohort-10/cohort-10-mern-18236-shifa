import type { ReactElement } from "react";
import { useEditorState } from "@tiptap/react";
import type { Editor } from "@tiptap/react";
import { Icon } from "./Icon";
import type { IconName } from "./Icon";

interface EditorToolbarProps {
  editor: Editor;
  disabled: boolean;
}

interface ToolbarState {
  isBold: boolean;
  isItalic: boolean;
  isHeading: boolean;
  isBulletList: boolean;
  isOrderedList: boolean;
  canUndo: boolean;
  canRedo: boolean;
}

interface ToolbarButtonProps {
  label: string;
  icon: IconName;
  isActive?: boolean;
  disabled: boolean;
  onClick: () => void;
}

const ToolbarButton = ({
  label,
  icon,
  isActive,
  disabled,
  onClick,
}: ToolbarButtonProps): ReactElement => (
  <button
    type="button"
    className={isActive === true ? "toolbar-button is-active" : "toolbar-button"}
    aria-label={label}
    title={label}
    aria-pressed={isActive}
    disabled={disabled}
    onClick={onClick}
  >
    <Icon name={icon} />
  </button>
);

/** Formatting buttons for the rich text editor. */
const EditorToolbar = ({ editor, disabled }: EditorToolbarProps): ReactElement => {
  const state: ToolbarState = useEditorState({
    editor,
    selector: ({ editor: current }: { editor: Editor }): ToolbarState => ({
      isBold: current.isActive("bold"),
      isItalic: current.isActive("italic"),
      isHeading: current.isActive("heading", { level: 2 }),
      isBulletList: current.isActive("bulletList"),
      isOrderedList: current.isActive("orderedList"),
      canUndo: current.can().undo(),
      canRedo: current.can().redo(),
    }),
  });

  return (
    <div className="editor-toolbar" role="toolbar" aria-label="Text formatting">
      <ToolbarButton
        label="Bold"
        icon="bold"
        isActive={state.isBold}
        disabled={disabled}
        onClick={(): void => {
          editor.chain().focus().toggleBold().run();
        }}
      />
      <ToolbarButton
        label="Italic"
        icon="italic"
        isActive={state.isItalic}
        disabled={disabled}
        onClick={(): void => {
          editor.chain().focus().toggleItalic().run();
        }}
      />
      <span className="toolbar-divider" aria-hidden="true" />
      <ToolbarButton
        label="Heading"
        icon="heading"
        isActive={state.isHeading}
        disabled={disabled}
        onClick={(): void => {
          editor.chain().focus().toggleHeading({ level: 2 }).run();
        }}
      />
      <ToolbarButton
        label="Bullet list"
        icon="bulletList"
        isActive={state.isBulletList}
        disabled={disabled}
        onClick={(): void => {
          editor.chain().focus().toggleBulletList().run();
        }}
      />
      <ToolbarButton
        label="Numbered list"
        icon="orderedList"
        isActive={state.isOrderedList}
        disabled={disabled}
        onClick={(): void => {
          editor.chain().focus().toggleOrderedList().run();
        }}
      />
      <span className="toolbar-divider" aria-hidden="true" />
      <ToolbarButton
        label="Undo"
        icon="undo"
        disabled={disabled || !state.canUndo}
        onClick={(): void => {
          editor.chain().focus().undo().run();
        }}
      />
      <ToolbarButton
        label="Redo"
        icon="redo"
        disabled={disabled || !state.canRedo}
        onClick={(): void => {
          editor.chain().focus().redo().run();
        }}
      />
    </div>
  );
};

export default EditorToolbar;
