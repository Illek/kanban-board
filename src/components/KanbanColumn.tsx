"use client";

import { useState } from "react";
import { Column, Task, User } from "@/types";
import { TaskCard } from "./TaskCard";
import { PlusIcon } from "@heroicons/react/24/outline";

interface KanbanColumnProps {
  column: Column;
  tasks: Task[];
  users: User[];
  currentUser: User | null;
  onCreateTask: () => void;
  onTaskMove: (taskId: string, columnId: string, position: number) => void;
  onTaskDelete?: (taskId: string) => void;
  onColumnUpdated?: (columnId: string, newName: string) => void;
  onColumnDeleted?: (columnId: string) => void;
}

export function KanbanColumn({
  column,
  tasks,
  users,
  currentUser,
  onCreateTask,
  onTaskMove,
  onTaskDelete,
  onColumnUpdated,
  onColumnDeleted,
}: KanbanColumnProps) {
  const [draggedOver, setDraggedOver] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDraggedOver(true);
  };

  const handleDragLeave = () => {
    setDraggedOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDraggedOver(false);

    const taskId = e.dataTransfer.getData("text/plain");
    if (taskId) {
      const newPosition = tasks.length + 1;
      onTaskMove(taskId, column.id, newPosition);
    }
  };

  const handleEditColumn = () => {
    const newName = prompt("Новое имя колонки:", column.name);
    if (!newName || newName === column.name) return;
    onColumnUpdated?.(column.id, newName);
  };

  const handleDeleteColumn = () => {
    if (!confirm("Удалить колонку вместе с задачами?")) return;
    onColumnDeleted?.(column.id);
  };

  return (
    <div className="flex-shrink-0 w-80">
      {/* Заголовок колонки */}
      <div
        className="rounded-lg p-3 mb-4"
        style={{ backgroundColor: column.color || "#f3f4f6" }}
      >
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-gray-900">{column.name}</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={handleEditColumn}
              className="text-blue-600 hover:text-blue-800 transition-colors"
              title="Редактировать колонку"
            >
              ✏️
            </button>
            <button
              onClick={handleDeleteColumn}
              className="text-red-600 hover:text-red-800 transition-colors"
              title="Удалить колонку"
            >
              🗑
            </button>
            <span className="bg-white px-2 py-1 rounded-full text-sm font-medium text-gray-600">
              {tasks.length}
            </span>
          </div>
        </div>
      </div>

      {/* Область для задач */}
      <div
        className={`min-h-[500px] rounded-lg border-2 border-dashed p-4 transition-colors ${
          draggedOver
            ? "border-blue-400 bg-blue-50"
            : "border-gray-200 bg-gray-50"
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {/* Задачи */}
        <div className="space-y-3">
          {tasks.map(task => (
            <TaskCard
              key={task.id}
              task={task}
              users={users}
              currentUser={currentUser}
              onDeleted={onTaskDelete}
            />
          ))}
        </div>

        {/* Кнопка добавления задачи */}
        <button
          onClick={onCreateTask}
          className="w-full mt-4 p-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-gray-400 hover:text-gray-600 transition-colors flex items-center justify-center space-x-2"
        >
          <PlusIcon className="w-5 h-5" />
          <span>Добавить задачу</span>
        </button>
      </div>
    </div>
  );
}
