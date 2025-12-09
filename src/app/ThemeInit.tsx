"use client";

import { useEffect } from "react";

export default function ThemeInit() {
  useEffect(() => {
    const saved = localStorage.getItem("theme");

    if (saved === "dark") {
      document.documentElement.classList.add("dark");
    } else if (saved === "light") {
      document.documentElement.classList.remove("dark");
    } else {
      // если нет в localStorage — ставим светлую по умолчанию
      document.documentElement.classList.remove("dark");
    }
  }, []);

  return null;
}
