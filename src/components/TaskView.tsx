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
} from "@heroicons/react/24/outline";

interface TaskViewProps {
  taskId: string;
  currentUserId: string;
  // НОВЫЕ ПРОПСЫ для отображения статуса/доски, которые вы запросили
  currentColumnName: string; // Имя текущей колонки/статуса
  boardName: string; // Имя доски
  // ---
  onClose: () => void;
  onTaskUpdated?: (updatedTask: Task) => void;
  onEdit: () => void; // Функция для открытия TaskEditModal изнутри просмотра
}

// Вспомогательный компонент для отображения описания (если оно в HTML)
const DisplayRichText = ({ content }: { content: string }) => {
  // Простая проверка на HTML для корректного отображения
  if (/<[a-z][\s\S]*>/i.test(content)) {
    return (
      <div
        className="prose max-w-none text-gray-700 leading-relaxed"
        dangerouslySetInnerHTML={{ __html: content }}
      />
    );
  }
  // Если это просто текст, отображаем с сохранением переносов строк
  return (
    <p className="whitespace-pre-wrap text-gray-700 leading-relaxed">
      {content || "—"}
    </p>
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

  // Логика закрытия по ESC (скопирована из TaskEditModal)
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [onClose]);

  // Логика загрузки задачи и пользователей (скопирована из TaskEditModal)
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
          const taskData = taskJson.data;
          setTask(taskData);
          if (onTaskUpdated) onTaskUpdated(taskData); // Обновляем родительскую карточку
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

  // Логика загрузки/ошибки
  if (loading) {
    return (
      <div className="task-modal-backdrop">
        <div className="task-modal-card task-modal-loading">
          <div className="task-modal-spinner"></div>
          <p className="task-modal-loading-text">Загрузка задачи...</p>
        </div>
      </div>
    );
  }

  if (error || !task) {
    return (
      <div className="task-modal-backdrop" role="alert" aria-live="assertive">
        <div className="task-modal-card task-modal-error">
          <p className="text-red-600">Ошибка: {error || "Задача не найдена"}</p>
          <button onClick={onClose} className="mt-4 task-btn task-btn-primary">
            Закрыть
          </button>
        </div>
      </div>
    );
  }

  const assignee = users.find(user => user.id === task.assigneeId);
  const creator = users.find(user => user.id === task.creatorId);

  const getPriorityLabel = (priority: TaskPriority) => {
    // Эта функция есть в TaskEditModal.tsx, используем её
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

  // Парсинг тегов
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

  return (
    <div className="task-modal-backdrop" role="dialog" aria-modal="true">
      {/* Увеличиваем ширину модального окна для размещения чата */}
      <div className="task-modal-card max-w-5xl w-full h-[90vh]">
        {/* Шапка */}
        <div className="flex justify-between items-center p-6 border-b border-gray-200">
          <h3 className="text-2xl font-bold text-gray-900 line-clamp-1">
            {task.title}
          </h3>
          <div className="flex items-center space-x-3">
            {/* Кнопка Редактировать */}
            <button
              onClick={onEdit}
              className="px-3 py-1.5 flex items-center space-x-2 text-sm font-medium text-blue-700 bg-blue-100 rounded-md hover:bg-blue-200 transition-colors"
              title="Редактировать задачу"
            >
              <PencilIcon className="w-4 h-4" />
              <span>Редактировать</span>
            </button>
            {/* Кнопка Закрыть */}
            <button
              aria-label="Закрыть"
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors p-1.5 rounded-full hover:bg-gray-100"
            >
              <XMarkIcon className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Контент: Двухколоночный макет */}
        <div className="flex p-6 overflow-hidden h-[calc(90vh-73px)]">
          {/* Левая колонка: Основные детали (70% ширины) */}
          <div className="w-8/12 pr-6 border-r border-gray-200 overflow-y-auto space-y-8">
            {/* Секция: Описание */}
            <section className="space-y-3">
              <h4 className="text-lg font-medium text-gray-800 flex items-center space-x-2">
                <DocumentTextIcon className="w-5 h-5 text-gray-500" />
                <span>Описание</span>
              </h4>
              <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 min-h-[100px]">
                <DisplayRichText
                  content={task.description || "Описание отсутствует."}
                />
              </div>
            </section>

            {/* Секция: Теги */}
            {taskTags.length > 0 && (
              <section className="space-y-3">
                <h4 className="text-lg font-medium text-gray-800 flex items-center space-x-2">
                  <TagIcon className="w-5 h-5 text-gray-500" />
                  <span>Теги</span>
                </h4>
                <div className="flex flex-wrap gap-2">
                  {taskTags.map(tag => (
                    <span
                      key={tag}
                      className="px-3 py-1 bg-blue-100 text-blue-700 text-sm font-medium rounded-full"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* Секция: Метаданные (История) */}
            <section className="space-y-3 pt-4 border-t border-gray-200">
              <h4 className="text-lg font-medium text-gray-800">
                История изменений
              </h4>
              <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
                {/* Создатель */}
                <div>
                  <p className="font-medium text-gray-800 mb-1">Создал</p>
                  <p className="flex items-center space-x-1">
                    <UserIcon className="w-4 h-4 text-gray-400" />
                    <span>{creator?.name || "Неизвестно"}</span>
                  </p>
                  <p className="text-xs text-gray-500">
                    {task.createdAt
                      ? new Date(task.createdAt).toLocaleString("ru-RU")
                      : "—"}
                  </p>
                </div>
                {/* Последнее изменение */}
                <div>
                  <p className="font-medium text-gray-800 mb-1">Обновлено</p>
                  <p className="flex items-center space-x-1">
                    <PencilIcon className="w-4 h-4 text-gray-400" />
                    <span>{task.lastEditor?.name || "—"}</span>
                  </p>
                  <p className="text-xs text-gray-500">
                    {task.updatedAt
                      ? new Date(task.updatedAt).toLocaleString("ru-RU")
                      : "—"}
                  </p>
                </div>
              </div>
            </section>
          </div>

          {/* Правая колонка: Чат и боковая информация (30% ширины) */}
          <aside className="w-4/12 pl-6 flex flex-col overflow-y-auto">
            {/* Секция: Основные атрибуты и Статус */}
            <section className="p-4 bg-white rounded-lg border border-gray-200 space-y-4 mb-6 flex-shrink-0">
              {/* Статус (Колонка) */}
              <div>
                <p className="text-xs font-medium text-gray-500 mb-1 flex items-center space-x-1">
                  <ClipboardDocumentCheckIcon className="w-4 h-4" />
                  <span>Статус</span>
                </p>
                <span className="inline-flex items-center px-3 py-1 text-sm font-medium rounded-full bg-indigo-100 text-indigo-800">
                  {currentColumnName}
                </span>
              </div>

              {/* Доска */}
              <div>
                <p className="text-xs font-medium text-gray-500 mb-1 flex items-center space-x-1">
                  <ArrowTopRightOnSquareIcon className="w-4 h-4" />
                  <span>Доска</span>
                </p>
                <p className="text-base font-semibold text-gray-900">
                  {boardName}
                </p>
              </div>

              <hr className="my-2 border-gray-100" />

              {/* Исполнитель */}
              <div>
                <p className="text-xs font-medium text-gray-500 mb-1 flex items-center space-x-1">
                  <UserIcon className="w-4 h-4" />
                  <span>Исполнитель</span>
                </p>
                <p className="text-base font-medium text-gray-900">
                  {assignee ? assignee.name : "Не назначен"}
                </p>
              </div>
              {/* Приоритет */}
              <div>
                <p className="text-xs font-medium text-gray-500 mb-1 flex items-center space-x-1">
                  <FlagIcon className="w-4 h-4" />
                  <span>Приоритет</span>
                </p>
                <p className={`text-base font-medium text-gray-900`}>
                  {getPriorityLabel(task.priority)}
                </p>
              </div>
              {/* Срок */}
              <div>
                <p className="text-xs font-medium text-gray-500 mb-1 flex items-center space-x-1">
                  <CalendarIcon className="w-4 h-4" />
                  <span>Срок выполнения</span>
                </p>
                <p
                  className={`text-base font-medium ${
                    task.dueDate && new Date(task.dueDate) < new Date()
                      ? "text-red-600 font-semibold"
                      : "text-gray-900"
                  }`}
                >
                  {task.dueDate
                    ? new Date(task.dueDate).toLocaleDateString("ru-RU")
                    : "Не установлен"}
                </p>
              </div>
              {/* Оценка времени */}
              <div>
                <p className="text-xs font-medium text-gray-500 mb-1 flex items-center space-x-1">
                  <ClockIcon className="w-4 h-4" />
                  <span>Оценка/Затрачено</span>
                </p>
                <p className="text-base font-medium text-gray-900">
                  {task.estimatedHours
                    ? `${task.estimatedHours} ч`
                    : "Не указано"}
                  {task.actualHours ? ` / ${task.actualHours} ч` : ""}
                </p>
              </div>
            </section>

            {/* Секция: Чат (Набросок) */}
            <section className="flex-1 space-y-3 min-h-[300px]">
              <h4 className="text-lg font-medium text-gray-800">
                Чат / Комментарии
              </h4>
              <div className="h-full bg-gray-100 p-4 rounded-lg border border-dashed border-gray-300 flex items-center justify-center">
                <p className="text-sm text-gray-500 text-center">
                  Здесь будет компонент чата для обсуждения задачи.
                </p>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
