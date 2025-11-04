// src/lib/permissionsClient.tsx
"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { apiFetch } from "@/lib/apiClient"; // у тебя есть этот файл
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

export const PermissionsProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [permissions, setPermissions] = useState<PermissionsRecord>({});
  const [loaded, setLoaded] = useState(false);

  async function fetchAndStore() {
    setLoaded(false);
    try {
      // --- 1) Попробуем получить userId из localStorage (популярные ключи) ---
      let rawUser = null;
      const keysToTry = ["currentUser", "savedUser", "user", "authUser"];
      for (const k of keysToTry) {
        try {
          const v = localStorage.getItem(k);
          if (v) {
            rawUser = v;
            break;
          }
        } catch {}
      }

      // fallback: иногда auth сохраняет только id under 'userId'
      if (!rawUser) {
        try {
          const uid = localStorage.getItem("userId");
          if (uid) {
            rawUser = JSON.stringify({ id: uid });
          }
        } catch {}
      }

      const parsed = rawUser ? JSON.parse(rawUser) : null;
      const userId = parsed?.id || parsed?.userId || null;

      if (!userId) {
        console.warn(
          "PermissionsProvider: no userId found in localStorage, skipping permissions fetch"
        );
        // set empty permissions and mark as loaded to avoid indefinite loading
        setPermissions({});
        setLoaded(true);
        return;
      }

      // --- 2) Вызвать API с userId в query (route ожидает userId) ---
      const url = `/api/permissions?userId=${encodeURIComponent(userId)}`;
      const json = await apiFetch(url);

      let granted: string[] = [];

      if (Array.isArray(json?.permissions)) {
        granted = json.permissions;
      } else if (json?.success && Array.isArray(json?.data)) {
        granted = json.data;
      } else if (json?.success && json?.data && typeof json.data === "object") {
        granted = Object.entries(json.data)
          .filter(([_, v]) => v)
          .map(([k]) => {
            // ✅ Приводим ключи к системному формату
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
                return k; // оставляем как есть, если неизвестно
            }
          });
      } else if (Array.isArray(json)) {
        granted = json;
      } else {
        console.warn(
          "PermissionsProvider: unexpected /api/permissions response",
          json
        );
      }

      const rec: Record<string, true> = {};
      granted.forEach(p => (rec[p] = true));
      setPermissions(rec);

      // кэшируем в localStorage
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ ts: Date.now(), permissions: granted })
        );
      } catch {}
    } catch (err: any) {
      console.error("PermissionsProvider fetch error:", err);
      // на ошибке ставим loaded=true, чтобы UI не зависал
      setPermissions({});
    } finally {
      setLoaded(true);
    }
  }

  useEffect(() => {
    // try load from cache
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.ts && Array.isArray(parsed.permissions)) {
          if (Date.now() - parsed.ts < STORAGE_TTL_MS) {
            const rec: PermissionsRecord = {};
            parsed.permissions.forEach((p: string) => (rec[p] = true));
            setPermissions(rec);
            setLoaded(true);
            // background refresh
            fetchAndStore().catch(() => {});
            return;
          }
        }
      }
    } catch {}
    // no cache -> fetch
    fetchAndStore();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = useMemo(
    () => ({
      permissions,
      loaded,
      has: (k: PermissionKey) => Boolean(permissions[k]),
      reload: fetchAndStore,
      clear: () => {
        setPermissions({});
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch {}
      },
    }),
    [permissions, loaded]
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
