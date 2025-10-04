// src/components/RichTextEditor.tsx
"use client";

import { useEffect, useRef } from "react";

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function RichTextEditor({
  value,
  onChange,
  placeholder,
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const editorInstanceRef = useRef<any>(null);
  // Храним промис создания, чтобы при cleanup дождаться/отменить результат
  const creationPromiseRef = useRef<Promise<any> | null>(null);

  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      // защита: если уже создан — сразу выйти
      if (!editorRef.current || editorInstanceRef.current) return;

      try {
        // динамический импорт билда
        const { default: ClassicEditor } = await import(
          "@ckeditor/ckeditor5-build-classic"
        );

        // если размонтировали до импорта — не продолжаем
        if (cancelled) return;

        // запускаем создание и запоминаем промис
        const creation = ClassicEditor.create(editorRef.current, {
          placeholder: placeholder || "Введите текст...",
          toolbar: [
            "heading",
            "|",
            "bold",
            "italic",
            "underline",
            "|",
            "bulletedList",
            "numberedList",
            "|",
            "link",
            "blockQuote",
            "|",
            "undo",
            "redo",
          ],
          heading: {
            options: [
              {
                model: "paragraph",
                title: "Paragraph",
                class: "ck-heading_paragraph",
              },
              {
                model: "heading1",
                view: "h1",
                title: "Heading 1",
                class: "ck-heading_heading1",
              },
              {
                model: "heading2",
                view: "h2",
                title: "Heading 2",
                class: "ck-heading_heading2",
              },
            ],
          },
        });

        creationPromiseRef.current = creation;

        const editor = await creation;

        // если размонтировали после создания — корректно уничтожаем и выходим
        if (cancelled) {
          try {
            await editor.destroy();
          } catch (err) {
            // игнорируем ошибки destroy
          }
          return;
        }

        // Присваиваем экземпляр и настраиваем синхронизацию
        editorInstanceRef.current = editor;
        editor.setData(value || "");
        editor.model.document.on("change:data", () => {
          try {
            onChange(editor.getData());
          } catch (e) {
            // безопасная обработка ошибок колбэка
            console.error("Ошибка onChange в CKEditor:", e);
          }
        });
      } catch (error) {
        // если что-то пошло не так — логируем (не ломаем приложение)
        console.error("Ошибка инициализации CKEditor:", error);
      }
    };

    init();

    return () => {
      // отметим, что компонент размонтирован
      cancelled = true;

      // Если в процессе создавался редактор — после завершения промиса уничтожим его
      const creation = creationPromiseRef.current;
      if (creation) {
        creation
          .then(() => {
            if (editorInstanceRef.current) {
              editorInstanceRef.current.destroy().catch((err: any) => {
                console.error("Ошибка при уничтожении редактора:", err);
              });
              editorInstanceRef.current = null;
            }
            creationPromiseRef.current = null;
          })
          .catch(() => {
            // если создание упало — ничего не нужно делать
            creationPromiseRef.current = null;
          });
      } else {
        // если уже создан раньше и промиса нет — уничтожим сразу
        if (editorInstanceRef.current) {
          editorInstanceRef.current.destroy().catch((err: any) => {
            console.error("Ошибка при уничтожении редактора:", err);
          });
          editorInstanceRef.current = null;
        }
      }
    };
  }, [placeholder, onChange]); // onChange входит в deps, placeholder — тоже

  // Синхронизация внешнего value -> редактор
  useEffect(() => {
    if (
      editorInstanceRef.current &&
      typeof editorInstanceRef.current.getData === "function"
    ) {
      const current = editorInstanceRef.current.getData();
      if (current !== value) {
        editorInstanceRef.current.setData(value || "");
      }
    }
  }, [value]);

  return (
    <div className="rich-text-editor">
      <div ref={editorRef} />
      <style jsx>{`
        .rich-text-editor {
          border: 1px solid #d1d5db;
          border-radius: 0.375rem;
          overflow: hidden;
          background: white;
        }
        /* Немного пониженный z-index для тулбара — чтобы не перекрывал input заголовка в модалке */
        .rich-text-editor :global(.ck-toolbar) {
          border: none !important;
          border-bottom: 1px solid #e5e7eb !important;
          background: #f9fafb;
          position: relative;
          z-index: 5;
        }
        .rich-text-editor :global(.ck-content) {
          font-family: inherit;
          font-size: 14px;
          line-height: 1.5;
        }
      `}</style>
    </div>
  );
}
