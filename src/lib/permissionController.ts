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
  // ДОБАВЛЕНО недостающие поля для полного доступа
  canCreate: boolean;
  canManageRoles: boolean;
  canAccessAdmin: boolean;
};

const EMPTY: EffectivePermissions = {
  canView: false,
  canEdit: false,
  canDelete: false,
  canManageUsers: false,
  canCreateTasks: false,
  canEditOwnTasks: false,
  canDeleteTasks: false,
  canCreate: false,
  canManageRoles: false,
  canAccessAdmin: false,
};

export async function isAdmin(userId?: string | null): Promise<boolean> {
  if (!userId) return false;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });
  return !!(user && (user.role === "ADMIN" || user.role === "OWNER"));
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
          canCreate: !!p.canCreateTasks || !!p.canEdit, // Дополнительное поле
          canManageRoles: !!p.canManageUsers,
          canAccessAdmin: !!p.canManageUsers,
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

    "column.create": eff.canEdit,
    "column.delete": eff.canDelete,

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

  return !!map[permissionKey];
}
