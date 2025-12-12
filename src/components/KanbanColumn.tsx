"use client";

import React, { useState, useEffect } from "react";
import { Column, Task, User } from "@/types";
import { TaskCard } from "./TaskCard";
import { PlusIcon } from "@heroicons/react/24/outline";
import { usePermissionsClient } from "@/lib/permissionsClient";
import { PermissionGate } from "./PermissionGate";
import { PERMISSIONS } from "@/lib/permissions";
import { useTranslation } from "react-i18next";
import { ColorPicker } from "./ColorPicker";
import { getThemeColor } from "@/lib/columnColors";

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
  onColumnColorChange?: (color: string) => void;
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
  onColumnColorChange,
  onColumnDeleted,
  boardName,
}: KanbanColumnProps) {
  const { t } = useTranslation("kanbanColumn");
  const [draggedOver, setDraggedOver] = useState(false);
  const [dropPosition, setDropPosition] = useState<number | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [columnName, setColumnName] = useState(column.name);
  const [newTaskIds, setNewTaskIds] = useState<Set<string>>(new Set());
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const previousTaskIds = React.useRef<Set<string>>(
    new Set(tasks.map(t => t.id))
  );

  // ✅ Используем централизованную систему прав
  const { has, loaded } = usePermissionsClient();

  useEffect(() => {
    const darkMode = document.documentElement.classList.contains("dark");
    setIsDarkMode(darkMode);
  }, []);

  // Отслеживаем новые задачи для анимации появления
  React.useEffect(() => {
    const currentTaskIds = new Set(tasks.map(t => t.id));
    const addedIds = [...currentTaskIds].filter(
      id => !previousTaskIds.current.has(id)
    );

    if (addedIds.length > 0) {
      setNewTaskIds(new Set(addedIds));
      const timer = setTimeout(() => {
        setNewTaskIds(new Set());
      }, 600);

      previousTaskIds.current = currentTaskIds;
      return () => clearTimeout(timer);
    }

    previousTaskIds.current = currentTaskIds;
  }, [tasks]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";

    if (!draggedOver) {
      setDraggedOver(true);
    }

    const container = e.currentTarget as HTMLElement;
    const containerRect = container.getBoundingClientRect();
    const mouseY = e.clientY - containerRect.top;

    const cards = container.querySelectorAll("[data-task-card]");
    let newPosition = tasks.length;

    for (let i = 0; i < cards.length; i++) {
      const card = cards[i] as HTMLElement;
      const cardRect = card.getBoundingClientRect();
      const cardMiddle = cardRect.top + cardRect.height / 2 - containerRect.top;

      if (mouseY < cardMiddle) {
        newPosition = i;
        break;
      }
    }

    if (newPosition !== dropPosition) {
      setDropPosition(newPosition);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (
      e.clientX < rect.left ||
      e.clientX >= rect.right ||
      e.clientY < rect.top ||
      e.clientY >= rect.bottom
    ) {
      setDraggedOver(false);
      setDropPosition(null);
    }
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

  const handleDeleteColumn = async () => {
    const confirmed = window.confirm(
      t("delete_column_confirm", {
        columnName: column.name,
        taskCount: tasks.length,
      })
    );

    if (!confirmed) return;
    onColumnDeleted?.(column.id);
  };

  const handleDoubleClick = () => {
    // ✅ ИСПРАВЛЕНО: Проверяем право на переименование перед включением режима редактирования
    if (loaded && has(PERMISSIONS.COLUMN_RENAME)) {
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
      <style jsx>{`
        @keyframes springIn {
          0% {
            opacity: 0;
            transform: scale(0.8) translateY(-10px);
          }
          50% {
            transform: scale(1.05) translateY(0);
          }
          75% {
            transform: scale(0.98);
          }
          100% {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }

        @keyframes slideDown {
          from {
            opacity: 0;
            max-height: 0;
            transform: scaleY(0.8);
          }
          to {
            opacity: 1;
            max-height: 200px;
            transform: scaleY(1);
          }
        }

        .spring-in {
          animation: springIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        .drop-indicator {
          animation: slideDown 0.2s ease-out;
          transition: all 0.2s ease-out;
        }

        .task-wrapper {
          transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1),
            opacity 0.3s ease-out;
        }
      `}</style>

      {/* Заголовок колонки */}
      <div
        className="flex-shrink-0 rounded-lg p-3 mb-4 transition-all duration-200 group relative"
        style={{
          backgroundColor: getThemeColor(column.color || "#f3f4f6", isDarkMode),
        }}
      >
        <div className="flex items-center justify-between">
          <div className="flex-1 min-w-0">
            <PermissionGate permission={PERMISSIONS.COLUMN_RENAME}>
              {isEditing ? (
                <input
                  type="text"
                  value={columnName}
                  onChange={handleNameChange}
                  onBlur={handleBlur}
                  onKeyDown={handleKeyDown}
                  className="font-semibold text-gray-900 dark:text-gray-100 bg-white border border-gray-300 rounded px-2 py-1 w-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                  autoFocus
                />
              ) : (
                <h3
                  className="font-semibold text-gray-900 dark:text-gray-100 truncate cursor-pointer hover:text-blue-600"
                  onDoubleClick={() => {
                    if (has(PERMISSIONS.COLUMN_RENAME)) {
                      handleDoubleClick();
                    } else {
                      alert(t("no_rename_permission"));
                    }
                  }}
                >
                  {column.name}
                </h3>
              )}
            </PermissionGate>

            {!has(PERMISSIONS.COLUMN_RENAME) && !isEditing && (
              <h3 className="font-semibold text-gray-900 dark:text-gray-100 truncate">
                {column.name}
              </h3>
            )}
          </div>

          <div className="flex items-center gap-2 ml-2">
            {/* Кнопка выбора цвета */}
            <PermissionGate permission={PERMISSIONS.COLUMN_RENAME}>
              <div className="relative">
                <button
                  onClick={() => setShowColorPicker(!showColorPicker)}
                  className="btn-icon dark:dark-btn-icon text-gray-600 hover:text-blue-600 transition-all duration-200 dark:text-gray-300 dark:hover:text-blue-400"
                  title={t("change_color_title")}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="22"
                    height="21"
                    viewBox="0 0 12 12"
                  >
                    <path d="M.736 3.322C2.368.426 5.903-.812 8.634.56c1.646.827 2.307 2.72 1.536 4.297l-.089.168l-.58 1.029a.94.94 0 0 0-.104.651a1 1 0 0 0 .54.688c.079.047.18.078.294.103l.118.024l.435.072l.182.037c.513.119 1 .377 1.032 1.23q.005.127-.012.249c-.106.813-.877 1.41-1.66 1.82l-.167.084l-.276.13l-.263.112l-.247.098l-.422.154c-1.737.605-3.798.764-5.609-.146C.272 9.818-.895 6.22.736 3.322M7 4a1 1 0 1 0 0-2a1 1 0 0 0 0 2M4 5a1 1 0 1 0 0-2a1 1 0 0 0 0 2M3 8a1 1 0 1 0 0-2a1 1 0 0 0 0 2" />
                  </svg>
                </button>

                {showColorPicker && onColumnColorChange && (
                  <div className="absolute top-full left-0 mt-1 z-50">
                    <ColorPicker
                      currentColor={column.color || "#9eb9d669"}
                      onColorSelect={onColumnColorChange}
                      onClose={() => setShowColorPicker(false)}
                    />
                  </div>
                )}
              </div>
            </PermissionGate>

            {/* Кнопка удаления колонки */}
            <PermissionGate permission={PERMISSIONS.COLUMN_DELETE}>
              <button
                onClick={handleDeleteColumn}
                className="btn-icon text-red-600 hover:text-red-800 transition-all duration-200 dark:dark-btn-icon"
                title={t("delete_column_title")}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="21"
                  height="21"
                  viewBox="0 0 24 24"
                >
                  <path d="M7 4a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2h4a1 1 0 1 1 0 2h-1.069l-.867 12.142A2 2 0 0 1 17.069 22H6.93a2 2 0 0 1-1.995-1.858L4.07 8H3a1 1 0 0 1 0-2h4V4zm2 2h6V4H9v2zM6.074 8l.857 12H17.07l.857-12H6.074zM10 10a1 1 0 0 1 1 1v6a1 1 0 1 1-2 0v-6a1 1 0 0 1 1-1zm4 0a1 1 0 0 1 1 1v6a1 1 0 1 1-2 0v-6a1 1 0 0 1 1-1z" />
                </svg>
              </button>
            </PermissionGate>

            <span className="bg-white px-2 py-1 rounded-full text-sm font-medium text-gray-600 dark:text-[#b6ceee] dark:bg-[#111827da] transition-all duration-200">
              {tasks.length}
            </span>
          </div>
        </div>
      </div>

      {/* Область для задач */}
      <div
        className={` min-h-[500px] rounded-lg border-2 border-dashed p-4 transition-all duration-200 ease-out
          ${
            draggedOver
              ? "border-blue-400 bg-blue-50 shadow-inner dark:border-[#dc306ccd] dark:bg-[#7710402c]"
              : "border-gray-200 bg-gray-50 dark:border-gray-500 dark:bg-gray-700"
          }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className="space-y-3 relative">
          {tasks.map((task, index) => (
            <React.Fragment key={task.id}>
              {dropPosition === index && draggedOver && (
                <div className="drop-indicator h-2 bg-blue-400 rounded-full my-2 shadow-lg opacity-80 dark:bg-[#dc306ccd]" />
              )}
              {currentUser && (
                <div
                  data-task-card
                  className={`task-wrapper ${
                    newTaskIds.has(task.id) ? "spring-in" : ""
                  }`}
                >
                  <TaskCard
                    task={task}
                    users={users}
                    currentUser={currentUser}
                    onDeleted={onTaskDelete}
                    currentColumnName={column.name}
                    boardName={boardName}
                  />
                </div>
              )}
            </React.Fragment>
          ))}
          {dropPosition === tasks.length && draggedOver && (
            <div className="drop-indicator h-2 bg-blue-400 rounded-full my-2 shadow-lg opacity-80 dark:bg-[#dc306ccd]" />
          )}
        </div>

        {/* ✅ ИСПРАВЛЕНО: Кнопка добавления задачи через PermissionGate */}
        <PermissionGate permission={PERMISSIONS.TASK_CREATE}>
          <button
            onClick={onCreateTask}
            className="w-full mt-4 p-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all duration-200 flex items-center justify-center space-x-2 hover:scale-[1.02] active:scale-[0.98] dark:border-gray-500 dark:hover:bg-gray-800 dark:hover:text-gray-300 dark:text-gray-400 dark:hover:border-gray-400 "
          >
            <PlusIcon className="w-5 h-5 transition-transform duration-200 group-hover:rotate-90" />
            <span>{t("add_task_button")}</span>
          </button>
        </PermissionGate>
      </div>
    </div>
  );
}
