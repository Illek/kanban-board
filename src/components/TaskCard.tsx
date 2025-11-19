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
        return "bg-red-500";
      case TaskPriority.HIGH:
        return "bg-orange-500";
      case TaskPriority.MEDIUM:
        return "bg-yellow-500";
      case TaskPriority.LOW:
        return "bg-green-500";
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

  const getCardBackgroundColor = (priority: TaskPriority) => {
    switch (priority) {
      case TaskPriority.URGENT:
        return "bg-red-50";
      case TaskPriority.HIGH:
        return "bg-orange-50";
      case TaskPriority.MEDIUM:
        return "bg-yellow-50";
      case TaskPriority.LOW:
        return "bg-green-50";
      default:
        return "bg-gray-50";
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
        className={`transition-all duration-300 ease-in-out bg-white rounded-lg shadow-sm p-4 hover:shadow-md transition-shadow relative ${getCardBackgroundColor(
          localTask.priority
        )} cursor-pointer ${isDragging ? "opacity-50" : "opacity-100"}`}
      >
        {/* Маркер приоритета */}
        <div
          className={`absolute left-0 top-2 bottom-2 w-3 rounded-lg ${getPriorityColor(
            localTask.priority
          )}`}
        />

        {/* Контент */}
        <div className="ml-5">
          <div className="flex items-start justify-between mb-2">
            <h4 className="font-medium text-gray-900 line-clamp-2 flex-1 pr-2">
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
                className="flex-shrink-0 p-1.5 hover:bg-gray-100 rounded-md transition-colors group"
                title={t("edit_task_title")}
              >
                <PencilSquareIcon className="w-5 h-5 text-gray-600 group-hover:text-blue-700" />
              </button>
            )}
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

          {localTask.description && (
            <div
              className="text-sm text-gray-800 break-words line-clamp-2 mb-2"
              dangerouslySetInnerHTML={{ __html: localTask.description }}
            />
          )}

          {taskTags.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-3">
              {taskTags.map((tag, idx) => (
                <span
                  key={`${tag}-${idx}`}
                  className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-500">
                {getPriorityLabel(localTask.priority)}
              </span>

              {assignee && (
                <div className="flex items-center space-x-1">
                  <UserIcon className="w-3 h-3 text-gray-400" />
                  <span className="text-xs text-gray-600">{assignee.name}</span>
                </div>
              )}
            </div>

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
                      : t("hours_format", { hours: localTask.estimatedHours })}
                  </span>
                </div>
              )}

              {localTask.dueDate && (
                <div
                  className={`flex items-center space-x-1 ${
                    isOverdue ? "text-red-500" : ""
                  }`}
                >
                  <CalendarIcon className="w-3 h-3" />
                  <span>
                    {new Date(localTask.dueDate).toLocaleDateString("ru-RU", {
                      day: "2-digit",
                      month: "2-digit",
                    })}
                  </span>
                </div>
              )}
            </div>

            {/* ✅ ИСПРАВЛЕНО: Используем localTask для прогресс-бара с уникальным key */}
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

            {isOverdue && (
              <div className="text-xs text-red-500 font-medium">
                {t("overdue")}
              </div>
            )}
          </div>
        </div>
      </div>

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
