"use client";

import { useState } from "react";
import { Board, Column, Task, User, TaskPriority } from "@/types";
import { KanbanColumn } from "./KanbanColumn";
import { TaskCreateModal } from "./TaskCreateModal";
import { usePermissions } from "@/hooks/usePermissions";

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
  onColumnDeleted?: (columnId: string) => void; // Изменено: onColumnDelete → onColumnDeleted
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
  onColumnDeleted, // Изменено: onColumnDelete → onColumnDeleted
  onBoardDeleted,
}: KanbanBoardProps) {
  // Получаем права на доску (используем canEdit как разрешение на изменение структуры доски)
  const { canEdit } = usePermissions(
    currentUser?.id ?? null,
    board?.id ?? null
  );
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedColumn, setSelectedColumn] = useState<Column | null>(null);
  const { canDelete } = usePermissions(currentUser?.id, board?.id);

  const handleCreateTask = (columnId: string) => {
    const column = columns.find(c => c.id === columnId);
    if (column) {
      setSelectedColumn(column);
      setIsCreateModalOpen(true);
    }
  };

  const handleTaskSubmit = (taskData: Partial<Task>) => {
    if (selectedColumn) {
      onTaskCreate({
        ...taskData,
        columnId: selectedColumn.id,
        priority: taskData.priority || TaskPriority.MEDIUM,
      });
      setIsCreateModalOpen(false);
      setSelectedColumn(null);
    }
  };

  const handleDeleteBoard = async () => {
    if (!confirm("Удалить текущую доску со всеми колонками и задачами?"))
      return;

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
        alert("Доска успешно удалена!");
      } else {
        alert(json.message || "Ошибка удаления доски");
      }
    } catch (error) {
      console.error("Ошибка:", error);
      alert("Ошибка при удалении доски");
    }
  };

  const handleCreateColumn = async () => {
    if (!currentUser) {
      alert("Нужно войти в систему, чтобы создать колонку.");
      return;
    }

    // проверяем локально наличие права — хитрый быстрый файервол для UX
    if (!canEdit) {
      alert("У вас нет прав на создание колонок на этой доске.");
      return;
    }

    const name = prompt("Название новой колонки:");
    if (!name?.trim()) return;

    // Случайный выбор цвета из палитры
    const color =
      COLUMN_COLORS[Math.floor(Math.random() * COLUMN_COLORS.length)];

    try {
      const response = await fetch(`/api/columns`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // безопасный перенос actor-а в заголовке
          "x-user-id": currentUser.id,
        },
        body: JSON.stringify({
          name: name.trim(),
          boardId: board.id,
          status: "TODO",
          color,
          createdBy: currentUser.id, // на сервере часто ожидают createdBy/actorId
        }),
      });

      const json = await response.json();

      if (response.ok && json.success) {
        console.log("Колонка создана:", json.data);
        if (onColumnCreated) onColumnCreated(json.data);
        alert("Колонка успешно создана!");
      } else {
        // покажем полезный лог — json может содержать error/message
        console.error("Ошибка создания колонки:", json);
        alert(json?.message || json?.error || "Ошибка при создании колонки");
      }
    } catch (error) {
      console.error("Network error:", error);
      alert("Ошибка сети при создании колонки");
    }
  };

  const handleColumnEdit = async (columnId: string, newName: string) => {
    if (!newName?.trim()) return;

    try {
      const response = await fetch(`/api/columns/${columnId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim() }),
      });

      const json = await response.json();

      if (response.ok && json.success) {
        // Вызываем колбэк для обновления состояния в родителе
        if (onColumnEdit) {
          onColumnEdit(json.data);
        }
        alert("Колонка успешно переименована!");
      } else {
        alert(json.message || "Ошибка редактирования колонки");
      }
    } catch (error) {
      console.error("Ошибка:", error);
      alert("Ошибка при редактировании колонки");
    }
  };

  const handleColumnDelete = async (columnId: string) => {
    // УБРАЛИ confirm() - он уже есть в KanbanColumn!

    console.log("🔴 handleColumnDelete called with:", columnId);
    console.log("🔴 onColumnDeleted prop:", onColumnDeleted); // Исправлено имя переменной
    console.log("🔴 Props received:", {
      onColumnDeleted,
      onColumnCreated,
      onColumnEdit,
    }); // Дополнительная отладка

    if (!currentUser?.id) {
      alert("Необходимо войти в систему");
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
          console.error("All props:", {
            onColumnDeleted,
            onColumnCreated,
            onColumnEdit,
            onBoardDeleted,
          });
        }
        alert("Колонка успешно удалена!");
      } else {
        alert(json.error || json.message || "Ошибка удаления колонки");
      }
    } catch (error) {
      console.error("Ошибка:", error);
      alert("Ошибка при удалении колонки");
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

        {/* Кнопка удаления доски */}
        {/* {canDelete && (
          <button
            onClick={handleDeleteBoard}
            className="btn-danger flex items-center space-x-2"
            title="Удалить доску"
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
            <span>Удалить доску</span>
          </button>
        )} */}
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

        {/* Кнопка добавления колонки - показывается только если есть права */}
        {canEdit && (
          <div className="flex-shrink-0 w-80 mt-2">
            <button
              onClick={handleCreateColumn}
              className="w-full h-full min-h-[500px] p-4 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-gray-400 hover:text-gray-600 transition-colors flex flex-col items-center justify-center"
            >
              <span className="text-2xl mb-2">+</span>
              <span>Добавить колонку</span>
            </button>
          </div>
        )}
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
