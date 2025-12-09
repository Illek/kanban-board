// src/app/providers.tsx
"use client";

import { ReactNode, useEffect, useState, Suspense } from "react";
import { PermissionsProvider } from "@/lib/permissionsClient";
import i18n from "@/lib/i18n";
import { I18nextProvider } from "react-i18next";
import { ThemeProvider } from "@/context/ThemeContext";

/**
 * Клиентский провайдер для системы прав доступа
 * Получает userId из localStorage (где хранится currentUser после авторизации)
 *
 * Поведение:
 * - при монтировании читает currentUser из localStorage и устанавливает userId
 * - слушает window.storage (для других вкладок) и кастомное событие "kanban:authChanged"
 *   (для same-tab уведомлений; authHelpers.dispatchEvent уже отправляет это событие)
 * - передаёт userId в PermissionsProvider (или null для SSR-safe initial render)
 */

const STORAGE_USER_KEY = "currentUser";

// Компонент-заглушка для Suspense
const Loading = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-50">
    <div className="text-center">
      <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500 mx-auto"></div>
      <p className="mt-4 text-gray-600">Loading...</p>
    </div>
  </div>
);

export function Providers({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  // Helper: читать userId из localStorage (без выбрасывания)
  const readUserIdFromStorage = () => {
    try {
      const raw = localStorage.getItem(STORAGE_USER_KEY);
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw);
      return parsed?.id ?? null;
    } catch (e) {
      // если parse падает — считаем, что пользователя нет
      return null;
    }
  };

  useEffect(() => {
    // отмечаем, что уже на клиенте — чтобы избежать SSR-гидратационных проблем
    setMounted(true);

    // initial read
    const initialId = readUserIdFromStorage();
    setUserId(initialId);

    // Обработчик storage (др. вкладки)
    const handleStorageChange = (e: StorageEvent) => {
      // реагируем только если изменился ключ currentUser или удалена вся БД (e.key === null)
      if (e.key === STORAGE_USER_KEY || e.key === null) {
        const id = readUserIdFromStorage();
        setUserId(id);
      }
      // Также если кеш прав очищён, не мешаем — PermissionsProvider сам перезагрузит
    };

    // Обработчик кастомного события (same-tab). authHelpers.loginUser/logoutUser генерируют это событие.
    // Событие может содержать detail.user, но безопаснее перечитать localStorage.
    const handleAuthChanged = (_e: Event) => {
      const id = readUserIdFromStorage();
      setUserId(id);
    };

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("kanban:authChanged", handleAuthChanged);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("kanban:authChanged", handleAuthChanged);
    };
  }, []);

  // Передаём userId в PermissionsProvider; при первом рендере отдаём null (mounted ? userId : null)
  // чтобы избежать расхождений SSR/CSR.
  return (
    <Suspense fallback={<Loading />}>
      <I18nextProvider i18n={i18n}>
        <ThemeProvider>
          <PermissionsProvider userId={mounted ? userId : null}>
            {children}
          </PermissionsProvider>
        </ThemeProvider>
      </I18nextProvider>
    </Suspense>
  );
}
