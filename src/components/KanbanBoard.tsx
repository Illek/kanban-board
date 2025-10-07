"use client";

import { useState } from "react";
import { Board, Column, Task, User, TaskPriority } from "@/types";
import { KanbanColumn } from "./KanbanColumn";
import { TaskCreateModal } from "./TaskCreateModal";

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
  onColumnDelete?: (columnId: string) => void;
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
  onColumnDelete,
}: KanbanBoardProps) {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedColumn, setSelectedColumn] = useState<Column | null>(null);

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

  const handleCreateColumn = async () => {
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
        },
        body: JSON.stringify({
          name: name.trim(),
          boardId: board.id,
          status: "TODO",
          color: color, // <-- ДОБАВЛЕНО: передача цвета
        }),
      });

      const json = await response.json();

      if (response.ok && json.success) {
        console.log("Колонка создана:", json.data);
        if (onColumnCreated) {
          onColumnCreated(json.data);
        }
        alert("Колонка успешно создана!");
      } else {
        console.error("Ошибка создания колонки:", json);
        alert(json.message || "Ошибка при создании колонки");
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
    if (!confirm("Удалить колонку вместе с задачами?")) return;

    try {
      const response = await fetch(`/api/columns/${columnId}`, {
        method: "DELETE",
      });

      const json = await response.json();

      if (response.ok && json.success) {
        // Вызываем колбэк для обновления состояния в родителе
        if (onColumnDelete) {
          onColumnDelete(columnId);
        }
        alert("Колонка успешно удалена!");
      } else {
        alert(json.message || "Ошибка удаления колонки");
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
      {/* Заголовок доски */}
      <div className="mb-6">
        <h2 className="text-3xl font-bold text-gray-900">{board.name}</h2>
        {board.description && (
          <p className="text-gray-600 mt-2">{board.description}</p>
        )}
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

        <div className="flex-shrink-0 w-80 mt-2">
          <button
            onClick={handleCreateColumn}
            className="w-full h-full min-h-[500px] p-4 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-gray-400 hover:text-gray-600 transition-colors flex flex-col items-center justify-center"
          >
            <span className="text-2xl mb-2">+</span>
            <span>Добавить колонку</span>
          </button>
        </div>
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
