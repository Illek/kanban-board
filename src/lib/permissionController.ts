// src/lib/permissionController.ts
import { prisma } from "@/lib/prisma";

/**
 * Результат — соответствует полю Permission в Prisma
 */
export type EffectivePermissions = {
  canView: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canManageUsers: boolean;
  canCreateTasks: boolean;
  canEditOwnTasks: boolean;
  canDeleteTasks: boolean;
  canManageColumns: boolean;
  // Дополненные granular flags
  canCreate: boolean;
  canManageRoles: boolean;
  canAccessAdmin: boolean;

  // Granular task-level
  canAssign: boolean;
  canSetDeadline: boolean;
  canEditProgress: boolean;
  canUploadResult: boolean;
  canDownloadResult: boolean;
  canTakeTask: boolean;
  canReassign: boolean;
  canEditFields: boolean; // общий "task.edit"
};

const EMPTY: EffectivePermissions = {
  canView: false,
  canEdit: false,
  canDelete: false,
  canManageUsers: false,
  canCreateTasks: false,
  canEditOwnTasks: false,
  canDeleteTasks: false,
  canManageColumns: false,
  canCreate: false,
  canManageRoles: false,
  canAccessAdmin: false,
  canAssign: false,
  canSetDeadline: false,
  canEditProgress: false,
  canUploadResult: false,
  canDownloadResult: false,
  canTakeTask: false,
  canReassign: false,
  canEditFields: false,
};

export async function isAdmin(userId: string) {
  const userWithRoles = await prisma.user.findUnique({
    where: { id: userId },
    include: { roles: { include: { role: true } } },
  });

  if (!userWithRoles) return false;

  // Проверяем есть ли роль ADMIN в динамических ролях
  return (
    userWithRoles.roles.some(r => r.role.name.toUpperCase() === "ADMIN") ||
    userWithRoles.role === "ADMIN" // fallback для старых данных
  );
}

/**
 * Собирает итоговые права для пользователя
 */
