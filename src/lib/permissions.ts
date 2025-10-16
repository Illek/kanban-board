// src/lib/permissions.ts

export const PERMISSIONS = {
  BOARD_VIEW: "board.view",
  BOARD_CREATE: "board.create",
  BOARD_DELETE: "board.delete",
  BOARD_EDIT: "board.edit",

  COLUMN_CREATE: "column.create",
  COLUMN_DELETE: "column.delete",
  COLUMN_RENAME: "column.rename",

  TASK_CREATE: "task.create",
  TASK_FULL: "task.full",
  TASK_EDIT: "task.edit",
  TASK_EDIT_TITLE: "task.edit.title",
  TASK_EDIT_DESCRIPTION: "task.edit.description",
  TASK_EDIT_PRIORITY: "task.edit.priority",
  TASK_EDIT_ASSIGNEE: "task.edit.assignee",
  TASK_EDIT_DUEDATE: "task.edit.dueDate",
  TASK_EDIT_HOURS: "task.edit.hours",
  TASK_EDIT_TAGS: "task.edit.tags",
  TASK_EDIT_PROGRESS: "task.edit.progress",
  TASK_UPLOAD_RESULT: "task.upload.result",
  TASK_DOWNLOAD_RESULT: "task.download.result",

  USER_MANAGE: "user.manage",
  ROLE_MANAGE: "role.manage",
};

// Для удобства получения массива ключей
export const AVAILABLE_PERMISSIONS = Object.values(PERMISSIONS);
