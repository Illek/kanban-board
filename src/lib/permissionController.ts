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
  // ⚠️ ВАЖНО: Это СТАРАЯ система - используется только для обратной совместимости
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

  // ✅ КРИТИЧЕСКИ ВАЖНО: task.full даёт ВСЕ права на задачи
  const hasTaskFull = keys.has("task.full");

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
  if (hasTaskFull || keys.has("task.create")) out.canCreateTasks = true;
  if (hasTaskFull || keys.has("task.edit")) out.canEdit = true;
  if (keys.has("task.edit.own")) out.canEditOwnTasks = true;

  // ✅ task.full автоматически включает удаление
  if (hasTaskFull || keys.has("task.delete")) out.canDeleteTasks = true;
  if (keys.has("task.delete.own")) out.canDeleteTasks = true;

  if (keys.has("task.assign")) out.canAssign = true;
  if (keys.has("task.set.deadline")) out.canSetDeadline = true;
  if (keys.has("task.edit.progress")) out.canEditProgress = true;
  if (keys.has("task.upload.result")) out.canUploadResult = true;
  if (keys.has("task.download.result")) out.canDownloadResult = true;
  if (keys.has("task.take")) out.canTakeTask = true;
  if (keys.has("task.reassign")) out.canReassign = true;

  // ✅ task.full даёт полные права на редактирование всех полей
  if (hasTaskFull) {
    out.canEdit = true;
    out.canEditFields = true;
    out.canCreateTasks = true;
    out.canDeleteTasks = true;
    out.canAssign = true;
    out.canSetDeadline = true;
    out.canEditProgress = true;
    out.canUploadResult = true;
    out.canDownloadResult = true;

    // Все поля задачи
    out.canEditTaskTitle = true;
    out.canEditTaskDescription = true;
    out.canEditTaskPriority = true;
    out.canEditTaskAssignee = true;
    out.canEditTaskDueDate = true;
    out.canEditTaskHours = true;
    out.canEditTaskTags = true;
  }

  // --- Детальные права редактирования полей задачи
  if (keys.has("task.field.title") || keys.has("task.edit.title"))
    out.canEditTaskTitle = true;
  if (keys.has("task.field.description") || keys.has("task.edit.description"))
    out.canEditTaskDescription = true;
  if (keys.has("task.field.priority") || keys.has("task.edit.priority"))
    out.canEditTaskPriority = true;
  if (keys.has("task.field.assignee") || keys.has("task.edit.assignee"))
    out.canEditTaskAssignee = true;
  if (keys.has("task.field.dueDate") || keys.has("task.edit.dueDate"))
    out.canEditTaskDueDate = true;
  if (keys.has("task.field.hours") || keys.has("task.edit.hours"))
    out.canEditTaskHours = true;
  if (keys.has("task.field.tags") || keys.has("task.edit.tags"))
    out.canEditTaskTags = true;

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
  userId: string,
  boardId: string,
  permissionKey: string,
  opts?: { taskId?: string }
): Promise<boolean> {
  if (!userId) return false;

  // ✅ 0) КРИТИЧНО: Проверяем task.full ПЕРВЫМ делом
  const userRolesForFull = await prisma.userRoleAssignment.findMany({
    where: { userId },
    select: { roleId: true },
  });
  const roleIdsForFull = userRolesForFull.map(r => r.roleId);

  if (roleIdsForFull.length > 0) {
    const hasFull = await prisma.rolePermission.findFirst({
      where: {
        roleId: { in: roleIdsForFull },
        permissionKey: "task.full",
      },
    });

    // ✅ Если есть task.full — разрешаем ВСЁ что связано с задачами
    if (hasFull && permissionKey.startsWith("task.")) {
      return true;
    }
  }

  // 1) Быстрая проверка: владелец доски -> все права
  const board = await prisma.board.findUnique({ where: { id: boardId } });
  if (board && board.ownerId === userId) return true;

  // 2) Если пользователь глобальный админ (встроенное поле role возможно)
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { roles: true },
  });
  if ((user as any)?.role === "ADMIN") return true;

  // 3) Получаем роли пользователя (user -> UserRoleAssignment -> roleId)
  const userRoles = await prisma.userRoleAssignment.findMany({
    where: { userId },
    select: { roleId: true },
  });
  const roleIds = userRoles.map(r => r.roleId);

  // 4) Проверяем role permissions: если хоть одна роль содержит permissionKey -> разрешаем
  if (roleIds.length > 0) {
    const rp = await prisma.rolePermission.findFirst({
      where: {
        roleId: { in: roleIds },
        permissionKey,
      },
    });
    if (rp) return true;

    // also check for wildcard/aggregate permission like 'task.full' if permissionKey startsWith('task.')
    // e.g., if permissionKey = 'task.edit.priority' then 'task.edit' or 'task.full' should apply
    const parts = permissionKey.split(".");
    for (let i = parts.length - 1; i > 0; i--) {
      const prefix = parts.slice(0, i).join(".");
      const rp2 = await prisma.rolePermission.findFirst({
        where: { roleId: { in: roleIds }, permissionKey: prefix },
      });
      if (rp2) return true;
    }
  }

  // 5) Проверяем board-level Permission (explicit per-user-per-board flags)
  // ⚠️ СТАРАЯ СИСТЕМА - используется только для обратной совместимости
  const boardPerm = await prisma.permission.findUnique({
    where: {
      userId_boardId: { userId, boardId },
    },
  });

  if (boardPerm) {
    // map granular permissionKey -> board flags
    const mapKeyToFlag = (key: string): boolean | null => {
      switch (key) {
        case "task.create":
          return !!boardPerm.canCreateTasks;
        case "task.full":
          return !!(
            boardPerm.canCreateTasks ||
            boardPerm.canEdit ||
            boardPerm.canDelete
          );
        case "task.edit":
          return !!boardPerm.canEdit;
        case "task.delete":
          return !!boardPerm.canDeleteTasks;
        case "task.edit.own":
          return !!boardPerm.canEditOwnTasks;
        case "task.edit.title":
        case "task.edit.description":
        case "task.edit.priority":
        case "task.edit.assignee":
        case "task.edit.dueDate":
        case "task.edit.hours":
        case "task.edit.tags":
        case "task.edit.progress":
          return !!boardPerm.canEdit;
        default:
          return null;
      }
    };

    const mapped = mapKeyToFlag(permissionKey);
    if (mapped !== null) {
      if (permissionKey === "task.edit") {
        return mapped;
      }
      if (
        permissionKey === "task.edit.title" ||
        permissionKey === "task.edit.description" ||
        permissionKey === "task.edit.priority" ||
        permissionKey === "task.edit.assignee" ||
        permissionKey === "task.edit.dueDate" ||
        permissionKey === "task.edit.hours" ||
        permissionKey === "task.edit.tags" ||
        permissionKey === "task.edit.progress"
      ) {
        if (mapped) return true;
      } else {
        if (mapped) return true;
      }
    }
  }

  // 6) Если требуется проверка прав "own" (создатель задачи), делаем её:
  if (opts?.taskId) {
    const task = await prisma.task.findUnique({ where: { id: opts.taskId } });
    if (task && task.createdBy === userId) {
      // проверяем board-level 'canEditOwnTasks' или роль с key 'task.edit.own'
      if (boardPerm && boardPerm.canEditOwnTasks) return true;
      const rpOwn = await prisma.rolePermission.findFirst({
        where: {
          roleId: { in: roleIds },
          permissionKey: "task.edit.own",
        },
      });
      if (rpOwn) return true;
    }
  }

  // 7) Ничего не подошло — запрещаем
  return false;
}
