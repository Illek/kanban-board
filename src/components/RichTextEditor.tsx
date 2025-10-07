// src/components/RichTextEditor.tsx
"use client";

import React, { useEffect, useRef } from "react";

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
  const creationPromiseRef = useRef<Promise<any> | null>(null);

  // держим актуальную ссылку на onChange, чтобы не пересоздавать эффект
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    // guard — выполняем только на клиенте
    if (typeof window === "undefined") return;
    if (!editorRef.current) return;
    if (editorInstanceRef.current) return; // уже создан

    let mounted = true;

    const init = async () => {
      try {
        // ВАЖНО: импортируем ТОЛЬКО сборку (build). НЕ импортируйте одновременно 'ckeditor5' или
        // отдельные плагины из других мест — это вызывает ckeditor-duplicated-modules.
        const module = await import("@ckeditor/ckeditor5-build-classic");
        const ClassicEditor =
          (module as any).default || (module as any).ClassicEditor || module;

        // создаём редактор на div
        const creation = ClassicEditor.create(editorRef.current, {
          placeholder: placeholder || "Введите текст...",
          // toolbar: допустим минимально-универсальный набор — оставьте/подправьте под вашу сборку
          toolbar: {
            items: [
              "heading",
              "|",
              "bold",
              "italic",
              "underline",
              "link",
              "bulletedList",
              "numberedList",
              "outdent",
              "indent",
              "|",
              "insertTable",
              "blockQuote",
              "undo",
              "redo",
            ],
          },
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
          image: {
            toolbar: [
              "imageTextAlternative",
              "imageStyle:full",
              "imageStyle:side",
            ],
            resizeUnit: "%",
          },
          table: {
            contentToolbar: ["tableColumn", "tableRow", "mergeTableCells"],
          },
        });

        creationPromiseRef.current = creation;
        const editor = await creation;

        // если компонент размонтирован в процессе создания — уничтожим editor и выйдем
        if (!mounted) {
          editor.destroy().catch(() => {});
          return;
        }

        editorInstanceRef.current = editor;

        // set initial data
        editor.setData(value || "");

        // слушаем изменения и передаём наружу
        editor.model.document.on("change:data", () => {
          try {
            const data = editor.getData();
            onChangeRef.current?.(data);
          } catch (err) {
            console.error("Ошибка получения данных из CKEditor:", err);
          }
        });
      } catch (err: any) {
        console.error("Ошибка инициализации CKEditor:", err);

        // если это дубликаты — подсказываем пользователю явную рекомендацию
        if (err?.message?.includes?.("ckeditor-duplicated-modules")) {
          console.error(
            "Найдены дубликаты CKEditor в node_modules. Решение: убедитесь, что вы используете ТОЛЬКО один источник CKEditor (например, @ckeditor/ckeditor5-build-classic) и удалите пакет 'ckeditor5' или другие конфликтующие пакеты. Затем выполните npm ci / npm install заново."
          );
        }
      }
    };

    init();

    return () => {
      mounted = false;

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
            creationPromiseRef.current = null;
          });
      } else {
        if (editorInstanceRef.current) {
          editorInstanceRef.current.destroy().catch((err: any) => {
            console.error("Ошибка при уничтожении редактора:", err);
          });
          editorInstanceRef.current = null;
        }
      }
    };
    // intentionally not including `onChange` or `value` here — синхронизируем value в отдельном эффекте
  }, [placeholder]);

  // синхронизация внешнего value -> редактор
  useEffect(() => {
    const editor = editorInstanceRef.current;
    if (editor && typeof editor.getData === "function") {
      const current = editor.getData();
      if (current !== value) {
        try {
          editor.setData(value || "");
        } catch (err) {
          console.error("Ошибка при установке данных в CKEditor:", err);
        }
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
          min-height: 140px;
          padding: 12px;
        }
      `}</style>
    </div>
  );
}
