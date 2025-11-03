// src/components/PermissionGate.tsx
"use client";

import React from "react";
import { usePermissionsClient } from "@/lib/permissionsClient";

interface PermissionGateProps {
  children: React.ReactNode;
  permission: string | string[];
  requireAll?: boolean;
  fallback?: React.ReactNode;
}

/**
 * Компонент-обертка для условного рендеринга на основе прав доступа
 *
 * @param permission - ключ права или массив ключей
 * @param requireAll - если true, требуются ВСЕ указанные права (AND), иначе хотя бы одно (OR)
 * @param fallback - что показывать, если прав нет
 *
 * @example
 * <PermissionGate permission="task.create">
 *   <button>Создать задачу</button>
 * </PermissionGate>
 *
 * <PermissionGate permission={["task.edit", "task.delete"]} requireAll={false}>
 *   <button>Редактировать или удалить</button>
 * </PermissionGate>
 */
export function PermissionGate({
  children,
  permission,
  requireAll = false,
  fallback = null,
}: PermissionGateProps) {
  const { has, loaded } = usePermissionsClient();

  // ✅ Пока права не загружены - не показываем контент, только fallback
  // Это предотвращает мигание UI элементов
  if (!loaded) {
    return <>{fallback}</>;
  }

  const permissions = Array.isArray(permission) ? permission : [permission];

  const hasPermission = requireAll
    ? permissions.every(p => has(p))
    : permissions.some(p => has(p));

  return hasPermission ? <>{children}</> : <>{fallback}</>;
}
