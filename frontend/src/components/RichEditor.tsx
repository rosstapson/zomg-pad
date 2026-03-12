import { useEffect } from "react";
import Image from "@tiptap/extension-image";
import StarterKit from "@tiptap/starter-kit";
import { EditorContent, useEditor } from "@tiptap/react";

interface RichEditorProps {
  content: string;
  disabled?: boolean;
  onContentChange: (content: string) => void;
  onImagePaste: (file: File) => Promise<string>;
}

export function RichEditor({ content, disabled = false, onContentChange, onImagePaste }: RichEditorProps) {
  const editor = useEditor({
    extensions: [StarterKit, Image],
    content,
    editorProps: {
      attributes: {
        class: "editor-surface"
      },
      handlePaste(view, event) {
        const files = Array.from(event.clipboardData?.files ?? []).filter((file) =>
          file.type.startsWith("image/")
        );

        if (files.length === 0) {
          return false;
        }

        event.preventDefault();

        void (async () => {
          for (const file of files) {
            try {
              const url = await onImagePaste(file);
              const imageNodeType = view.state.schema.nodes.image;

              if (!imageNodeType) {
                continue;
              }

              const imageNode = imageNodeType.create({ src: url });
              const transaction = view.state.tr.replaceSelectionWith(imageNode).scrollIntoView();
              view.dispatch(transaction);
            } catch {
              // ignore failed upload and continue editing
            }
          }
        })();

        return true;
      }
    },
    onUpdate({ editor: currentEditor }) {
      onContentChange(currentEditor.getHTML());
    }
  });

  useEffect(() => {
    if (!editor) {
      return;
    }

    const currentHtml = editor.getHTML();

    if (currentHtml !== content) {
      editor.commands.setContent(content, false);
    }
  }, [content, editor]);

  useEffect(() => {
    if (!editor) {
      return;
    }

    editor.setEditable(!disabled);
  }, [disabled, editor]);

  if (!editor) {
    return <div className="editor-loading">Loading editor...</div>;
  }

  return <EditorContent editor={editor} />;
}