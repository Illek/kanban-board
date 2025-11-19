// src/components/RichTextEditor.tsx
"use client";

import React, { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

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
  const onChangeRef = useRef(onChange);

  const { i18n, t } = useTranslation("richTextEditor");

  // Обновляем реф onChange, чтобы не перезапускать эффект при смене функции
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    // Проверки для SSR и предотвращения двойной инициализации
    if (typeof window === "undefined") return;
    if (!editorRef.current) return;
    if (editorInstanceRef.current) return;

    let mounted = true;

    const init = async () => {
      try {
        // 1. Динамически импортируем ядро редактора и ВСЕ нужные языковые пакеты
        // Используем Promise.all для параллельной загрузки
        const [module] = await Promise.all([
          import("@ckeditor/ckeditor5-build-classic"),
          // Загружаем языковые файлы. Если их не загрузить, редактор упадет при попытке сменить язык.
          import("@ckeditor/ckeditor5-build-classic/build/translations/ru.js"),
          import("@ckeditor/ckeditor5-build-classic/build/translations/uk.js"),
        ]);

        const ClassicEditor =
          (module as any).default || (module as any).ClassicEditor || module;

        // 2. Безопасное определение языка
        // i18n.language может быть 'ru-RU', 'uk-UA', 'en-US'.
        // CKEditor принимает строго 'ru' или 'uk'.
        const currentLang = i18n.language?.split("-")[0]; // Берем первую часть (ru-RU -> ru)

        // Список языков, которые мы явно импортировали выше
        const supportedEditorLanguages = ["ru", "uk"];

        // Если язык поддерживается — используем его, иначе 'en' (английский встроен в ядро)
        const editorLanguage = supportedEditorLanguages.includes(currentLang)
          ? currentLang
          : "en";

        // 3. Создание редактора
        const creation = ClassicEditor.create(editorRef.current, {
          placeholder:
            placeholder || t("default_placeholder", "Введите текст..."),

          // Передаем вычисленный безопасный код языка
          language: editorLanguage,

          toolbar: {
            items: [
              "heading",
              "|",
              "bold",
              "italic",
              "underline",
              "strikethrough",
              "code",
              "subscript",
              "superscript",
              "|",
              "link",
              "uploadImage",
              "mediaEmbed",
              "insertTable",
              "blockQuote",
              "codeBlock",
              "htmlEmbed",
              "|",
              "bulletedList",
              "numberedList",
              "todoList",
              "|",
              "outdent",
              "indent",
              "|",
              "alignment",
              "|",
              "fontSize",
              "fontFamily",
              "fontColor",
              "fontBackgroundColor",
              "|",
              "horizontalLine",
              "pageBreak",
              "|",
              "specialCharacters",
              "|",
              "findAndReplace",
              "selectAll",
              "|",
              "removeFormat",
              "|",
              "undo",
              "redo",
              "|",
              "sourceEditing",
            ],
            shouldNotGroupWhenFull: false,
          },
          heading: {
            options: [
              {
                model: "paragraph",
                title: t("heading_paragraph", "Paragraph"),
                class: "ck-heading_paragraph",
              },
              {
                model: "heading1",
                view: "h1",
                title: t("heading_1", "Heading 1"),
                class: "ck-heading_heading1",
              },
              {
                model: "heading2",
                view: "h2",
                title: t("heading_2", "Heading 2"),
                class: "ck-heading_heading2",
              },
              {
                model: "heading3",
                view: "h3",
                title: t("heading_3", "Heading 3"),
                class: "ck-heading_heading3",
              },
              {
                model: "heading4",
                view: "h4",
                title: t("heading_4", "Heading 4"),
                class: "ck-heading_heading4",
              },
            ],
          },
          image: {
            toolbar: [
              "imageTextAlternative",
              "toggleImageCaption",
              "imageStyle:inline",
              "imageStyle:block",
              "imageStyle:wrapText",
              "imageStyle:breakText",
              "|",
              "resizeImage:25",
              "resizeImage:50",
              "resizeImage:75",
              "resizeImage:original",
              "|",
              "linkImage",
            ],
            resizeUnit: "%",
            resizeOptions: [
              {
                name: "resizeImage:original",
                value: null,
                icon: "original",
              },
              {
                name: "resizeImage:25",
                value: "25",
                icon: "small",
              },
              {
                name: "resizeImage:50",
                value: "50",
                icon: "medium",
              },
              {
                name: "resizeImage:75",
                value: "75",
                icon: "large",
              },
            ],
          },
          table: {
            contentToolbar: [
              "tableColumn",
              "tableRow",
              "mergeTableCells",
              "|",
              "tableProperties",
              "tableCellProperties",
              "|",
              "toggleTableCaption",
            ],
            defaultHeadings: {
              rows: 1,
              columns: 1,
            },
          },
          list: {
            properties: {
              styles: true,
              startIndex: true,
              reversed: true,
            },
          },
          link: {
            addTargetToExternalLinks: true,
            defaultProtocol: "https://",
            decorators: {
              toggleDownloadable: {
                mode: "manual",
                label: "Downloadable",
                attributes: {
                  download: "download",
                },
              },
            },
          },
          mediaEmbed: {
            previewsInData: true,
            providers: [
              {
                name: "youtube",
                url: /^https?:\/\/(www\.)?youtube\.com\/watch\?v=([^&]+)/,
                html: (match: any) => {
                  const videoId = match[2];
                  return `
                    <div style="position: relative; padding-bottom: 56.25%; height: 0;">
                      <iframe src="https://www.youtube.com/embed/${videoId}" 
                              style="position: absolute; top: 0; left: 0; width: 100%; height: 100%;" 
                              frameborder="0" 
                              allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" 
                              allowfullscreen>
                      </iframe>
                    </div>
                  `;
                },
              },
            ],
          },
          codeBlock: {
            languages: [
              { language: "plaintext", label: "Plain text" },
              { language: "javascript", label: "JavaScript" },
              { language: "typescript", label: "TypeScript" },
              { language: "html", label: "HTML" },
              { language: "css", label: "CSS" },
              { language: "json", label: "JSON" },
              { language: "xml", label: "XML" },
              { language: "sql", label: "SQL" },
              { language: "bash", label: "Bash" },
              { language: "python", label: "Python" },
            ],
          },
          fontFamily: {
            options: [
              "default",
              "Arial, Helvetica, sans-serif",
              "Courier New, Courier, monospace",
              "Georgia, serif",
              "Lucida Sans Unicode, Lucida Grande, sans-serif",
              "Tahoma, Geneva, sans-serif",
              "Times New Roman, Times, serif",
              "Trebuchet MS, Helvetica, sans-serif",
              "Verdana, Geneva, sans-serif",
            ],
          },
          fontSize: {
            options: [
              9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25,
              26, 27, 28, 29, 30, 32, 34, 36, 38, 40, 42, 44, 46, 48, 50, 52,
              54, 56, 58, 60, 62, 64, 66, 68, 70, 72,
            ],
          },
          htmlEmbed: {
            showPreviews: true,
          },
        });

        creationPromiseRef.current = creation;
        const editor = await creation;

        if (!mounted) {
          editor.destroy().catch(() => {});
          return;
        }

        editorInstanceRef.current = editor;
        editor.setData(value || "");

        editor.model.document.on("change:data", () => {
          try {
            const data = editor.getData();
            onChangeRef.current?.(data);
          } catch (err) {
            console.error("Ошибка получения данных из CKEditor:", err);
          }
        });

        console.log("CKEditor инициализирован:", editorLanguage);
      } catch (err: any) {
        console.error("Ошибка инициализации CKEditor:", err);
        // Если произошла ошибка, пробуем базовую конфигурацию
        if (mounted) initBasicEditor();
      }
    };

    const initBasicEditor = async () => {
      try {
        const module = await import("@ckeditor/ckeditor5-build-classic");
        const ClassicEditor =
          (module as any).default || (module as any).ClassicEditor || module;

        // Повторяем логику языка для базового редактора
        const currentLang = i18n.language?.split("-")[0];
        const editorLanguage = ["ru", "uk"].includes(currentLang)
          ? currentLang
          : "en";

        const creation = ClassicEditor.create(editorRef.current, {
          placeholder:
            placeholder || t("default_placeholder", "Введите текст..."),
          language: editorLanguage,
          toolbar: [
            "heading",
            "|",
            "bold",
            "italic",
            "link",
            "bulletedList",
            "numberedList",
            "|",
            "undo",
            "redo",
          ],
        });

        const editor = await creation;
        if (!mounted) {
          editor.destroy().catch(() => {});
          return;
        }

        editorInstanceRef.current = editor;
        editor.setData(value || "");

        editor.model.document.on("change:data", () => {
          const data = editor.getData();
          onChangeRef.current?.(data);
        });
      } catch (err) {
        console.error("Базовая конфигурация также не сработала:", err);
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
    // Зависимость от i18n.language перезагрузит редактор при смене языка
  }, [placeholder, i18n.language]);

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
          border: 1.5px solid #e5e7eb;
          border-radius: 8px;
          outline: none;
          width: 100%;
          font-family: inherit;
          overflow: hidden;
          background: white;
          transition: all 0.18s ease-in-out;
        }

        .rich-text-editor:focus-within {
          border-color: rgba(59, 130, 246, 0.3);
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.2);
        }

        .rich-text-editor :global(.ck.ck-button) {
          transition: all 0.18s ease-in-out;
          border-radius: 4px;
          border: 1px solid transparent;
        }

        .rich-text-editor
          :global(.ck.ck-button:hover:not(.ck-button_disabled)) {
          background: #f0f0f0 !important;
        }

        .rich-text-editor
          :global(.ck.ck-button:active:not(.ck-button_disabled)),
        .rich-text-editor :global(.ck.ck-button:focus:not(.ck-button_disabled)),
        .rich-text-editor
          :global(.ck.ck-button.ck-on:not(.ck-button_disabled)) {
          border-color: #3b83f63d !important;
          background: rgba(59, 130, 246, 0.1) !important;
          color: #3b82f6 !important;
          box-shadow: none !important;
          outline: none !important;
        }

        .rich-text-editor :global(.ck-toolbar) {
          border: none !important;
          border-bottom: 1px solid #e5e7eb !important;
          background: #fbfaf9;
          position: relative;
          z-index: 0 !important;
        }

        .rich-text-editor :global(.ck-content) {
          font-family: inherit;
          font-size: 14px;
          line-height: 1.5;
          min-height: 140px;
          padding: 12px 16px;
          border: none !important;
          outline: none !important;
          box-shadow: none !important;
        }
      `}</style>
    </div>
  );
}
