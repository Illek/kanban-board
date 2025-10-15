// src/lib/permissionController.ts
import { prisma } from "@/lib/prisma";

/**
 * Полный набор возможных прав
 */
export type EffectivePermissions = {
  // Базовые
  canView: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canManageUsers: boolean;
  canCreateTasks: boolean;
  canEditOwnTasks: boolean;
  canDeleteTasks: boolean;
  canManageColumns: boolean;

  // --- Board-level
  canCreateBoards: boolean;
  canDeleteBoards: boolean;

  // --- Column-level
  canCreateColumns: boolean;
  canDeleteColumns: boolean;
  canRenameColumns: boolean;

  // --- Task-level (детализированные поля)
  canEditTaskTitle: boolean;
  canEditTaskDescription: boolean;
  canEditTaskPriority: boolean;
  canEditTaskAssignee: boolean;
  canEditTaskDueDate: boolean;
  canEditTaskHours: boolean;
  canEditTaskTags: boolean;

  // --- Прочие granular флаги
  canAssign: boolean;
  canSetDeadline: boolean;
  canEditProgress: boolean;
  canUploadResult: boolean;
  canDownloadResult: boolean;
  canTakeTask: boolean;
  canReassign: boolean;
  canEditFields: boolean;

  // --- Админские / системные
  canCreate: boolean;
  canManageRoles: boolean;
  canAccessAdmin: boolean;
};

/**
 * Пустой шаблон прав (все false)
 */
const EMPTY: EffectivePermissions = {
  canView: false,
  canEdit: false,
  canDelete: false,
  canManageUsers: false,
  canCreateTasks: false,
  canEditOwnTasks: false,
  canDeleteTasks: false,
  canManageColumns: false,

  canCreateBoards: false,
  canDeleteBoards: false,

  canCreateColumns: false,
  canDeleteColumns: false,
  canRenameColumns: false,

  canEditTaskTitle: false,
  canEditTaskDescription: false,
  canEditTaskPriority: false,
  canEditTaskAssignee: false,
  canEditTaskDueDate: false,
  canEditTaskHours: false,
  canEditTaskTags: false,

  canAssign: false,
  canSetDeadline: false,
  canEditProgress: false,
  canUploadResult: false,
  canDownloadResult: false,
  canTakeTask: false,
  canReassign: false,
  canEditFields: false,

  canCreate: false,
  canManageRoles: false,
  canAccessAdmin: false,
};

/**
 * Проверка на администратора (через роли)
 */
export async function isAdmin(userId: string) {
  const userWithRoles = await prisma.user.findUnique({
    where: { id: userId },
    include: { roles: { include: { role: true } } },
  });

  if (!userWithRoles) return false;

  return (
    userWithRoles.roles.some(r => r.role.name.toUpperCase() === "ADMIN") ||
    userWithRoles.role === "ADMIN"
  );
}

/**
 * Основная функция вычисления эффективных прав
 */
