// src/hooks/usePermissions.ts
"use client";

import { useEffect, useState } from "react";
import { Permission } from "@/types";

export function usePermissions(
  userId?: string | null,
  boardId?: string | null
) {
  const [permission, setPermission] = useState<Permission | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!userId || !boardId) {
      setPermission(null);
      return;
    }
    let mounted = true;
    setLoading(true);
    fetch(`/api/permissions?userId=${userId}&boardId=${boardId}`)
      .then(r => r.json())
      .then(j => {
        if (!mounted) return;
        if (j && j.success) setPermission(j.data);
        else setPermission(null);
      })
      .catch(() => {
        if (!mounted) return;
        setPermission(null);
      })
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [userId, boardId]);

  return {
    permission,
    loading,
    canView: !!permission?.canView,
    canEdit: !!permission?.canEdit,
    canDelete: !!permission?.canDelete,
    canCreateTasks: !!permission?.canCreateTasks,
    canEditOwnTasks: !!permission?.canEditOwnTasks,
    canDeleteTasks: !!permission?.canDeleteTasks,
    canManageUsers: !!permission?.canManageUsers,
  };
}
