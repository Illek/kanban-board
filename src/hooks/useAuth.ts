// src/hooks/useAuth.ts
"use client";

import { useEffect, useState } from "react";
import { getCurrentUser, loginUser, logoutUser } from "@/lib/authHelpers";
import { usePermissionsClient } from "@/lib/permissionsClient";

interface User {
  id: string;
  email: string;
  name?: string;
  role?: string;
}

/**
 * Хук для работы с аутентификацией
 * Синхронизирует состояние пользователя с localStorage и системой прав
 */
export function useAuth() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const { reload: reloadPermissions, clear: clearPermissions } =
    usePermissionsClient();

  useEffect(() => {
    // Загружаем пользователя при монтировании
    const user = getCurrentUser();
    setCurrentUser(user);
    setLoading(false);

    // Слушаем изменения localStorage
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "currentUser") {
        const user = getCurrentUser();
        setCurrentUser(user);
      }
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  const login = async (user: User) => {
    loginUser(user);
    setCurrentUser(user);

    // Принудительно перезагружаем права для нового пользователя
    await reloadPermissions();
  };

  const logout = () => {
    logoutUser();
    setCurrentUser(null);
    clearPermissions();
  };

  return {
    currentUser,
    loading,
    login,
    logout,
    isAuthenticated: !!currentUser,
  };
}
