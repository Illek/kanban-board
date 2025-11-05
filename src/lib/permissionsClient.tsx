// src/lib/permissionsClient.tsx
"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { apiFetch } from "@/lib/apiClient";
import { PERMISSIONS } from "@/lib/permissions";

type PermissionKey = string;
type PermissionsRecord = Record<PermissionKey, true>;

type PermissionsCtx = {
  permissions: PermissionsRecord;
  loaded: boolean;
  has: (key: PermissionKey) => boolean;
  reload: () => Promise<void>;
  clear: () => void;
};

const STORAGE_KEY = "kanban.permissions.v1";
const STORAGE_TTL_MS = 1000 * 60 * 60 * 4; // 4 часа

const PermissionsContext = createContext<PermissionsCtx | null>(null);

export const PermissionsProvider: React.FC<{
  children: React.ReactNode;
  userId?: string | null;
}> = ({ children, userId }) => {
  const [permissions, setPermissions] = useState<PermissionsRecord>({});
  const [loaded, setLoaded] = useState(false);

  // 🔹 Основная функция загрузки и кэширования
  async function fetchAndStore(forcedUserId?: string | null) {
    const activeUserId = forcedUserId ?? userId;
    if (!activeUserId) {
      setPermissions({});
      setLoaded(true);
      return;
    }

    setLoaded(false);

    try {
      const url = `/api/permissions?userId=${encodeURIComponent(activeUserId)}`;
      const json = await apiFetch(url);

      let granted: string[] = [];

      if (Array.isArray(json?.permissions)) {
        granted = json.permissions;
      } else if (json?.success && Array.isArray(json?.data)) {
        granted = json.data;
      } else if (json?.success && typeof json?.data === "object") {
        granted = Object.entries(json.data)
          .filter(([_, v]) => v)
          .map(([k]) => {
            switch (k) {
              case "canCreateTasks":
              case "canCreate":
                return "task.create";
              case "canEdit":
              case "canEditOwnTasks":
              case "canEditFields":
                return "task.edit";
              case "canDelete":
              case "canDeleteTasks":
                return "task.delete";
              case "canManageColumns":
              case "canCreateColumns":
              case "canDeleteColumns":
              case "canRenameColumns":
                return "column.create";
              case "canCreateBoards":
              case "canDeleteBoards":
              case "canAccessAdmin":
                return "board.view";
              case "canManageUsers":
              case "canManageRoles":
                return "admin.manage";
              default:
                return k;
            }
          });
      } else if (Array.isArray(json)) {
        granted = json;
      } else {
        console.warn("PermissionsProvider: unexpected response", json);
      }

      const rec: Record<string, true> = {};
      granted.forEach(p => (rec[p] = true));

      setPermissions(rec);

      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            ts: Date.now(),
            permissions: granted,
            userId: activeUserId,
          })
        );
      } catch {}
    } catch (err) {
      console.error("PermissionsProvider fetch error:", err);
      setPermissions({});
    } finally {
      setLoaded(true);
    }
  }

  // 🔹 Следим за сменой userId — сбрасываем старые права и грузим новые
  useEffect(() => {
    if (!userId) {
      setPermissions({});
      setLoaded(true);
      return;
    }

    // При смене пользователя мгновенно очищаем старые права
    setPermissions({});
    setLoaded(false);

    // Проверяем кэш
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          parsed?.userId === userId &&
          parsed?.ts &&
          Array.isArray(parsed.permissions) &&
          Date.now() - parsed.ts < STORAGE_TTL_MS
        ) {
          const rec: PermissionsRecord = {};
          parsed.permissions.forEach((p: string) => (rec[p] = true));
          setPermissions(rec);
          setLoaded(true);

          // Параллельно обновим в фоне
          fetchAndStore(userId).catch(() => {});
          return;
        }
      }
    } catch {}

    // Если нет кэша — загружаем напрямую
    fetchAndStore(userId);
  }, [userId]);

  const value = useMemo(
    () => ({
      permissions,
      loaded,
      has: (k: PermissionKey) => Boolean(permissions[k]),
      reload: () => fetchAndStore(userId),
      clear: () => {
        setPermissions({});
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch {}
      },
    }),
    [permissions, loaded, userId]
  );

  return (
    <PermissionsContext.Provider value={value}>
      {children}
    </PermissionsContext.Provider>
  );
};

export function usePermissionsClient() {
  const ctx = useContext(PermissionsContext);
  if (!ctx)
    throw new Error(
      "usePermissionsClient must be used inside PermissionsProvider"
    );
  return ctx;
}
