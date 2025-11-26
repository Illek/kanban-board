// TaskView.tsx
"use client";

import { useEffect, useState } from "react";
import { Task, User, TaskPriority } from "@/types";
import {
  XMarkIcon,
  UserIcon,
  CalendarIcon,
  ClockIcon,
  TagIcon,
  FlagIcon,
  PencilIcon,
  DocumentTextIcon,
  ClipboardDocumentCheckIcon,
  ArrowTopRightOnSquareIcon,
  StarIcon,
  ChartBarIcon,
  HashtagIcon,
} from "@heroicons/react/24/outline";
import { TimeProgressBar } from "./TimeProgressBar";
import { TaskMaterials } from "./TaskMaterials";
import { useTranslation } from "react-i18next";
import { TaskChat } from "@/components/chat/TaskChat";

interface CustomField {
  id: string;
  type: string;
  label: string;
  value: string | number;
}

interface TaskViewProps {
  taskId: string;
  currentUserId: string;
  currentColumnName: string;
  boardName: string;
  onClose: () => void;
  onTaskUpdated?: (updatedTask: Task) => void;
  onEdit: () => void;
}

const DisplayRichText = ({ content }: { content: string }) => {
  if (/<[a-z][\s\S]*>/i.test(content)) {
    return (
      <div
        className="prose max-w-none text-gray-800 leading-relaxed text-sm"
        dangerouslySetInnerHTML={{ __html: content }}
      />
    );
  }
  return (
    <p className="whitespace-pre-wrap text-gray-800 leading-relaxed text-sm">
      {content || "—"}
    </p>
  );
};

