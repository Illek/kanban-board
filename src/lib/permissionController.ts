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
  canEditBoards: boolean;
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
  canEditBoards: false,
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
 * Возвращает список "сырых" ключей прав (например "task.full", "board.edit")
 * для пользователя (использует глобальные роли пользователя).
 * Эта утилита нужна там, где мы хотим проверить наличие конкретных ключей.
 */
export async function getUserPermissionsForBoard(
  userId: string,
  boardId?: string | null
): Promise<string[]> {
  if (!userId) return [];

  // Берём глобальные роли пользователя и их пермишены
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

  // Возвращаем массив ключей
  return Array.from(keys);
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
        // Преобразуем board-level поля в ожидаемые frontend-фйлды.
        // В старой версии часть флагов возвращалась как canEdit/canDelete (base),
        // а UI ожидает canEditBoards / canDeleteBoards — поэтому добавляем оба
        // (и оставляем базовые поля для обратной совместимости).
        return {
          ...EMPTY,
          canView: !!p.canView,
          // board-level flags (frontend ожидает эти имена)
          canEditBoards: !!p.canEdit,
          canDeleteBoards: !!p.canDelete,
          // для обратной совместимости — если где-то используется базовый canEdit/canDelete
          canEdit: !!p.canEdit,
          canDelete: !!p.canDelete,
          canManageUsers: !!p.canManageUsers,
          canCreateTasks: !!p.canCreateTasks,
          canEditOwnTasks: !!p.canEditOwnTasks,
          canDeleteTasks: !!p.canDeleteTasks,
          // если p.canEdit подразумевает управление колонками — оставляем поведение (хотя можно сделать отдельное поле в БД)
          canManageColumns: !!p.canEdit,
          // остальные поля остаются из EMPTY по умолчанию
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
  if (keys.has("board.edit")) {
    out.canEditBoards = true; // основной флаг, которого ждёт UI
    out.canEdit = true; // оставляем для обратной совместимости, если где-то используется
  }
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
 * ✅ ИСПРАВЛЕНО: boardId может быть null для глобальных прав
 */
export async function hasPermission(
  userId: string,
  boardId: string | null,
  permissionKey: string,
  opts?: { taskId?: string }
): Promise<boolean> {
  if (!userId) return false;

  try {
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
        // Проверяем, есть ли у пользователя явное разрешение на создание задач
        const rolePermissions = await getUserPermissionsForBoard(
          userId,
          boardId
        );

        if (
          permissionKey === "task.assign" ||
          permissionKey === "task.assign.designer"
        ) {
          const rolePermissions = permissions || [];
          if (
            rolePermissions.includes("task.full") ||
            rolePermissions.includes("task.assign") ||
            rolePermissions.includes("task.assign.designer")
          ) {
            console.log(`✅ hasPermission: ${permissionKey} granted by role`);
            return true;
          }
          console.log(
            `❌ hasPermission: ${permissionKey} denied for user ${userId}`
          );
          return false;
        }

        // ✅ Разрешаем, если есть либо полный доступ к задачам, либо отдельное право на создание
        if (
          rolePermissions.includes("task.full") ||
          rolePermissions.includes("task.create")
        ) {
          return true;
        }

        return false;
      }
    }

    // 1) Быстрая проверка: владелец доски -> все права (только если boardId существует)
    if (boardId) {
      const board = await prisma.board.findUnique({ where: { id: boardId } });
      if (board && board.ownerId === userId) {
        console.log(`✅ hasPermission: user is board owner`);
        return true;
      }
    }

    // 2) Если пользователь глобальный админ (встроенное поле role возможно)
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { roles: { include: { role: true } } },
    });

    if (!user) return false;

    // Проверяем встроенное поле role (старая система)
    if ((user as any)?.role === "ADMIN") {
      console.log(`✅ hasPermission: user has ADMIN role (legacy)`);
      return true;
    }

    // Проверяем роль Admin через UserRoleAssignment
    const hasAdminRole = user.roles.some(
      r => r.role.name.toUpperCase() === "ADMIN"
    );
    if (hasAdminRole) {
      console.log(`✅ hasPermission: user has Admin role`);
      return true;
    }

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

      if (rp) {
        console.log(`✅ hasPermission: ${permissionKey} granted by role`);
        return true;
      }

      // Проверяем префиксы (wildcard permissions)
      // e.g., если permissionKey = 'task.edit.priority' то 'task.edit' или 'task.full' должны работать
      const parts = permissionKey.split(".");
      for (let i = parts.length - 1; i > 0; i--) {
        const prefix = parts.slice(0, i).join(".");
        const rp2 = await prisma.rolePermission.findFirst({
          where: { roleId: { in: roleIds }, permissionKey: prefix },
        });
        if (rp2) {
          console.log(
            `✅ hasPermission: ${permissionKey} granted by prefix ${prefix}`
          );
          return true;
        }
      }
    }

    // 5) Проверяем board-level Permission (explicit per-user-per-board flags)
    // ⚠️ СТАРАЯ СИСТЕМА - используется только для обратной совместимости
    if (boardId) {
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
            case "task.delete.own":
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
        if (mapped !== null && mapped) {
          console.log(
            `✅ hasPermission: ${permissionKey} granted by board permission`
          );
          return true;
        }
      }
    }

    // 6) Если требуется проверка прав "own" (создатель задачи), делаем её:
    if (opts?.taskId) {
      const task = await prisma.task.findUnique({ where: { id: opts.taskId } });
      if (task && task.createdBy === userId) {
        // Проверяем права на редактирование/удаление своих задач
        if (
          permissionKey === "task.edit.own" ||
          permissionKey === "task.delete.own"
        ) {
          // Проверяем board-level 'canEditOwnTasks'
          if (boardId) {
            const boardPerm = await prisma.permission.findUnique({
              where: { userId_boardId: { userId, boardId } },
            });
            if (boardPerm && boardPerm.canEditOwnTasks) {
              console.log(
                `✅ hasPermission: own task edit granted by board permission`
              );
              return true;
            }
          }

          // Проверяем роли
          const rpOwn = await prisma.rolePermission.findFirst({
            where: {
              roleId: { in: roleIds },
              permissionKey,
            },
          });
          if (rpOwn) {
            console.log(
              `✅ hasPermission: own task permission granted by role`
            );
            return true;
          }
        }
      }
    }

    // 7) Ничего не подошло — запрещаем
    console.log(`❌ hasPermission: ${permissionKey} denied for user ${userId}`);
    return false;
  } catch (error) {
    console.error(`❌ hasPermission error:`, error);
    return false;
  }
}
