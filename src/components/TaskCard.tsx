"use client";

import { Task, User, TaskPriority } from "@/types";
import { useState, useEffect, useMemo } from "react";
import { TaskEditModal } from "./TaskEditModal";
import { TaskView } from "./TaskView";
import {
  UserIcon,
  ClockIcon,
  CalendarIcon,
  PencilSquareIcon,
} from "@heroicons/react/24/outline";
// [PERMISSIONS] Используем централизованную систему прав
import { usePermissionsClient } from "@/lib/permissionsClient";
import { TimeProgressBar } from "./TimeProgressBar";
import { useTranslation } from "react-i18next";

interface TaskCardProps {
  task: Task;
  users: User[];
  currentUser: User;
  onDeleted?: (taskId: string) => void;
  currentColumnName: string;
  boardName: string;
}

export function TaskCard({
  task,
  users,
  currentUser,
  onDeleted,
  currentColumnName,
  boardName,
}: TaskCardProps) {
  const { t } = useTranslation("taskCard");
  const [isEditing, setIsEditing] = useState(false);
  const [isViewing, setIsViewing] = useState(false);
  const [localTask, setLocalTask] = useState(task);
  const [isDragging, setIsDragging] = useState(false);

  // [PERMISSIONS] Централизованная проверка прав через контекст
  const { has, loaded } = usePermissionsClient();

  // ✅ КРИТИЧНО: Синхронизируем localTask с входящим task prop
  useEffect(() => {
    setLocalTask(task);
  }, [task]);

  // [PERMISSIONS] Проверяем, может ли пользователь редактировать эту задачу
  const canEditThisTask = useMemo(() => {
    if (!loaded) return false;

    // task.full дает полные права на все операции с задачами
    if (has("task.full")) return true;

    // Проверяем общее право на редактирование задач
    if (has("task.edit")) return true;

    // Проверяем право на редактирование только своих задач
    if (has("task.edit.own")) {
      const isCreator =
        task.createdBy === currentUser?.id ||
        task.creator?.id === currentUser?.id;
      return isCreator;
    }

    return false;
  }, [loaded, has, task.createdBy, task.creator?.id, currentUser?.id]);

  const handleCardClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest("button")) {
      return;
    }
    setIsViewing(true);
  };

  const assignee = users.find(user => user.id === localTask.assigneeId);

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>) => {
    e.dataTransfer.setData("text/plain", task.id);
    e.dataTransfer.effectAllowed = "move";
    setIsDragging(true);
  };

  const handleDragEnd = () => {
    setIsDragging(false);
  };

  // ✅ ИСПРАВЛЕНО: Обновляем localTask при обновлении через модалку
  const handleTaskUpdated = (updatedTask: Task) => {
    console.log("📝 Task updated in card:", updatedTask);
    setLocalTask(updatedTask);
  };

  const getPriorityColor = (priority: TaskPriority) => {
    switch (priority) {
      case TaskPriority.URGENT:
        return "bg-[#FF000D] dark:bg-[#DC2626]";
      case TaskPriority.HIGH:
        return "bg-[#FF7300] dark:bg-[#EA580C]";
      case TaskPriority.MEDIUM:
        return "bg-[#FFED59]";
      case TaskPriority.LOW:
        return "bg-[#69D751]";
      default:
        return "bg-gray-500";
    }
  };

  const getPriorityLabel = (priority: TaskPriority) => {
    switch (priority) {
      case TaskPriority.URGENT:
        return t("priority_urgent");
      case TaskPriority.HIGH:
        return t("priority_high");
      case TaskPriority.MEDIUM:
        return t("priority_medium");
      case TaskPriority.LOW:
        return t("priority_low");
      default:
        return priority;
    }
  };

  const getPriorityLabelColor = (priority: TaskPriority) => {
    switch (priority) {
      case TaskPriority.URGENT:
        return "bg-red-100 text-gray-700 dark:bg-red-900 dark:text-gray-300";
      case TaskPriority.HIGH:
        return "bg-orange-100 text-gray-700 dark:bg-orange-900 dark:text-gray-300";
      case TaskPriority.MEDIUM:
        return "bg-yellow-100 text-gray-700 dark:bg-yellow-900 dark:text-gray-300";
      case TaskPriority.LOW:
        return "bg-green-100 text-gray-700 dark:bg-green-700 dark:text-gray-300";
      default:
        return "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300";
    }
  };

  const isOverdue =
    localTask.dueDate && new Date(localTask.dueDate) < new Date();

  const parseTags = (tags: unknown): string[] => {
    if (!tags) return [];
    if (Array.isArray(tags)) return tags.map(String);

    if (typeof tags === "string") {
      let val: any = tags;
      val = val.trim();

      for (let i = 0; i < 2; i++) {
        try {
          const parsed = JSON.parse(val);
          if (Array.isArray(parsed)) {
            return parsed.map(String);
          } else {
            val = parsed;
          }
        } catch {
          break;
        }
      }

      const sval = val == null ? "" : String(val);

      if (sval.indexOf(",") >= 0) {
        return sval
          .split(",")
          .map((t: string) => t.trim())
          .filter(Boolean);
      }

      if (sval.length) return [sval];
      return [];
    }

    return [];
  };

  const taskTags = parseTags(localTask.tags);

  return (
    <>
      <div
        draggable
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onClick={handleCardClick}
        className={`transition-all duration-250 ease-in-out bg-white dark:bg-[#111827da] rounded-lg shadow-sm p-2.5 hover:shadow-md transition-shadow relative cursor-pointer ${
          isDragging ? "opacity-50" : "opacity-100"
        }`}
      >
        {/* Маркер приоритета */}
        <div
          className={`absolute opacity-85 left-0 top-2 bottom-2 w-2 rounded-lg ${getPriorityColor(
            localTask.priority
          )}`}
        />

        {/* Контент */}
        <div className="ml-2.5">
          <div className="flex items-start justify-between mb-2 w-[96%]">
            <h4 className="font-medium text-gray-900 dark:text-gray-200 text-semibold line-clamp-2 flex-1 pr-2">
              {localTask.title}
            </h4>

            {/* [PERMISSIONS] Кнопка редактирования - только для пользователей с правами */}
            {canEditThisTask && (
              <button
                onClick={e => {
                  e.stopPropagation();
                  setIsEditing(true);
                  setIsViewing(false);
                }}
                className="absolute right-1 top-1 p-1 hover:bg-gray-700 rounded-md transition-colors group z-10"
                title={t("edit_task_title")}
              >
                <PencilSquareIcon className="w-5 h-5 text-gray-400 group-hover:text-blue-300" />
              </button>
            )}
          </div>

          {localTask.description && (
            <div
              className="text-sm text-gray-500 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 rounded-md break-words line-clamp-3 mb-2"
              dangerouslySetInnerHTML={{ __html: localTask.description }}
            />
          )}

          {taskTags.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-2">
              {taskTags.map((tag, idx) => (
                <span
                  key={`${tag}-${idx}`}
                  className="px-1.5 py-0.5 bg-[#ededed] text-gray-400 dark:text-gray-400 dark:bg-gray-800 text-xs rounded-md"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              {assignee && (
                <div className="flex items-center space-x-1">
                  <UserIcon className="w-3 h-3 text-gray-400" />
                  <span className="text-xs text-gray-400">{assignee.name}</span>
                </div>
              )}

              <div className="flex items-center space-x-2">
                <div className="flex items-center justify-between text-xs text-gray-500">
                  {localTask.estimatedHours && (
                    <div className="flex items-center space-x-1">
                      <ClockIcon className="w-3 h-3" />
                      <span>
                        {localTask.actualHours
                          ? t("hours_format_with_actual", {
                              actual: localTask.actualHours,
                              estimated: localTask.estimatedHours,
                            })
                          : t("hours_format", {
                              hours: localTask.estimatedHours,
                            })}
                      </span>
                    </div>
                  )}
                </div>

                <span
                  className={`text-xs font-medium px-2 py-1 rounded-full ${getPriorityLabelColor(
                    localTask.priority
                  )}`}
                >
                  {getPriorityLabel(localTask.priority)}
                </span>
              </div>
            </div>

            {/* Используем localTask для прогресс-бара с уникальным key */}
            <div className="flex items-center justify-between">
              {/* Прогресс-бар - 80% ширины */}
              <div className="w-[80%]">
                {localTask.dueDate && localTask.createdAt && (
                  <TimeProgressBar
                    key={`progress-${localTask.id}-${new Date(
                      localTask.dueDate
                    ).getTime()}`}
                    createdAt={localTask.createdAt}
                    dueDate={localTask.dueDate}
                    variant="compact"
                    showLabel={true}
                  />
                )}
              </div>

              {/* Блок даты и статуса просрочки - 20% ширины */}
              <div className="w-[20%] pl-2 m-1">
                {localTask.dueDate && (
                  <div className="flex flex-col items-end">
                    <div
                      className={`flex items-center space-x-1 ${
                        isOverdue ? "text-red-500" : "text-gray-500"
                      }`}
                    >
                      <CalendarIcon className="w-3 h-3" />
                      <span className="text-xs">
                        {new Date(localTask.dueDate).toLocaleDateString(
                          "ru-RU",
                          {
                            day: "2-digit",
                            month: "2-digit",
                          }
                        )}
                      </span>
                    </div>

                    {isOverdue && (
                      <div className="text-xs text-red-500 font-medium mt-1">
                        {t("overdue")}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {isViewing && (
        <TaskView
          taskId={localTask.id}
          currentUserId={currentUser.id}
          currentColumnName={currentColumnName}
          boardName={boardName}
          onClose={() => setIsViewing(false)}
          onTaskUpdated={handleTaskUpdated}
          onEdit={() => {
            setIsViewing(false);
            setIsEditing(true);
          }}
        />
      )}

      {isEditing && (
        <TaskEditModal
          taskId={localTask.id}
          currentUser={currentUser}
          onClose={() => setIsEditing(false)}
          onUpdated={handleTaskUpdated}
          onDeleted={id => {
            setIsEditing(false);
            if (onDeleted) onDeleted(id);
          }}
        />
      )}
    </>
  );
}
