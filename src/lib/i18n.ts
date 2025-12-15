// src/lib/i18n.ts
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import HttpBackend from "i18next-http-backend";

// Языки
export const fallbackLng = "en"; // Дефолтный язык
export const languages = [fallbackLng, "ru", "uk"]; // Английский, Русский, Украинский
export const defaultNS = "common"; // Пространство имен по умолчанию

i18n
  // Использует HTTP-бэкенд для загрузки переводов
  .use(HttpBackend)
  // Привязывает i18next к React
  .use(initReactI18next)
  // Инициализация
  .init({
    // Бэкенд будет искать файлы по пути '/locales/{{lng}}/{{ns}}.json'
    backend: {
      loadPath: "/locales/{{lng}}/{{ns}}.json",
    },

    // Язык по умолчанию
    lng: fallbackLng,

    // Список поддерживаемых языков
    supportedLngs: languages,

    // Язык, на который переключаться, если нужный перевод не найден
    fallbackLng: fallbackLng,

    // Пространство имен по умолчанию (файл JSON)
    defaultNS: defaultNS,

    // Пространства имен для загрузки при инициализации (можно пусто)
    ns: [
      defaultNS,
      "page",
      "adminRolePanel",
      "adminUsersPanel",
      "authForm",
      "boardSelector",
      "kanbanColumn",
      "materialLibrary",
      "materialCreateModal",
      "materialCard",
      "richTextEditor",
      "taskCard",
      "taskCreateModal",
      "taskMaterials",
      "taskFileList",
      "taskEditModal",
      "chat",
    ],

    // Настройки React
    react: {
      useSuspense: true, // Включаем Suspense для асинхронной загрузки
    },

    // Отладочный режим
    debug: false,

    // Кэширование
    interpolation: {
      escapeValue: false, // React уже сам защищает от XSS
    },
  });

export default i18n;
