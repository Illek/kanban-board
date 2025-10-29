// src/lib/permissions.ts

export const PERMISSIONS = {
  // --- Доски ---
  BOARD_VIEW: "board.view",
  BOARD_CREATE: "board.create",
  BOARD_DELETE: "board.delete",
  BOARD_EDIT: "board.edit",

  // --- Колонки ---
  COLUMN_CREATE: "column.create",
  COLUMN_DELETE: "column.delete",
  COLUMN_RENAME: "column.rename",

  // --- Задачи ---
  TASK_CREATE: "task.create",
  TASK_FULL: "task.full", // ✅ Полный доступ ко всем операциям с задачами
  TASK_EDIT: "task.edit",
  TASK_EDIT_TITLE: "task.edit.title",
  TASK_EDIT_DESCRIPTION: "task.edit.description",
  TASK_EDIT_PRIORITY: "task.edit.priority",
  TASK_ASSIGN: "task.assign",
  TASK_ASSIGN_DESIGNER: "task.assign.designer",
  TASK_EDIT_ASSIGNEE: "task.edit.assignee",
  TASK_EDIT_DUEDATE: "task.edit.dueDate",
  TASK_EDIT_HOURS: "task.edit.hours",
  TASK_EDIT_TAGS: "task.edit.tags",
  TASK_EDIT_PROGRESS: "task.edit.progress",
  TASK_UPLOAD_RESULT: "task.upload.result",
  TASK_DOWNLOAD_RESULT: "task.download.result",
  TASK_DELETE: "task.delete", // ✅ Удаление любых задач
  TASK_DELETE_OWN: "task.delete.own", // ✅ Удаление только своих задач

  // --- Пользователи и роли ---
  USER_MANAGE: "user.manage",
  ROLE_MANAGE: "role.manage",
};

// Удобный список всех прав
export const AVAILABLE_PERMISSIONS = Object.values(PERMISSIONS);

// --- Группировка прав по категориям ---
export const PERMISSION_GROUPS = {
  boards: {
    label: "Доски",
    color: "text-blue-800 bg-blue-100 border-blue-100",
    permissions: [
      PERMISSIONS.BOARD_VIEW,
      PERMISSIONS.BOARD_CREATE,
      PERMISSIONS.BOARD_DELETE,
      PERMISSIONS.BOARD_EDIT,
    ],
  },
  columns: {
    label: "Колонки",
    color: "text-indigo-800 bg-indigo-100 border-indigo-100",
    permissions: [
      PERMISSIONS.COLUMN_CREATE,
      PERMISSIONS.COLUMN_DELETE,
      PERMISSIONS.COLUMN_RENAME,
    ],
  },
  tasks: {
    label: "Задачи",
    color: "text-green-800 bg-green-100 border-green-100",
    permissions: [
      PERMISSIONS.TASK_CREATE,
      PERMISSIONS.TASK_FULL,
      PERMISSIONS.TASK_EDIT,
      PERMISSIONS.TASK_EDIT_TITLE,
      PERMISSIONS.TASK_EDIT_DESCRIPTION,
      PERMISSIONS.TASK_EDIT_PRIORITY,
      PERMISSIONS.TASK_ASSIGN,
      PERMISSIONS.TASK_ASSIGN_DESIGNER,
      PERMISSIONS.TASK_EDIT_ASSIGNEE,
      PERMISSIONS.TASK_EDIT_DUEDATE,
      PERMISSIONS.TASK_EDIT_HOURS,
      PERMISSIONS.TASK_EDIT_TAGS,
      PERMISSIONS.TASK_EDIT_PROGRESS,
      PERMISSIONS.TASK_UPLOAD_RESULT,
      PERMISSIONS.TASK_DOWNLOAD_RESULT,
      PERMISSIONS.TASK_DELETE, // ✅ Добавлено
      PERMISSIONS.TASK_DELETE_OWN, // ✅ Добавлено
    ],
  },
  management: {
    label: "Управление",
    color: "text-amber-800 bg-amber-100 border-amber-100",
    permissions: [PERMISSIONS.USER_MANAGE, PERMISSIONS.ROLE_MANAGE],
  },
};

// --- Человеческие названия ---
export const PERMISSION_LABELS: Record<string, string> = {
  [PERMISSIONS.BOARD_VIEW]: "Просмотр досок",
  [PERMISSIONS.BOARD_CREATE]: "Создание досок",
  [PERMISSIONS.BOARD_DELETE]: "Удаление досок",
  [PERMISSIONS.BOARD_EDIT]: "Редактирование досок",

  [PERMISSIONS.COLUMN_CREATE]: "Создание колонок",
  [PERMISSIONS.COLUMN_DELETE]: "Удаление колонок",
  [PERMISSIONS.COLUMN_RENAME]: "Переименование колонок",

  [PERMISSIONS.TASK_CREATE]: "Создание задач",
  [PERMISSIONS.TASK_FULL]: "Полный доступ к задачам", // ✅ Включает создание, редактирование, удаление
  [PERMISSIONS.TASK_EDIT]: "Редактирование задач",
  [PERMISSIONS.TASK_EDIT_TITLE]: "Редактирование заголовка",
  [PERMISSIONS.TASK_EDIT_DESCRIPTION]: "Редактирование описания",
  [PERMISSIONS.TASK_EDIT_PRIORITY]: "Редактирование приоритета",
  [PERMISSIONS.TASK_ASSIGN_DESIGNER]: "Добавить исполнителем дизайнера",
  [PERMISSIONS.TASK_ASSIGN]: "Назначение исполнителя",
  [PERMISSIONS.TASK_EDIT_ASSIGNEE]: "Назначение исполнителя",
  [PERMISSIONS.TASK_EDIT_DUEDATE]: "Изменение срока выполнения",
  [PERMISSIONS.TASK_EDIT_HOURS]: "Редактирование часов",
  [PERMISSIONS.TASK_EDIT_TAGS]: "Редактирование тегов",
  [PERMISSIONS.TASK_EDIT_PROGRESS]: "Редактирование прогресса",
  [PERMISSIONS.TASK_UPLOAD_RESULT]: "Загрузка результатов",
  [PERMISSIONS.TASK_DOWNLOAD_RESULT]: "Скачивание результатов",
  [PERMISSIONS.TASK_DELETE]: "Удаление любых задач", // ✅ Добавлено
  [PERMISSIONS.TASK_DELETE_OWN]: "Удаление своих задач", // ✅ Добавлено

  [PERMISSIONS.USER_MANAGE]: "Управление пользователями",
  [PERMISSIONS.ROLE_MANAGE]: "Управление ролями",
};