export async function getEffectivePermissions(
  userId?: string | null,
  boardId?: string | null
): Promise<EffectivePermissions> {
  if (!userId) return EMPTY;

  // Админ получает ВСЕ права
  if (await isAdmin(userId)) {
    return {
      canView: true,
      canEdit: true,
      canDelete: true,
      canManageUsers: true,
      canCreateTasks: true,
      canEditOwnTasks: true,
      canDeleteTasks: true,
      canCreate: true,
      canManageRoles: true,
      canAccessAdmin: true,
      canManageColumns: true,
    };
  }

  // 1) per-user per-board override
  if (boardId) {
    try {
      const p = await prisma.permission.findUnique({
        where: { userId_boardId: { userId, boardId } },
      });
      if (p) {
        return {
          canView: !!p.canView,
          canEdit: !!p.canEdit,
          canDelete: !!p.canDelete,
          canManageUsers: !!p.canManageUsers,
          canCreateTasks: !!p.canCreateTasks,
          canEditOwnTasks: !!p.canEditOwnTasks,
          canDeleteTasks: !!p.canDeleteTasks,
          canCreate: !!p.canCreateTasks,
          canManageRoles: !!p.canManageUsers,
          canAccessAdmin: !!p.canManageUsers,
          canManageColumns: !!p.canEdit,
        };
      }
    } catch (e) {
      console.error("Permission lookup error:", e);
    }
  }

  // 2) агрегация по ролям
  const assignments = await prisma.userRoleAssignment.findMany({
    where: { userId },
    include: {
      role: {
        include: {
          permissions: {
            include: {
              permission: true,
            },
          },
        },
      },
    },
  });

  const keys = new Set<string>();
  for (const a of assignments) {
    for (const rp of a.role.permissions || []) {
      if (rp.permission?.key) keys.add(rp.permission.key);
    }
  }

  const out: EffectivePermissions = { ...EMPTY };

  // Маппинг системных ключей в флаги
  if (keys.has("board.view")) out.canView = true;
  if (keys.has("board.edit")) out.canEdit = true;
  if (keys.has("column.manage") || keys.has("column.edit"))
    out.canManageColumns = true;

  // granular task permissions (from SystemPermission keys)
  if (keys.has("task.assign") || keys.has("task.assign.designer"))
    out.canAssign = true;
  if (keys.has("task.set.deadline")) out.canSetDeadline = true;
  if (keys.has("task.edit.progress")) out.canEditProgress = true;
  if (keys.has("task.upload.result")) out.canUploadResult = true;
  if (keys.has("task.download.result")) out.canDownloadResult = true;
  if (keys.has("task.take")) out.canTakeTask = true;
  if (keys.has("task.reassign")) out.canReassign = true;

  // convenience: if role has task.full -> set main edit flags
  if (keys.has("task.full")) {
    out.canEdit = true;
    out.canCreateTasks = true;
    out.canEditFields = true;
    out.canAssign = true;
    out.canSetDeadline = true;
    out.canEditProgress = true;
    out.canUploadResult = true;
    out.canDownloadResult = true;
  }

  if (keys.has("board.delete")) out.canDelete = true;

  if (keys.has("task.create")) out.canCreateTasks = true;
  if (keys.has("task.edit")) out.canEdit = true;
  if (keys.has("task.edit.own")) out.canEditOwnTasks = true;
  if (keys.has("task.delete")) out.canDeleteTasks = true;
  if (keys.has("task.delete.own")) out.canDeleteTasks = true;
  if (keys.has("task.assign")) out.canEdit = true;

  if (keys.has("user.manage") || keys.has("role.manage")) {
    out.canManageUsers = true;
    out.canManageRoles = true;
    out.canAccessAdmin = true;
  }

  if (out.canEdit) out.canEditOwnTasks = true;

  // Дополнительные вычисляемые права
  out.canCreate = out.canCreateTasks || out.canEdit || out.canManageUsers;
  out.canManageRoles = out.canManageRoles || out.canManageUsers;
  out.canAccessAdmin = out.canAccessAdmin || out.canManageUsers;

  return out;
}

/**
 * Быстрая проверка прав
 */
export async function hasPermission(
  userId: string | undefined | null,
  boardId: string | undefined | null,
  permissionKey: string
): Promise<boolean> {
  if (!userId) return false;

  // Админы всегда имеют права
  if (await isAdmin(userId)) return true;

  const eff = await getEffectivePermissions(userId, boardId);

  const map: Record<string, boolean> = {
    "board.view": eff.canView,
    "board.create": eff.canCreate,
    "board.edit": eff.canEdit,
    "board.delete": eff.canDelete,

    "column.create": eff.canManageColumns,
    "column.delete": eff.canManageColumns,
    "column.rename": eff.canManageColumns,

    "task.create": eff.canCreateTasks,
    "task.edit": eff.canEdit,
    "task.edit.own": eff.canEditOwnTasks,
    "task.delete": eff.canDeleteTasks,
    "task.delete.own": eff.canDeleteTasks,
    "task.assign": eff.canEdit,

    "user.manage": eff.canManageUsers,
    "role.manage": eff.canManageRoles,
    "admin.access": eff.canAccessAdmin,
  };

  // Если ключ явно есть в карте — возвращаем
  if (map.hasOwnProperty(permissionKey)) {
    return !!map[permissionKey];
  }

  // --- Fallback: если ключ не покрыт map, проверим напрямую системные пермишены через роли ---
  try {
    // найти роли пользователя и их role.permissions, искать permissionKey
    const assignments = await prisma.userRoleAssignment.findMany({
      where: { userId },
      include: {
        role: {
          include: {
            permissions: true, // role->role_permissions (permissionKey)
          },
        },
      },
    });

    for (const a of assignments) {
      const perms = a.role?.permissions || [];
      if (perms.some((rp: any) => rp.permission?.key === permissionKey)) {
        return true;
      }
    }
  } catch (e) {
    console.error("hasPermission fallback error:", e);
  }

  return false;
}
