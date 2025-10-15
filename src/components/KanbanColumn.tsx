"use client";

import React, { useState } from "react";
import { Column, Task, User } from "@/types";
import { TaskCard } from "./TaskCard";
import { PlusIcon } from "@heroicons/react/24/outline";
import { usePermissions } from "@/hooks/usePermissions";

interface KanbanColumnProps {
  column: Column;
  tasks: Task[];
  users: User[];
  currentUser: User | null;
  boardName: string;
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
  boardName,
}: KanbanColumnProps) {
  const [draggedOver, setDraggedOver] = useState(false);
  const [dropPosition, setDropPosition] = useState<number | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [columnName, setColumnName] = useState(column.name);
  const { canCreateTasks, canRenameColumns, canDeleteColumns } = usePermissions(
    currentUser?.id
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDraggedOver(true);

    // Вычисляем позицию вставки
    const containerRect = e.currentTarget.getBoundingClientRect();
    const mouseY = e.clientY - containerRect.top;
    const position = Math.floor((mouseY / containerRect.height) * tasks.length);
    setDropPosition(Math.max(0, Math.min(position, tasks.length)));
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDraggedOver(false);
    setDropPosition(null);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData("text/plain");

    if (taskId) {
      const position = dropPosition !== null ? dropPosition : tasks.length;
      onTaskMove(taskId, column.id, position);
    }

    setDraggedOver(false);
    setDropPosition(null);
  };

  // УДАЛЕНО: handleEditColumn - больше не нужен

  const handleDeleteColumn = async () => {
    // Убедитесь, что подтверждение происходит только ОДИН раз
    const confirmed = window.confirm(
      `Удалить колонку "${column.name}" вместе с задачами (${tasks.length})?`
    );

    if (!confirmed) return;

    // Вызываем родительский обработчик без дополнительных подтверждений
    onColumnDeleted?.(column.id);
  };

  const handleDoubleClick = () => {
    if (canRenameColumns) {
      setIsEditing(true);
    }
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setColumnName(e.target.value);
  };

  const handleBlur = () => {
    setIsEditing(false);
    const newName = columnName.trim();

    if (newName !== column.name && newName.length > 0) {
      onColumnUpdated?.(column.id, newName);
    } else {
      setColumnName(column.name);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.currentTarget.blur();
    } else if (e.key === "Escape") {
      setColumnName(column.name);
      setIsEditing(false);
    }
  };

  return (
    <div className="flex-shrink-0 w-80">
      {/* Заголовок колонки */}
      <div
        className="flex-shrink-0 rounded-lg p-3 mb-4"
        style={{ backgroundColor: column.color || "#f3f4f6" }}
        onDoubleClick={handleDoubleClick}
      >
        <div className="flex items-center justify-between">
          <div className="flex-1 min-w-0">
            {isEditing ? (
              <input
                type="text"
                value={columnName}
                onChange={handleNameChange}
                onBlur={handleBlur}
                onKeyDown={handleKeyDown}
                className="font-semibold text-gray-900 bg-white border border-gray-300 rounded px-2 py-1 w-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                autoFocus
              />
            ) : (
              <h3 className="font-semibold text-gray-900 truncate">
                {column.name}
              </h3>
            )}
          </div>

          <div className="flex items-center gap-2 ml-2">
            {/* Кнопка удаления колонки - только для пользователей с правами */}
            {canDeleteColumns && (
              <button
                onClick={handleDeleteColumn}
                className="btn-icon text-red-600 hover:text-red-800 transition-colors"
                title="Удалить колонку"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="21"
                  height="21"
                  viewBox="0 0 24 24"
                >
                  <path
                    fill="#4b5563ff"
                    d="M7 4a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2h4a1 1 0 1 1 0 2h-1.069l-.867 12.142A2 2 0 0 1 17.069 22H6.93a2 2 0 0 1-1.995-1.858L4.07 8H3a1 1 0 0 1 0-2h4V4zm2 2h6V4H9v2zM6.074 8l.857 12H17.07l.857-12H6.074zM10 10a1 1 0 0 1 1 1v6a1 1 0 1 1-2 0v-6a1 1 0 0 1 1-1zm4 0a1 1 0 0 1 1 1v6a1 1 0 1 1-2 0v-6a1 1 0 0 1 1-1z"
                  />
                </svg>
              </button>
            )}
            <span className="bg-white px-2 py-1 rounded-full text-sm font-medium text-gray-600">
              {tasks.length}
            </span>
          </div>
        </div>
      </div>

      {/* Область для задач */}
      <div
        className={`min-h-[500px] rounded-lg border-2 border-dashed p-4 transition-colors 
          ${
            draggedOver
              ? "border-blue-400 bg-blue-50"
              : "border-gray-200 bg-gray-50"
          }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className="space-y-3 relative">
          {tasks.map((task, index) => (
            <React.Fragment key={task.id}>
              {dropPosition === index && (
                <div className="h-1 bg-blue-400 rounded my-2 transition-all duration-300 ease-in-out" />
              )}
              {currentUser && (
                <TaskCard
                  task={task}
                  users={users}
                  currentUser={currentUser}
                  onDeleted={onTaskDelete}
                  currentColumnName={column.name}
                  boardName={boardName}
                />
              )}
            </React.Fragment>
          ))}
          {dropPosition === tasks.length && (
            <div className="h-1 bg-blue-400 rounded my-2" />
          )}
        </div>

        {/* Кнопка добавления задачи - только для пользователей с правами */}
        {canCreateTasks && (
          <button
            onClick={onCreateTask}
            className="w-full mt-4 p-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-gray-400 hover:text-gray-600 transition-colors flex items-center justify-center space-x-2"
          >
            <PlusIcon className="w-5 h-5" />
            <span>Добавить задачу</span>
          </button>
        )}
      </div>
    </div>
  );
}
