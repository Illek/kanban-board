"use client";

import { useState } from "react";
import { Board, Column, Task, User, TaskPriority } from "@/types";
import { KanbanColumn } from "./KanbanColumn";
import { TaskCreateModal } from "./TaskCreateModal";
import { PermissionGate } from "./PermissionGate";
import { usePermissionsClient } from "@/lib/permissionsClient";
import { PERMISSIONS } from "@/lib/permissions";
import { useTranslation } from "react-i18next";

// Палитра цветов для колонок
const COLUMN_COLORS = [
  "#e3f2fd", // soft blue
  "#fff3e0", // soft peach
  "#f3e5f5", // soft lilac
  "#e8f5e8", // soft green
  "#ffe0f0", // soft pink
  "#e1f5fe", // soft cyan
  "#f0f4c3", // soft lime
  "#f9fbe7", // light lemon
  "#fce4ec", // pale pink
  "#ede7f6", // pastel purple
];

const DEFAULT_COLUMN_COLOR = "#9eb9d669";

interface KanbanBoardProps {
  board: Board;
  columns: Column[];
  tasks: Task[];
  users: User[];
  currentUser: User | null;
  onTaskCreate: (taskData: Partial<Task>) => void;
  onTaskMove: (taskId: string, columnId: string, position: number) => void;
  onTaskDelete?: (taskId: string) => void;
  onColumnCreated?: (column: Column) => void;
  onColumnEdit?: (column: Column) => void;
  onColumnDeleted?: (columnId: string) => void;
  onBoardDeleted?: (boardId: string) => void;
}

