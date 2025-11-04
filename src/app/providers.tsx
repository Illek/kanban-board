// src/app/providers.tsx
"use client";

import { ReactNode, useEffect, useState } from "react";
import { PermissionsProvider } from "@/lib/permissionsClient";

/**
 * Клиентский провайдер для системы прав доступа
 * Получает userId из localStorage (где хранится currentUser после авторизации)
 */
export function Providers({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);

    // Функция для извлечения userId из localStorage
    function getCurrentUserId(): string | null {
      try {
        const currentUserStr = localStorage.getItem("currentUser");
        if (!currentUserStr) {
          console.log("ℹ️ No currentUser in localStorage");
          return null;
        }

        console.log("📦 Found currentUser string:", currentUserStr);

        const currentUser = JSON.parse(currentUserStr);
        const id = currentUser?.id || null;

        if (id) {
          console.log("✅ Extracted userId from currentUser:", id);
        } else {
          console.log("⚠️ currentUser exists but no id field:", currentUser);
        }

        return id;
      } catch (error) {
        console.error("❌ Error parsing currentUser from localStorage:", error);
        return null;
      }
    }

    // Получаем userId при монтировании
    const id = getCurrentUserId();
    console.log("🔵 Setting userId state to:", id);
    setUserId(id);

    // Слушаем изменения localStorage (когда пользователь логинится/разлогинивается)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "currentUser") {
        const id = getCurrentUserId();
        setUserId(id);
        console.log("🔄 Storage changed, userId:", id);
      }
    };

    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  // ✅ КРИТИЧНО: Избегаем проблем с SSR/гидратацией
  // Рендерим провайдер даже если не mounted, но с userId = null
  // Это предотвратит ошибки при первой загрузке
  return (
    <PermissionsProvider userId={mounted ? userId : null}>
      {children}
    </PermissionsProvider>
  );
}
