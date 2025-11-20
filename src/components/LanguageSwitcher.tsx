// src/components/LanguageSwitcher.tsx
"use client";

import { useTranslation } from "react-i18next";
import { GlobeAltIcon } from "@heroicons/react/24/outline";

export const LanguageSwitcher = () => {
  const { i18n, t } = useTranslation();

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
    localStorage.setItem("i18nextLng", lng);
  };

  return (
    <div className="fixed bottom-6 right-6 z-[9999]">
      <div className="bg-white/90 backdrop-blur-sm border border-gray-200 shadow-lg rounded-full p-1 flex items-center gap-1 transition-all hover:shadow-xl">
        <div className="pl-2 pr-1 text-gray-500">
          <GlobeAltIcon className="w-5 h-5" />
        </div>
        <select
          value={i18n.language}
          onChange={e => changeLanguage(e.target.value)}
          className="bg-transparent border-none text-sm font-medium text-gray-700 focus:ring-0 cursor-pointer py-2 pl-1 pr-8 rounded-full hover:bg-gray-50 outline-none"
          style={{ WebkitAppearance: "none", MozAppearance: "none" }}
        >
          <option value="en">English</option>
          <option value="ru">Русский</option>
          <option value="uk">Українська</option>
        </select>
        {/* Кастомная стрелочка для селекта */}
        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="w-4 h-4"
          >
            <path
              fillRule="evenodd"
              d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
              clipRule="evenodd"
            />
          </svg>
        </div>
      </div>
    </div>
  );
};