export function KanbanBoard({
  board,
  columns,
  tasks,
  users,
  currentUser,
  onTaskCreate,
  onTaskMove,
  onTaskDelete,
  onColumnCreated,
  onColumnEdit,
  onColumnDeleted,
  onBoardDeleted,
}: KanbanBoardProps) {
  const { t } = useTranslation("kanbanBoard");
  // [PERMISSIONS] Используем централизованную систему прав
  const { has } = usePermissionsClient();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedColumn, setSelectedColumn] = useState<Column | null>(null);

  const handleCreateTask = (columnId: string) => {
    const column = columns.find(c => c.id === columnId);
    if (column) {
      setSelectedColumn(column);
      setIsCreateModalOpen(true);
    }
  };

  const handleTaskSubmit = (taskData: Partial<Task>, pendingFiles?: File[]) => {
    if (selectedColumn) {
      onTaskCreate(
        {
          ...taskData,
          columnId: selectedColumn.id,
          priority: taskData.priority || TaskPriority.MEDIUM,
        },
        pendingFiles
      );
      // Закрываем модалку только после того как мы проинициализировали создание задачи (загрузка файлов будет выполнена в page.tsx)
      setIsCreateModalOpen(false);
      setSelectedColumn(null);
    }
  };

  const handleDeleteBoard = async () => {
    if (!confirm(t("delete_board_confirm"))) return;

    try {
      const res = await fetch(`/api/boards/${board.id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": currentUser?.id ?? "",
        },
        body: JSON.stringify({ actorId: currentUser?.id }),
      });

      const json = await res.json();

      if (res.ok && json.success) {
        console.log("Доска удалена:", board.id);
        if (onBoardDeleted) {
          onBoardDeleted(board.id);
        }
        alert(t("board_deleted_success"));
      } else {
        alert(json.message || t("delete_board_error"));
      }
    } catch (error) {
      console.error("Ошибка:", error);
      alert(t("delete_board_error"));
    }
  };

  const handleCreateColumn = async () => {
    if (!currentUser) {
      alert(t("login_required_create_column"));
      return;
    }

    // [PERMISSIONS] Проверяем локально наличие права
    if (!has(PERMISSIONS.COLUMN_CREATE)) {
      alert(t("no_permission_create_column"));
      return;
    }

    const name = prompt(t("create_column_prompt"));
    if (!name?.trim()) return;

    // Случайный выбор цвета из палитры
    // const color =
    //   COLUMN_COLORS[Math.floor(Math.random() * COLUMN_COLORS.length)];

    const color = DEFAULT_COLUMN_COLOR;

    try {
      const response = await fetch(`/api/columns`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": currentUser.id,
        },
        body: JSON.stringify({
          name: name.trim(),
          boardId: board.id,
          status: "TODO",
          color,
          createdBy: currentUser.id,
        }),
      });

      const json = await response.json();

      if (response.ok && json.success) {
        console.log("Колонка создана:", json.data);
        if (onColumnCreated) onColumnCreated(json.data);
        alert(t("column_created_success"));
      } else {
        console.error("Ошибка создания колонки:", json);
        alert(json?.message || json?.error || t("create_column_error"));
      }
    } catch (error) {
      console.error("Network error:", error);
      alert(t("network_error_create_column"));
    }
  };

  const handleColumnEdit = async (columnId: string, newName: string) => {
    if (!newName?.trim()) return;

    if (!currentUser?.id) {
      alert(t("login_required_edit_column"));
      return;
    }

    // Проверка прав
    if (!has(PERMISSIONS.COLUMN_RENAME)) {
      alert(t("no_permission_rename_column"));
      return;
    }

    try {
      const response = await fetch(`/api/columns/${columnId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": currentUser.id,
        },
        body: JSON.stringify({ name: newName.trim() }),
      });

      const json = await response.json();

      if (response.ok && json.success) {
        if (onColumnEdit) onColumnEdit(json.data);
        alert(t("column_renamed_success"));
      } else {
        alert(json.message || json.error || t("edit_column_error"));
      }
    } catch (error) {
      console.error("Ошибка:", error);
      alert(t("edit_column_error"));
    }
  };

  const handleColumnDelete = async (columnId: string) => {
    console.log("🔴 handleColumnDelete called with:", columnId);
    console.log("🔴 onColumnDeleted prop:", onColumnDeleted);

    if (!currentUser?.id) {
      alert(t("login_required"));
      return;
    }

    try {
      console.log("Sending DELETE request for column:", columnId);

      const response = await fetch(`/api/columns/${columnId}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": currentUser?.id ?? "",
        },
        body: JSON.stringify({ userId: currentUser.id }),
      });

      const json = await response.json();

      console.log("DELETE response:", { ok: response.ok, json });

      if (response.ok && json.success) {
        console.log("🔴 Calling onColumnDeleted callback with:", columnId);

        if (onColumnDeleted) {
          onColumnDeleted(columnId);
          console.log("✅ onColumnDeleted callback executed successfully!");
        } else {
          console.error("❌ onColumnDeleted is not defined!");
        }
        alert(t("column_deleted_success"));
      } else {
        alert(json.error || json.message || t("delete_column_error"));
      }
    } catch (error) {
      console.error("Ошибка:", error);
      alert(t("delete_column_error"));
    }
  };

  const getTasksForColumn = (columnId: string) => {
    return tasks
      .filter(task => task.columnId === columnId)
      .sort((a, b) => a.position - b.position);
  };

  return (
    <div className="h-full">
      {/* Заголовок доски с кнопкой удаления */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">{board.name}</h2>
          {board.description && (
            <p className="text-gray-600 mt-2">{board.description}</p>
          )}
        </div>

        {/* [PERMISSIONS] Кнопка удаления доски - показывается только если есть право
        <PermissionGate permission={PERMISSIONS.BOARD_DELETE}>
          <button
            onClick={handleDeleteBoard}
            className="btn-danger flex items-center space-x-2"
            title={t("delete_board_title")}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
            >
              <path
                fill="#efefefff"
                d="M7 4a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2h4a1 1 0 1 1 0 2h-1.069l-.867 12.142A2 2 0 0 1 17.069 22H6.93a2 2 0 0 1-1.995-1.858L4.07 8H3a1 1 0 0 1 0-2h4V4zm2 2h6V4H9v2zM6.074 8l.857 12H17.07l.857-12H6.074zM10 10a1 1 0 0 1 1 1v6a1 1 0 1 1-2 0v-6a1 1 0 0 1 1-1zm4 0a1 1 0 0 1 1 1v6a1 1 0 1 1-2 0v-6a1 1 0 0 1 1-1z"
              />
            </svg>
            <span>{t("delete_board_button")}</span>
          </button>
        </PermissionGate> */}
      </div>

      {/* Канбан колонки */}
      <div className="flex space-x-6 overflow-x-auto pb-6">
        {columns.map(column => (
          <KanbanColumn
            key={column.id}
            column={column}
            tasks={getTasksForColumn(column.id)}
            users={users}
            currentUser={currentUser}
            onCreateTask={() => handleCreateTask(column.id)}
            onTaskMove={onTaskMove}
            onTaskDelete={onTaskDelete}
            onColumnUpdated={handleColumnEdit}
            onColumnDeleted={handleColumnDelete}
            boardName={board.name}
          />
        ))}

        {/* [PERMISSIONS] Кнопка добавления колонки - показывается только если есть права */}
        <PermissionGate permission={PERMISSIONS.COLUMN_CREATE}>
          <div className="flex-shrink-0 w-80 mt-2">
            <button
              onClick={handleCreateColumn}
              className="w-full h-full min-h-[500px] p-4 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-gray-400 hover:text-gray-600 transition-colors flex flex-col items-center justify-center"
            >
              <span className="text-2xl mb-2">+</span>
              <span>{t("add_column_button")}</span>
            </button>
          </div>
        </PermissionGate>
      </div>

      {/* Модальное окно создания задачи */}
      {isCreateModalOpen && selectedColumn && (
        <TaskCreateModal
          column={selectedColumn}
          users={users}
          onSubmit={handleTaskSubmit}
          onClose={() => {
            setIsCreateModalOpen(false);
            setSelectedColumn(null);
          }}
        />
      )}
    </div>
  );
}