const renderCustomField = (field: CustomField, users: User[], t: any) => {
  const iconMap: Record<string, any> = {
    text: DocumentTextIcon,
    textarea: DocumentTextIcon,
    number: HashtagIcon,
    date: CalendarIcon,
    user: UserIcon,
    stars: StarIcon,
  };

  const Icon = iconMap[field.type] || DocumentTextIcon;

  return (
    <div key={field.id} className="space-y-1">
      <div className="flex items-center gap-2">
        <Icon className="w-3.5 h-3.5 text-gray-400" />
        <span className="text-xs font-medium text-gray-500">{field.label}</span>
      </div>

      {field.type === "text" && (
        <p className="text-sm text-gray-800 pl-5">{field.value || "—"}</p>
      )}

      {field.type === "textarea" && (
        <p className="text-sm text-gray-800 pl-5 whitespace-pre-wrap">
          {field.value || "—"}
        </p>
      )}

      {field.type === "number" && (
        <p className="text-sm font-medium text-gray-800 pl-5">
          {field.value || "0"}
        </p>
      )}

      {field.type === "date" && (
        <p className="text-sm text-gray-800 pl-5">
          {field.value
            ? new Date(field.value as string).toLocaleDateString()
            : "—"}
        </p>
      )}

      {field.type === "user" && (
        <p className="text-sm text-gray-800 pl-5">
          {users.find(u => u.id === field.value)?.name || t("not_assigned")}
        </p>
      )}

      {field.type === "stars" && (
        <div className="flex gap-0.5 pl-5">
          {[1, 2, 3, 4, 5].map(star => (
            <StarIcon
              key={star}
              className={`w-3.5 h-3.5 ${
                star <= (field.value as number)
                  ? "fill-amber-400 text-amber-400"
                  : "text-gray-300"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export function TaskView({
  taskId,
  currentUserId,
  currentColumnName,
  boardName,
  onClose,
  onTaskUpdated,
  onEdit,
}: TaskViewProps) {
  const { t } = useTranslation("taskView");
  const [loading, setLoading] = useState(true);
  const [task, setTask] = useState<any>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [onClose]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [taskRes, usersRes] = await Promise.all([
          fetch(`/api/tasks/${taskId}`),
          fetch("/api/users"),
        ]);

        const taskJson = await taskRes.json();
        const usersJson = await usersRes.json();

        if (taskJson.success) {
          setTask(taskJson.data);
        } else {
          setError(taskJson.message || t("load_task_error"));
        }

        if (usersJson.success) {
          setUsers(usersJson.data);
        }
      } catch (e) {
        console.error(t("load_error_detail"), e);
        setError(t("network_error"));
      } finally {
        setLoading(false);
      }
    })();
  }, [taskId, t]);

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="flex flex-col items-center space-y-4">
            <div className="w-10 h-10 border-3 border-gray-800 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-gray-600 text-sm">{t("loading_task")}</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !task) {
    return (
      <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md">
          <p className="text-red-600 mb-4 text-sm">
            {t("error_label")}: {error || t("task_not_found")}
          </p>
          <button
            onClick={onClose}
            className="w-full px-4 py-2 bg-gray-900 text-white rounded-xl hover:bg-gray-800 transition-colors text-sm font-medium"
          >
            {t("close_button")}
          </button>
        </div>
      </div>
    );
  }

  const assignee = users.find(user => user.id === task.assigneeId);
  const creator =
    users.find(user => user.id === task.createdBy) || task.creator || null;
  const creatorName =
    (creator &&
      (typeof creator === "object" ? creator.name || creator?.id : creator)) ||
    task.createdBy ||
    t("unknown");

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

  const getPriorityColor = (priority: TaskPriority) => {
    switch (priority) {
      case TaskPriority.URGENT:
        return "text-red-700 bg-red-50 border-red-200";
      case TaskPriority.HIGH:
        return "text-orange-700 bg-orange-50 border-orange-200";
      case TaskPriority.MEDIUM:
        return "text-amber-700 bg-amber-50 border-amber-200";
      case TaskPriority.LOW:
        return "text-emerald-700 bg-emerald-50 border-emerald-200";
      default:
        return "text-gray-700 bg-gray-50 border-gray-200";
    }
  };

  const taskTags = (() => {
    if (!task.tags) return [];
    if (Array.isArray(task.tags)) return task.tags.map(String);
    if (typeof task.tags === "string") {
      try {
        const parsed = JSON.parse(task.tags);
        if (Array.isArray(parsed)) return parsed.map(String);
        return [String(parsed)].filter(Boolean);
      } catch {
        return task.tags
          .split(",")
          .map((t: string) => t.trim())
          .filter(Boolean);
      }
    }
    return [];
  })();

  const customFields: CustomField[] = (() => {
    if (!task.customFields) return [];
    if (Array.isArray(task.customFields)) return task.customFields;
    if (typeof task.customFields === "string") {
      try {
        const parsed = JSON.parse(task.customFields);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  })();

  const daysUntilDeadline = task.dueDate
    ? Math.ceil(
        (new Date(task.dueDate).getTime() - new Date().getTime()) /
          (1000 * 60 * 60 * 24)
      )
    : null;

  return (
    <div
      className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      draggable={false}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl h-[92vh] flex flex-col"
        draggable={false}
      >
        {/* Шапка */}
        <div className="flex justify-between items-start px-6 py-5 border-b border-gray-100 flex-shrink-0">
          <h2 className="text-xl font-semibold text-gray-900 truncate pr-4 leading-tight">
            {task.title}
          </h2>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={onEdit}
              className="px-3 py-1.5 flex items-center gap-1.5 text-xs font-medium text-gray-700 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors border border-gray-200"
            >
              <PencilIcon className="w-3.5 h-3.5" />
              <span>{t("edit_button")}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-xl transition-colors"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Контент - Bento Grid */}
        <div className="flex-1 overflow-hidden p-5">
          <div className="grid grid-cols-12 grid-rows-6 gap-4 h-full">
            {/* Описание - большой блок слева */}
            <div className="col-span-7 row-span-6 bg-gray-50 rounded-xl border border-gray-200 overflow-hidden flex flex-col">
              <div className="px-4 py-3 border-b border-gray-200 bg-white">
                <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wide flex items-center gap-2">
                  <DocumentTextIcon className="w-4 h-4" />
                  <span>{t("description_title")}</span>
                </h3>
              </div>
              <div className="flex-1 overflow-y-auto p-4">
                <DisplayRichText
                  content={task.description || t("no_description")}
                />

                {/* Файлы */}
                <div className="mt-4">
                  <h4 className="font-medium text-xs text-gray-600 mb-2 uppercase">
                    {t("files_title")}
                  </h4>
                  <TaskMaterials
                    taskId={task.id}
                    currentUserId={currentUserId?.id}
                  />
                </div>

                {/* Теги */}
                {taskTags.length > 0 && (
                  <div className="mt-5 pt-5 border-t border-gray-200">
                    <div className="flex items-center gap-2 mb-2">
                      <TagIcon className="w-3.5 h-3.5 text-gray-500" />
                      <span className="text-xs font-semibold text-gray-600 uppercase">
                        {t("tags_title")}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {taskTags.map(tag => (
                        <span
                          key={tag}
                          className="px-2.5 py-1 bg-white text-gray-700 text-xs font-medium rounded-lg border border-gray-200"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Кастомные поля */}
                {customFields.length > 0 && (
                  <div className="mt-5 pt-5 border-t border-gray-200 space-y-3">
                    <div className="flex items-center gap-2 mb-2">
                      <ClipboardDocumentCheckIcon className="w-3.5 h-3.5 text-gray-500" />
                      <span className="text-xs font-semibold text-gray-600 uppercase">
                        {t("custom_fields_title")}
                      </span>
                    </div>
                    {customFields.map(field =>
                      renderCustomField(field, users, t)
                    )}
                  </div>
                )}

                {/* ========== Чат (новый блок) ========== */}
                <div className="mt-5 pt-5 border-t border-gray-200">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-semibold text-gray-600 uppercase">
                      {t("chat_title") || "Чат"}
                    </span>
                  </div>
                  <div className="h-64">
                    <TaskChat taskId={task.id} />
                  </div>
                </div>
                {/* ====================================== */}
              </div>
            </div>

            {/* Статус и Доска */}
            <div className="col-span-5 row-span-1 bg-gray-50 rounded-xl border border-gray-200 p-4 flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-1.5 mb-1">
                  <ClipboardDocumentCheckIcon className="w-3.5 h-3.5 text-gray-400" />
                  <span className="text-xs font-medium text-gray-500 uppercase">
                    {t("status_label")}
                  </span>
                </div>
                <span className="inline-flex px-2.5 py-1 text-xs font-medium rounded-lg bg-white text-gray-800 border border-gray-200">
                  {currentColumnName}
                </span>
              </div>
              <div className="flex-1 text-right">
                <div className="flex items-center gap-1.5 mb-1 justify-end">
                  <span className="text-xs font-medium text-gray-500 uppercase">
                    {t("board_label")}
                  </span>
                  <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5 text-gray-400" />
                </div>
                <p className="text-sm font-medium text-gray-800">{boardName}</p>
              </div>
            </div>

            {/* Исполнитель и Приоритет */}
            <div className="col-span-5 row-span-1 grid grid-cols-2 gap-4">
              <div className="bg-gray-50 rounded-xl border border-gray-200 p-4">
                <div className="flex items-center gap-1.5 mb-2">
                  <UserIcon className="w-3.5 h-3.5 text-gray-400" />
                  <span className="text-xs font-medium text-gray-500 uppercase">
                    {t("assignee_label")}
                  </span>
                </div>
                <p className="text-sm font-medium text-gray-800 truncate">
                  {assignee ? assignee.name : t("not_assigned")}
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl border border-gray-200 p-4">
                <div className="flex items-center gap-1.5 mb-2">
                  <FlagIcon className="w-3.5 h-3.5 text-gray-400" />
                  <span className="text-xs font-medium text-gray-500 uppercase">
                    {t("priority_label")}
                  </span>
                </div>
                <span
                  className={`inline-flex px-2.5 py-1 text-xs font-medium rounded-lg border ${getPriorityColor(
                    task.priority
                  )}`}
                >
                  {getPriorityLabel(task.priority)}
                </span>
              </div>
            </div>

            {/* Дедлайн и Оценка */}
            <div className="col-span-5 row-span-1 grid grid-cols-2 gap-4">
              <div className="bg-gray-50 rounded-xl border border-gray-200 p-4">
                <div className="flex items-center gap-1.5 mb-2">
                  <CalendarIcon className="w-3.5 h-3.5 text-gray-400" />
                  <span className="text-xs font-medium text-gray-500 uppercase">
                    {t("due_date_label")}
                  </span>
                </div>
                <p
                  className={`text-sm font-medium ${
                    task.dueDate && new Date(task.dueDate) < new Date()
                      ? "text-red-600"
                      : "text-gray-800"
                  }`}
                >
                  {task.dueDate
                    ? new Date(task.dueDate).toLocaleDateString()
                    : "—"}
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl border border-gray-200 p-4">
                <div className="flex items-center gap-1.5 mb-2">
                  <ClockIcon className="w-3.5 h-3.5 text-gray-400" />
                  <span className="text-xs font-medium text-gray-500 uppercase">
                    {t("estimate_label")}
                  </span>
                </div>
                <p className="text-sm font-medium text-gray-800">
                  {task.estimatedHours
                    ? `${task.estimatedHours} ${t("hours_short")}`
                    : "—"}
                  {task.actualHours && (
                    <span className="text-gray-500">
                      {" "}
                      / {task.actualHours} {t("hours_short")}
                    </span>
                  )}
                </p>
              </div>
            </div>

            {/* Сложность */}
            {typeof task.complexity === "number" && task.complexity > 0 && (
              <div className="col-span-5 row-span-1 bg-gray-50 rounded-xl border border-gray-200 p-4">
                <div className="flex items-center gap-1.5 mb-2">
                  <StarIcon className="w-3.5 h-3.5 text-gray-400" />
                  <span className="text-xs font-medium text-gray-500 uppercase">
                    {t("complexity_label")}
                  </span>
                </div>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map(star => (
                    <StarIcon
                      key={star}
                      className={`w-4 h-4 ${
                        star <= task.complexity
                          ? "fill-amber-400 text-amber-400"
                          : "text-gray-300"
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Прогресс времени */}
            {task.dueDate && task.createdAt && (
              <div className="col-span-5 row-span-2 bg-gray-50 rounded-xl border border-gray-200 p-4 flex flex-col">
                <div className="flex items-center gap-2 mb-3">
                  <ChartBarIcon className="w-4 h-4 text-gray-500" />
                  <span className="text-xs font-semibold text-gray-600 uppercase">
                    {t("progress_title")}
                  </span>
                </div>
                <div className="flex-1 flex flex-col justify-center">
                  <TimeProgressBar
                    createdAt={task.createdAt}
                    dueDate={task.dueDate}
                    variant="full"
                    showLabel={true}
                  />

                  {/* Статистические карточки */}
                  <div className="grid grid-cols-3 gap-2 mt-4">
                    <div className="bg-white rounded-lg p-2.5 border border-gray-200 text-center">
                      <div className="text-xs text-gray-500 mb-1">
                        {t("assignees_count")}
                      </div>
                      <div className="text-lg font-bold text-gray-900">
                        {assignee ? 1 : 0}
                      </div>
                    </div>
                    <div className="bg-white rounded-lg p-2.5 border border-gray-200 text-center">
                      <div className="text-xs text-gray-500 mb-1">
                        {t("days_until_deadline")}
                      </div>
                      <div className="text-base font-bold">
                        {daysUntilDeadline !== null ? (
                          daysUntilDeadline > 0 ? (
                            <span className="text-emerald-600">
                              {daysUntilDeadline} {t("days_short")}
                            </span>
                          ) : daysUntilDeadline === 0 ? (
                            <span className="text-amber-600">{t("today")}</span>
                          ) : (
                            <span className="text-red-600">{t("overdue")}</span>
                          )
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </div>
                    </div>
                    <div className="bg-white rounded-lg p-2.5 border border-gray-200 text-center">
                      <div className="text-xs text-gray-500 mb-1">
                        {t("estimate_label")}
                      </div>
                      <div className="text-lg font-bold text-gray-900">
                        {task.estimatedHours || "—"}
                        {task.estimatedHours && (
                          <span className="text-xs ml-0.5">
                            {t("hours_short")}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* История изменений */}
            <div className="col-span-5 row-span-2 bg-gray-50 rounded-xl border border-gray-200 p-4 overflow-y-auto">
              <h4 className="text-xs font-semibold text-gray-600 uppercase mb-3 flex items-center gap-2">
                <ClockIcon className="w-4 h-4" />
                {t("change_history_title")}
              </h4>
              <div className="space-y-3">
                <div className="flex items-start gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center flex-shrink-0 border border-emerald-200">
                    <UserIcon className="w-3.5 h-3.5 text-emerald-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-gray-900">
                      {t("created_by")}
                    </p>
                    <p className="text-xs text-gray-600 truncate">
                      {creatorName}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {task.createdAt
                        ? new Date(task.createdAt).toLocaleString()
                        : "—"}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0 border border-blue-200">
                    <PencilIcon className="w-3.5 h-3.5 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-gray-900">
                      {t("updated_by")}
                    </p>
                    <p className="text-xs text-gray-600 truncate">
                      {task.lastEditor?.name || "—"}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {task.updatedAt
                        ? new Date(task.updatedAt).toLocaleString()
                        : "—"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
