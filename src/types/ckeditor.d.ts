// src/types/ckeditor.d.ts (или similar)

/**
 * Декларация для импорта языковых пакетов CKEditor 5
 * Предотвращает ошибку TS7016 (Implicitly has an 'any' type)
 * для side-effect импорта translations.
 */
declare module "@ckeditor/ckeditor5-build-classic/build/translations/ru.js";
declare module "@ckeditor/ckeditor5-build-classic/build/translations/uk.js";
// declare module "@ckeditor/ckeditor5-build-classic/build/translations/eng.js";
