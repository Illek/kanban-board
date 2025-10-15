// src/hooks/usePermissions.ts
"use client";

import { useEffect, useState, useCallback } from "react";
import { EffectivePermissions } from "@/lib/permissionController";

export function usePermissions(
  userId?: string | null,
  boardId?: string | null
) {
  const [permissions, setPermissions] = useState<EffectivePermissions | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setPermissions(null);
      return;
    }

    let mounted = true;
    setLoading(true);
    setError(null);

    const url = `/api/permissions?userId=${userId}${
      boardId ? `&boardId=${boardId}` : ""
    }`;

    fetch(url)
      .then(async res => {
        const data = await res.json();
        if (!mounted) return;
        if (data.success) setPermissions(data.data);
        else {
          setPermissions(null);
          setError(data.error || "Не удалось получить права");
        }
      })
      .catch(() => {
        if (mounted) {
          setPermissions(null);
          setError("Ошибка при загрузке прав доступа");
        }
      })
      .finally(() => mounted && setLoading(false));

    return () => {
      mounted = false;
    };
  }, [userId, boardId]);

  const can = useCallback(
    (key: keyof EffectivePermissions) => !!permissions?.[key],
    [permissions]
  );
  const canAny = useCallback(
    (keys: (keyof EffectivePermissions)[]) =>
      !!permissions && keys.some(k => !!permissions[k]),
    [permissions]
  );
  const canAll = useCallback(
    (keys: (keyof EffectivePermissions)[]) =>
      !!permissions && keys.every(k => !!permissions[k]),
    [permissions]
  );

  return {
    loading,
    error,
    canAny,
    canAll,
    canView: !!permissions?.canView,
    canEdit: !!permissions?.canEdit,
    canDelete: !!permissions?.canDelete,
    canCreate: !!permissions?.canCreate,
    canCreateTasks: !!permissions?.canCreateTasks,
    canEditOwnTasks: !!permissions?.canEditOwnTasks,
    canDeleteTasks: !!permissions?.canDeleteTasks,
    canManageUsers: !!permissions?.canManageUsers,
    canManageRoles: !!permissions?.canManageRoles,
    canAccessAdmin: !!permissions?.canAccessAdmin,

    // новые
    canCreateBoards: !!permissions?.canCreateBoards,
    canDeleteBoards: !!permissions?.canDeleteBoards,
    canCreateColumns: !!permissions?.canCreateColumns,
    canDeleteColumns: !!permissions?.canDeleteColumns,
    canRenameColumns: !!permissions?.canRenameColumns,
    canEditTaskTitle: !!permissions?.canEditTaskTitle,
    canEditTaskDescription: !!permissions?.canEditTaskDescription,
    canEditTaskPriority: !!permissions?.canEditTaskPriority,
    canEditTaskAssignee: !!permissions?.canEditTaskAssignee,
    canEditTaskDueDate: !!permissions?.canEditTaskDueDate,
    canEditTaskHours: !!permissions?.canEditTaskHours,
    canEditTaskTags: !!permissions?.canEditTaskTags,
  };
}
