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
      const json = await apiFetch("/api/permissions");
      // ожидаем { permissions: string[] }
      const granted: string[] = Array.isArray(json?.permissions)
        ? json.permissions
        : [];
      const rec: PermissionsRecord = {};
      granted.forEach(p => (rec[p] = true));
      setPermissions(rec);
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ ts: Date.now(), permissions: granted })
        );
      } catch {}
    } catch (err) {
      console.error("PermissionsProvider fetch error:", err);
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
