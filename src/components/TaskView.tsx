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
        className="prose max-w-none text-gray-700 leading-relaxed"
        dangerouslySetInnerHTML={{ __html: content }}
      />
    );
  }
  return (
    <p className="whitespace-pre-wrap text-gray-700 leading-relaxed">
      {content || "—"}
    </p>
  );
};

const renderCustomField = (field: CustomField, users: User[]) => {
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
        <Icon className="w-4 h-4 text-gray-400" />
        <span className="text-xs font-medium text-gray-600">{field.label}</span>
      </div>

      {field.type === "text" && (
        <p className="text-sm text-gray-900 pl-6">{field.value || "—"}</p>
      )}

      {field.type === "textarea" && (
        <p className="text-sm text-gray-900 pl-6 whitespace-pre-wrap">
          {field.value || "—"}
        </p>
      )}

      {field.type === "number" && (
        <p className="text-sm font-medium text-gray-900 pl-6">
          {field.value || "0"}
        </p>
      )}

      {field.type === "date" && (
        <p className="text-sm text-gray-900 pl-6">
          {field.value
            ? new Date(field.value as string).toLocaleDateString("ru-RU")
            : "—"}
        </p>
      )}

      {field.type === "user" && (
        <p className="text-sm text-gray-900 pl-6">
          {users.find(u => u.id === field.value)?.name || "Не назначен"}
        </p>
      )}

      {field.type === "stars" && (
        <div className="flex gap-0.5 pl-6">
          {[1, 2, 3, 4, 5].map(star => (
            <StarIcon
              key={star}
              className={`w-4 h-4 ${
                star <= (field.value as number)
                  ? "fill-yellow-400 text-yellow-400"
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
          setError(taskJson.message || "Не удалось загрузить данные задачи.");
        }

        if (usersJson.success) {
          setUsers(usersJson.data);
        }
      } catch (e) {
        console.error("Ошибка загрузки:", e);
        setError("Ошибка сети при загрузке данных.");
      } finally {
        setLoading(false);
      }
    })();
  }, [taskId]);

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg shadow-xl p-8">
          <div className="flex flex-col items-center space-y-4">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-gray-600">Загрузка задачи...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !task) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg shadow-xl p-8 max-w-md">
          <p className="text-red-600 mb-4">
            Ошибка: {error || "Задача не найдена"}
          </p>
          <button
            onClick={onClose}
            className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Закрыть
          </button>
        </div>
      </div>
    );
  }

  // assignee — оставляем как было
  const assignee = users.find(user => user.id === task.assigneeId);

  // creator: используем scalar createdBy или relation creator (fallback)
  const creator =
    users.find(user => user.id === task.createdBy) || task.creator || null;

  // удобная строка для вывода (позволяет использовать имя из users, relation или id)
  const creatorName =
    (creator &&
      (typeof creator === "object" ? creator.name || creator?.id : creator)) ||
    task.createdBy ||
    "Неизвестно";

  const getPriorityLabel = (priority: TaskPriority) => {
    switch (priority) {
      case TaskPriority.URGENT:
        return "Срочный";
      case TaskPriority.HIGH:
        return "Высокий";
      case TaskPriority.MEDIUM:
        return "Средний";
      case TaskPriority.LOW:
        return "Низкий";
      default:
        return priority;
    }
  };

  const getPriorityColor = (priority: TaskPriority) => {
    switch (priority) {
      case TaskPriority.URGENT:
        return "text-red-700 bg-red-50";
      case TaskPriority.HIGH:
        return "text-orange-700 bg-orange-50";
      case TaskPriority.MEDIUM:
        return "text-yellow-700 bg-yellow-50";
      case TaskPriority.LOW:
        return "text-green-700 bg-green-50";
      default:
        return "text-gray-700 bg-gray-50";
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

  const timeProgress = task.progress || 0;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-7xl h-[90vh] flex flex-col">
        {/* Шапка */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-gray-200 flex-shrink-0">
          <h2 className="text-2xl font-bold text-gray-900 truncate pr-4">
            {task.title}
          </h2>
          <div className="flex items-center space-x-3 flex-shrink-0">
            <button
              onClick={onEdit}
              className="px-4 py-2 flex items-center space-x-2 text-sm font-medium text-blue-700 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
            >
              <PencilIcon className="w-4 h-4" />
              <span>Редактировать</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <XMarkIcon className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Контент - сетка 2x2 */}
        <div className="flex-1 overflow-hidden p-6">
          <div className="grid grid-cols-2 grid-rows-2 gap-6 h-full">
            {/* Левая верхняя: ОПИСАНИЕ (большой блок) */}
            <div className="row-span-2 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border border-blue-100 overflow-hidden flex flex-col">
              <div className="px-6 py-4 border-b border-blue-200 bg-white/50">
                <h3 className="text-sm font-semibold text-blue-900 uppercase tracking-wide flex items-center space-x-2">
                  <DocumentTextIcon className="w-5 h-5" />
                  <span>Описание</span>
                </h3>
              </div>
              <div className="flex-1 overflow-y-auto p-6">
                <DisplayRichText
                  content={task.description || "Описание отсутствует."}
                />

                {/* Теги внизу описания */}
                {taskTags.length > 0 && (
                  <div className="mt-6 pt-6 border-t border-blue-200">
                    <div className="flex items-center gap-2 mb-3">
                      <TagIcon className="w-4 h-4 text-blue-600" />
                      <span className="text-xs font-semibold text-blue-900 uppercase">
                        Теги
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {taskTags.map(tag => (
                        <span
                          key={tag}
                          className="px-3 py-1 bg-white text-blue-700 text-xs font-medium rounded-full border border-blue-200"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Кастомные поля */}
                {customFields.length > 0 && (
                  <div className="mt-6 pt-6 border-t border-blue-200 space-y-4">
                    <div className="flex items-center gap-2 mb-3">
                      <ClipboardDocumentCheckIcon className="w-4 h-4 text-blue-600" />
                      <span className="text-xs font-semibold text-blue-900 uppercase">
                        Дополнительные поля
                      </span>
                    </div>
                    {customFields.map(field => renderCustomField(field, users))}
                  </div>
                )}
              </div>
            </div>

            {/* Правая верхняя: ОСНОВНЫЕ ПАРАМЕТРЫ */}
            <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl border border-purple-100 overflow-hidden flex flex-col">
              <div className="px-6 py-4 border-b border-purple-200 bg-white/50">
                <h3 className="text-sm font-semibold text-purple-900 uppercase tracking-wide">
                  Основные параметры
                </h3>
              </div>
              <div className="flex-1 overflow-y-auto p-6">
                <div className="space-y-4">
                  {/* Статус и Доска */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center gap-1.5 mb-2">
                        <ClipboardDocumentCheckIcon className="w-4 h-4 text-gray-400" />
                        <span className="text-xs font-medium text-gray-500 uppercase">
                          Статус
                        </span>
                      </div>
                      <span className="inline-flex px-3 py-1 text-sm font-medium rounded-full bg-indigo-100 text-indigo-800">
                        {currentColumnName}
                      </span>
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 mb-2">
                        <ArrowTopRightOnSquareIcon className="w-4 h-4 text-gray-400" />
                        <span className="text-xs font-medium text-gray-500 uppercase">
                          Доска
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-gray-900">
                        {boardName}
                      </p>
                    </div>
                  </div>

                  <hr className="border-purple-200" />

                  {/* Исполнитель и Приоритет */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center gap-1.5 mb-2">
                        <UserIcon className="w-4 h-4 text-gray-400" />
                        <span className="text-xs font-medium text-gray-500 uppercase">
                          Исполнитель
                        </span>
                      </div>
                      <p className="text-sm font-medium text-gray-900">
                        {assignee ? assignee.name : "Не назначен"}
                      </p>
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 mb-2">
                        <FlagIcon className="w-4 h-4 text-gray-400" />
                        <span className="text-xs font-medium text-gray-500 uppercase">
                          Приоритет
                        </span>
                      </div>
                      <span
                        className={`inline-flex px-3 py-1 text-sm font-medium rounded-full ${getPriorityColor(
                          task.priority
                        )}`}
                      >
                        {getPriorityLabel(task.priority)}
                      </span>
                    </div>
                  </div>

                  <hr className="border-purple-200" />

                  {/* Срок и Оценка */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center gap-1.5 mb-2">
                        <CalendarIcon className="w-4 h-4 text-gray-400" />
                        <span className="text-xs font-medium text-gray-500 uppercase">
                          Дедлайн
                        </span>
                      </div>
                      <p
                        className={`text-sm font-medium ${
                          task.dueDate && new Date(task.dueDate) < new Date()
                            ? "text-red-600"
                            : "text-gray-900"
                        }`}
                      >
                        {task.dueDate
                          ? new Date(task.dueDate).toLocaleDateString("ru-RU")
                          : "—"}
                      </p>
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 mb-2">
                        <ClockIcon className="w-4 h-4 text-gray-400" />
                        <span className="text-xs font-medium text-gray-500 uppercase">
                          Оценка
                        </span>
                      </div>
                      <p className="text-sm font-medium text-gray-900">
                        {task.estimatedHours ? `${task.estimatedHours} ч` : "—"}
                        {task.actualHours && (
                          <span className="text-gray-500">
                            {" "}
                            / {task.actualHours} ч
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Сложность */}
                  {typeof task.complexity === "number" &&
                    task.complexity > 0 && (
                      <>
                        <hr className="border-purple-200" />
                        <div>
                          <div className="flex items-center gap-1.5 mb-2">
                            <StarIcon className="w-4 h-4 text-gray-400" />
                            <span className="text-xs font-medium text-gray-500 uppercase">
                              Сложность
                            </span>
                          </div>
                          <div className="flex gap-1">
                            {[1, 2, 3, 4, 5].map(star => (
                              <StarIcon
                                key={star}
                                className={`w-5 h-5 ${
                                  star <= task.complexity
                                    ? "fill-yellow-400 text-yellow-400"
                                    : "text-gray-300"
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                      </>
                    )}
                </div>
              </div>
            </div>

            {/* Правая нижняя: СТАТИСТИКА И МЕТРИКИ */}
            <div className="bg-gradient-to-br from-gray-50 to-slate-100 rounded-xl border border-gray-200 overflow-hidden flex flex-col">
              <div className="px-6 py-4 border-b border-gray-200 bg-white/50">
                <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide flex items-center gap-2">
                  <ChartBarIcon className="w-5 h-5" />
                  <span>Статистика</span>
                </h3>
              </div>
              <div className="flex-1 overflow-y-auto p-6">
                <div className="grid grid-cols-3 gap-3 mb-6">
                  <div className="bg-white rounded-lg p-3 border border-gray-200 text-center">
                    <UserIcon className="w-5 h-5 text-blue-500 mx-auto mb-1" />
                    <div className="text-xs text-gray-500 mb-1">
                      Исполнителей
                    </div>
                    <div className="text-2xl font-bold text-gray-900">
                      {assignee ? 1 : 0}
                    </div>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-gray-200 text-center">
                    <CalendarIcon className="w-5 h-5 text-green-500 mx-auto mb-1" />
                    <div className="text-xs text-gray-500 mb-1">
                      До дедлайна
                    </div>
                    <div className="text-xl font-bold">
                      {daysUntilDeadline !== null ? (
                        daysUntilDeadline > 0 ? (
                          <span className="text-green-600">
                            {daysUntilDeadline} дн.
                          </span>
                        ) : daysUntilDeadline === 0 ? (
                          <span className="text-orange-600">Сегодня</span>
                        ) : (
                          <span className="text-red-600">Просрочено</span>
                        )
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </div>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-gray-200 text-center">
                    <ClockIcon className="w-5 h-5 text-purple-500 mx-auto mb-1" />
                    <div className="text-xs text-gray-500 mb-1">Оценка</div>
                    <div className="text-2xl font-bold text-gray-900">
                      {task.estimatedHours || "—"}
                      {task.estimatedHours && (
                        <span className="text-sm ml-0.5">ч</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Прогресс времени */}
                {task.dueDate && typeof timeProgress === "number" && (
                  <div className="bg-white rounded-lg p-4 border border-gray-200">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-gray-600">
                        Прогресс времени
                      </span>
                      <span className="text-sm font-bold text-gray-900">
                        {Math.round(timeProgress)}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          timeProgress < 50
                            ? "bg-green-500"
                            : timeProgress < 80
                            ? "bg-yellow-500"
                            : "bg-red-500"
                        }`}
                        style={{ width: `${Math.min(100, timeProgress)}%` }}
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      Часть времени до дедлайна, которая уже прошла
                    </p>
                  </div>
                )}

                {/* История изменений */}
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <h4 className="text-xs font-semibold text-gray-900 uppercase mb-4">
                    История изменений
                  </h4>
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                        <UserIcon className="w-4 h-4 text-green-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">
                          Создал
                        </p>
                        <p className="text-sm text-gray-600">{creatorName}</p>
                        <p className="text-xs text-gray-400">
                          {task.createdAt
                            ? new Date(task.createdAt).toLocaleString("ru-RU")
                            : "—"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                        <PencilIcon className="w-4 h-4 text-blue-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">
                          Обновлено
                        </p>
                        <p className="text-sm text-gray-600">
                          {task.lastEditor?.name || "—"}
                        </p>
                        <p className="text-xs text-gray-400">
                          {task.updatedAt
                            ? new Date(task.updatedAt).toLocaleString("ru-RU")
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
      </div>
    </div>
  );
}