export async function getEffectivePermissions(
  userId?: string | null,
  boardId?: string | null
): Promise<EffectivePermissions> {
  if (!userId) return EMPTY;

  // --- 1) Админ получает ВСЁ
  if (await isAdmin(userId)) {
    const allTrue: EffectivePermissions = Object.fromEntries(
      Object.keys(EMPTY).map(k => [k, true])
    ) as EffectivePermissions;
    return allTrue;
  }

  // --- 2) Персональный override (пермишены на конкретную доску)
  if (boardId) {
    try {
      const p = await prisma.permission.findUnique({
        where: { userId_boardId: { userId, boardId } },
      });

      if (p) {
        return {
          ...EMPTY,
          canView: !!p.canView,
          canEdit: !!p.canEdit,
          canDelete: !!p.canDelete,
          canManageUsers: !!p.canManageUsers,
          canCreateTasks: !!p.canCreateTasks,
          canEditOwnTasks: !!p.canEditOwnTasks,
          canDeleteTasks: !!p.canDeleteTasks,
          canManageColumns: !!p.canEdit,
          canCreate: !!p.canCreateTasks,
          canAccessAdmin: !!p.canManageUsers,
          canManageRoles: !!p.canManageUsers,
        };
      }
    } catch (e) {
      console.error("Permission lookup error:", e);
    }
  }

  // --- 3) Собираем все роли пользователя
  const assignments = await prisma.userRoleAssignment.findMany({
    where: { userId },
    include: {
      role: {
        include: {
          permissions: {
            include: { permission: true },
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

  // --- Board level
  if (keys.has("board.view")) out.canView = true;
  if (keys.has("board.create")) out.canCreateBoards = true;
  if (keys.has("board.edit")) out.canEdit = true;
  if (keys.has("board.delete")) out.canDeleteBoards = true;

  // --- Column level
  if (keys.has("column.create")) out.canCreateColumns = true;
  if (keys.has("column.delete")) out.canDeleteColumns = true;
  if (keys.has("column.rename")) out.canRenameColumns = true;
  if (keys.has("column.manage") || keys.has("column.edit"))
    out.canManageColumns = true;

  // --- Task level granular
  if (keys.has("task.create")) out.canCreateTasks = true;
  if (keys.has("task.edit")) out.canEdit = true;
  if (keys.has("task.edit.own")) out.canEditOwnTasks = true;
  if (keys.has("task.delete")) out.canDeleteTasks = true;
  if (keys.has("task.delete.own")) out.canDeleteTasks = true;

  if (keys.has("task.assign")) out.canAssign = true;
  if (keys.has("task.set.deadline")) out.canSetDeadline = true;
  if (keys.has("task.edit.progress")) out.canEditProgress = true;
  if (keys.has("task.upload.result")) out.canUploadResult = true;
  if (keys.has("task.download.result")) out.canDownloadResult = true;
  if (keys.has("task.take")) out.canTakeTask = true;
  if (keys.has("task.reassign")) out.canReassign = true;

  // --- Полные права на задачи
  if (keys.has("task.full")) {
    out.canEdit = true;
    out.canEditFields = true;
    out.canCreateTasks = true;
    out.canAssign = true;
    out.canSetDeadline = true;
    out.canEditProgress = true;
    out.canUploadResult = true;
    out.canDownloadResult = true;
  }

  // --- Детальные права редактирования полей задачи
  if (keys.has("task.field.title")) out.canEditTaskTitle = true;
  if (keys.has("task.field.description")) out.canEditTaskDescription = true;
  if (keys.has("task.field.priority")) out.canEditTaskPriority = true;
  if (keys.has("task.field.assignee")) out.canEditTaskAssignee = true;
  if (keys.has("task.field.dueDate")) out.canEditTaskDueDate = true;
  if (keys.has("task.field.hours")) out.canEditTaskHours = true;
  if (keys.has("task.field.tags")) out.canEditTaskTags = true;

  // --- Управление пользователями и ролями
  if (keys.has("user.manage")) out.canManageUsers = true;
  if (keys.has("role.manage")) out.canManageRoles = true;
  if (keys.has("admin.access")) out.canAccessAdmin = true;

  // --- Логические зависимости
  if (out.canEdit) out.canEditOwnTasks = true;
  out.canCreate = out.canCreateTasks || out.canEdit || out.canManageUsers;
  out.canManageRoles = out.canManageRoles || out.canManageUsers;
  out.canAccessAdmin = out.canAccessAdmin || out.canManageUsers;

  return out;
}

/**
 * Быстрая проверка конкретного права
 */
export async function hasPermission(
  userId: string | undefined | null,
  boardId: string | undefined | null,
  permissionKey: string
): Promise<boolean> {
  if (!userId) return false;
  if (await isAdmin(userId)) return true;

  const eff = await getEffectivePermissions(userId, boardId);

  const map: Record<string, boolean> = {
    "board.view": eff.canView,
    "board.create": eff.canCreateBoards,
    "board.edit": eff.canEdit,
    "board.delete": eff.canDeleteBoards,

    "column.create": eff.canCreateColumns,
    "column.delete": eff.canDeleteColumns,
    "column.rename": eff.canRenameColumns,
    "column.manage": eff.canManageColumns,

    "task.create": eff.canCreateTasks,
    "task.edit": eff.canEdit,
    "task.edit.own": eff.canEditOwnTasks,
    "task.delete": eff.canDeleteTasks,
    "task.delete.own": eff.canDeleteTasks,

    "task.assign": eff.canAssign,
    "task.set.deadline": eff.canSetDeadline,
    "task.upload.result": eff.canUploadResult,
    "task.download.result": eff.canDownloadResult,
    "task.take": eff.canTakeTask,
    "task.reassign": eff.canReassign,

    "user.manage": eff.canManageUsers,
    "role.manage": eff.canManageRoles,
    "admin.access": eff.canAccessAdmin,
  };

  if (map.hasOwnProperty(permissionKey)) return !!map[permissionKey];

  // --- fallback: если нет в карте, проверим прямое наличие ключа в ролях
  try {
    const assignments = await prisma.userRoleAssignment.findMany({
      where: { userId },
      include: {
        role: {
          include: {
            permissions: { include: { permission: true } },
          },
        },
      },
    });

    for (const a of assignments) {
      if (
        a.role?.permissions?.some(
          (rp: any) => rp.permission?.key === permissionKey
        )
      ) {
        return true;
      }
    }
  } catch (e) {
    console.error("hasPermission fallback error:", e);
  }

  return false;
}
