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
  StarIcon,
  ChartBarIcon,
  ChevronDownIcon,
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
        className="prose max-w-none text-gray-800 dark:text-gray-200 leading-relaxed text-sm"
        dangerouslySetInnerHTML={{ __html: content }}
      />
    );
  }
  return (
    <p className="whitespace-pre-wrap text-gray-800 dark:text-gray-200 leading-relaxed text-sm">
      {content || "—"}
    </p>
  );
};

const renderCustomField = (field: CustomField, users: User[], t: any) => {
  const iconMap: Record<string, any> = {
    text: DocumentTextIcon,
    textarea: DocumentTextIcon,
    number: "#",
    date: CalendarIcon,
    user: UserIcon,
    stars: StarIcon,
  };

  const Icon = iconMap[field.type] || DocumentTextIcon;

  return (
    <div key={field.id} className="space-y-1">
      <div className="flex items-center gap-2">
        <Icon className="w-3.5 h-3.5 text-gray-400" />
        <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
          {field.label}
        </span>
      </div>

      {field.type === "text" && (
        <p className="text-sm text-gray-800 dark:text-gray-200 pl-5">
          {field.value || "—"}
        </p>
      )}

      {field.type === "textarea" && (
        <p className="text-sm text-gray-800 dark:text-gray-200 pl-5 whitespace-pre-wrap">
          {field.value || "—"}
        </p>
      )}

      {field.type === "number" && (
        <p className="text-sm font-medium text-gray-800 dark:text-gray-200 pl-5">
          {field.value || "0"}
        </p>
      )}

      {field.type === "date" && (
        <p className="text-sm text-gray-800 dark:text-gray-200 pl-5">
          {field.value
            ? new Date(field.value as string).toLocaleDateString()
            : "—"}
        </p>
      )}

      {field.type === "user" && (
        <p className="text-sm text-gray-800 dark:text-gray-200 pl-5">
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
                  : "text-gray-300 dark:text-gray-600"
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
  const [isDescriptionCollapsed, setIsDescriptionCollapsed] = useState(false);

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
        <div className="bg-white dark:bg-[#313947] rounded-2xl shadow-xl p-8">
          <div className="flex flex-col items-center space-y-4">
            <div className="w-10 h-10 border-3 border-gray-800 dark:border-gray-300 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-gray-600 dark:text-gray-300 text-sm">
              {t("loading_task")}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !task) {
    return (
      <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
        <div className="bg-white dark:bg-[#313947] rounded-2xl shadow-xl p-8 max-w-md">
          <p className="text-red-600 dark:text-red-400 mb-4 text-sm">
            {t("error_label")}: {error || t("task_not_found")}
          </p>
          <button
            onClick={onClose}
            className="w-full px-4 py-2 bg-gray-900 dark:bg-gray-700 text-white rounded-xl hover:bg-gray-800 dark:hover:bg-gray-600 transition-colors text-sm font-medium"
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
        return "text-red-700 bg-red-50 border-red-200 dark:text-red-400 dark:bg-red-950 dark:border-red-800";
      case TaskPriority.HIGH:
        return "text-orange-700 bg-orange-50 border-orange-200 dark:text-orange-400 dark:bg-orange-950 dark:border-orange-800";
      case TaskPriority.MEDIUM:
        return "text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-950 dark:border-amber-800";
      case TaskPriority.LOW:
        return "text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-950 dark:border-emerald-800";
      default:
        return "text-gray-700 bg-[#FCFCFC] border-gray-200 dark:text-gray-300 dark:bg-gray-700 dark:border-gray-600";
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

  const hasDescription = task.description && task.description.trim() !== "";

  return (
    <div
      className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      draggable={false}
    >
      <div
        className="bg-white dark:bg-[#313947] rounded-2xl shadow-2xl w-full max-w-7xl h-[95vh] flex flex-col"
        draggable={false}
      >
        {/* Заголовок */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-gray-200 dark:border-gray-600 flex-shrink-0">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 truncate">
              {task.title}
            </h2>
            {typeof task.complexity === "number" && task.complexity > 0 && (
              <div className="flex items-center gap-1.5 bg-amber-50 dark:bg-amber-950 px-2.5 py-1 rounded-lg border border-amber-200 dark:border-amber-800 flex-shrink-0">
                <StarIcon className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                <span className="text-sm font-semibold text-amber-700 dark:text-amber-400">
                  {task.complexity}/5
                </span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 flex-shrink-0 ml-4">
            <button
              onClick={onEdit}
              className="px-4 py-2 flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-[#FCFCFC] dark:bg-gray-700 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors border-gray-100 dark:border-gray-600 border-[1.5px]"
            >
              <PencilIcon className="w-4 h-4" />
              <span>{t("edit_button")}</span>
            </button>
            <button onClick={onClose} className="btn-danger transition-colors">
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Основной контент */}
        <div className="flex-1 overflow-hidden flex">
          {/* Левая часть - контент */}
          <div className="flex-1 overflow-y-auto p-6 pr-4">
            {/* Описание */}
            <div className="mb-4">
              <div
                className={`
                bg-[#FCFCFC] dark:bg-gray-700 rounded-xl border-gray-100 dark:border-gray-600 border-[1.5px] p-3
                ${
                  hasDescription
                    ? isDescriptionCollapsed
                      ? "h-auto"
                      : "max-h-[800px]"
                    : "min-h-[100px]"
                }
                ${
                  hasDescription && !isDescriptionCollapsed
                    ? "overflow-y-auto"
                    : "overflow-hidden"
                }
              `}
              >
                <div className="pb-1 flex items-center gap-2 mb-3">
                  <button
                    onClick={() =>
                      setIsDescriptionCollapsed(!isDescriptionCollapsed)
                    }
                    className="flex items-center gap-2 hover:opacity-80 transition-opacity"
                    title={
                      isDescriptionCollapsed
                        ? t("expand_description")
                        : t("collapse_description")
                    }
                  >
                    <DocumentTextIcon className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide">
                      {t("description_title")}
                    </h3>
                    <ChevronDownIcon
                      className={`w-4 h-4 text-gray-600 dark:text-gray-400 transition-transform duration-200 ${
                        isDescriptionCollapsed ? "rotate-0" : "rotate-180"
                      }`}
                    />
                  </button>
                </div>

                {!hasDescription ? (
                  <p className="text-gray-500 dark:text-gray-400 text-sm italic p-2">
                    {t("no_description")}
                  </p>
                ) : !isDescriptionCollapsed ? (
                  <DisplayRichText content={task.description} />
                ) : (
                  <p className="text-gray-500 dark:text-gray-400 text-sm italic p-2">
                    {t("description_collapsed")}
                  </p>
                )}
              </div>
            </div>

            {/* Файлы и Теги в одном ряду */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              {/* Файлы - 2/3 ширины */}
              <div className="col-span-2">
                <div className="bg-[#FCFCFC] dark:bg-gray-700 rounded-xl border-gray-100 dark:border-gray-600 border-[1.5px] p-3 h-full">
                  <div className="flex items-center gap-2 mb-3">
                    <DocumentTextIcon className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide">
                      {t("files_title")}
                    </h4>
                  </div>
                  <div className="max-h-[260px] overflow-y-auto">
                    <TaskMaterials
                      taskId={task.id}
                      currentUserId={currentUserId?.id}
                    />
                  </div>
                </div>
              </div>

              {/* Теги - 1/3 ширины */}
              <div className="col-span-1">
                <div className="bg-[#FCFCFC] dark:bg-gray-700 rounded-xl border-gray-100 dark:border-gray-600 border-[1.5px] p-3 h-full">
                  <div className="pb-1 flex items-center gap-2 mb-3">
                    <TagIcon className="w-5 h-5 text-gray-900 dark:text-gray-100" />
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide">
                      {t("tags_title")}
                    </h4>
                  </div>
                  <div className="max-h-[260px] overflow-y-auto">
                    {taskTags.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {taskTags.map(tag => (
                          <span
                            key={tag}
                            className="px-2 py-1 bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-200 text-sm font-medium rounded-md border-gray-100 dark:border-gray-500 border-[1.5px] hover:border-gray-300  transition-colors"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-500 dark:text-gray-400 text-sm italic p-2">
                        {t("no_tags_placeholder")}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Информация о задаче и История изменений в одном ряду */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              {/* Информация о задаче */}
              <div>
                <div className="bg-[#FCFCFC] dark:bg-gray-700 rounded-xl border-gray-100 dark:border-gray-600 border-[1.5px] p-3">
                  <div className="pb-1 flex items-center gap-2 mb-3">
                    <FlagIcon className="w-5 h-5 text-gray-900 dark:text-gray-100" />
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide">
                      {t("task_information") || "Информация о задаче"}
                    </h4>
                  </div>
                  <div className="grid grid-cols-[120px_1fr] gap-x-4 gap-y-1.5 text-sm">
                    <div className="text-gray-600 dark:text-gray-300 text-base font-semibold">
                      {t("assignee_label")}:
                    </div>
                    <div className="text-gray-900 dark:text-gray-100 font-medium">
                      <span className="inline-flex px-2.5 py-1 rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-[#313947]">
                        {assignee ? assignee.name : t("not_assigned")}
                      </span>
                    </div>

                    <div className="text-gray-600 dark:text-gray-300 text-base font-bold">
                      {t("priority_label")}:
                    </div>
                    <div>
                      <span
                        className={`inline-flex px-2.5 py-1 text-xs font-semibold rounded-lg border ${getPriorityColor(
                          task.priority
                        )}`}
                      >
                        {getPriorityLabel(task.priority)}
                      </span>
                    </div>

                    <div className="text-gray-600 dark:text-gray-300 text-base font-bold">
                      {t("due_date_label")}:
                    </div>
                    <div
                      className={`font-medium ${
                        task.dueDate && new Date(task.dueDate) < new Date()
                          ? "text-red-600 dark:text-red-400"
                          : "text-gray-900 dark:text-gray-100"
                      }`}
                    >
                      <span className="inline-flex px-2.5 py-1 rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-[#313947]">
                        {task.dueDate
                          ? new Date(task.dueDate).toLocaleDateString()
                          : "—"}
                      </span>
                    </div>

                    <div className="text-gray-600 dark:text-gray-300 text-base font-bold">
                      {t("estimate_label")}:
                    </div>
                    <div className="text-gray-900 dark:text-gray-100 font-medium">
                      <span className="inline-flex px-2.5 py-1 rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-[#313947]">
                        {task.estimatedHours
                          ? `${task.estimatedHours} ${t("hours_short")}`
                          : "—"}
                      </span>
                      {task.actualHours && (
                        <span className="text-gray-500 dark:text-gray-400 ml-1">
                          / {task.actualHours} {t("hours_short")}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* История изменений */}
              <div>
                <div className="bg-[#FCFCFC] dark:bg-gray-700 rounded-xl border-gray-100 dark:border-gray-600 border-[1.5px] p-3">
                  <div className="pb-1 flex items-center gap-2 mb-3">
                    <ClockIcon className="w-5 h-5 text-gray-900 dark:text-gray-100" />
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide">
                      {t("change_history_title")}
                    </h4>
                  </div>
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-gray-200 dark:bg-gray-600 flex items-center justify-center flex-shrink-0 border border-gray-300 dark:border-gray-500">
                        <UserIcon className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {t("created_by")}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-300 truncate">
                          {creatorName}
                        </p>
                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                          {task.createdAt
                            ? new Date(task.createdAt).toLocaleString()
                            : "—"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-gray-200 dark:bg-gray-600 flex items-center justify-center flex-shrink-0 border border-gray-300 dark:border-gray-500">
                        <PencilIcon className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {t("updated_by")}
                        </p>
                        <p className="text-sm text-gray-600 dark:text-gray-300 truncate">
                          {task.lastEditor?.name || "—"}
                        </p>
                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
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

            {/* Прогресс */}
            {task.dueDate && task.createdAt && (
              <div className="mb-4">
                <div className="bg-[#FCFCFC] dark:bg-gray-700 rounded-xl border-gray-100 dark:border-gray-600 border-[1.5px] p-3">
                  <div className="flex items-center gap-2 mb-2 pb-1">
                    <ChartBarIcon className="w-5 h-5 text-gray-900 dark:text-gray-100" />
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide ">
                      {t("progress_title")}
                    </h4>
                  </div>
                  <TimeProgressBar
                    createdAt={task.createdAt}
                    dueDate={task.dueDate}
                    variant="full"
                    showLabel={false}
                  />

                  <div className="grid grid-cols-2 gap-3 mt-4">
                    <div className="bg-white dark:bg-[#313947] rounded-lg p-3 border-gray-100 dark:border-gray-600 border-[1.5px] text-center">
                      <div className="text-xs text-gray-500 dark:text-gray-400 mb-1 font-medium">
                        {t("assignees_count")}
                      </div>
                      <div className="text-xl font-bold text-gray-900 dark:text-gray-100">
                        {assignee ? 1 : 0}
                      </div>
                    </div>
                    <div className="bg-white dark:bg-[#313947] rounded-lg p-3 border-gray-100 dark:border-gray-600 border-[1.5px] text-center">
                      <div className="text-xs text-gray-500 dark:text-gray-400 mb-1 font-medium">
                        {t("days_until_deadline")}
                      </div>
                      <div className="text-xl font-bold">
                        {daysUntilDeadline !== null ? (
                          daysUntilDeadline > 0 ? (
                            <span className="text-emerald-600 dark:text-emerald-400">
                              {daysUntilDeadline}
                            </span>
                          ) : daysUntilDeadline === 0 ? (
                            <span className="text-amber-600 dark:text-amber-400">
                              {t("today")}
                            </span>
                          ) : (
                            <span className="text-red-600 dark:text-red-400">
                              {t("overdue")}
                            </span>
                          )
                        ) : (
                          <span className="text-gray-400 dark:text-gray-500">
                            —
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            {/* Кастомные поля */}
            {customFields.length > 0 && (
              <div className="mb-4">
                <div className="flex items-center gap-2 mb-3">
                  <DocumentTextIcon className="w-5 h-5 text-gray-600" />
                  <h4 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
                    {t("custom_fields_title")}
                  </h4>
                </div>
                <div className="bg-[#FCFCFC] rounded-xl border-gray-100 border-[1.5px] p-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {customFields.map(field =>
                      renderCustomField(field, users, t)
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Правая часть - чат */}
          <div className="w-80 flex flex-col border-l border-gray-200 flex-shrink-0">
            <div className="flex-1 overflow-hidden p-4">
              <TaskChat taskId={task.id} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
