"use client";

import { Task, User, TaskPriority } from "@/types";
import { UserIcon, ClockIcon, CalendarIcon } from "@heroicons/react/24/outline";

interface TaskCardProps {
  task: Task;
  users: User[];
}

export function TaskCard({ task, users }: TaskCardProps) {
  const assignee = users.find(user => user.id === task.assigneeId);

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData("text/plain", task.id);
  };

  const getPriorityColor = (priority: TaskPriority) => {
    switch (priority) {
      case TaskPriority.URGENT:
        return "border-l-red-500 bg-red-50";
      case TaskPriority.HIGH:
        return "border-l-orange-500 bg-orange-50";
      case TaskPriority.MEDIUM:
        return "border-l-yellow-500 bg-yellow-50";
      case TaskPriority.LOW:
        return "border-l-green-500 bg-green-50";
      default:
        return "border-l-gray-500 bg-gray-50";
    }
  };

  const getPriorityLabel = (priority: TaskPriority) => {
    switch (priority) {
      case TaskPriority.URGENT:
        return "Срочно";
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

  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date();

  // Универсальный парсер тегов
  const parseTags = (tags: unknown): string[] => {
    if (!tags) return [];

    if (Array.isArray(tags)) {
      return tags.map(String);
    }

    if (typeof tags === "string") {
      try {
        // Если это JSON-массив: '["todo","urgent"]'
        const parsed = JSON.parse(tags);
        return Array.isArray(parsed) ? parsed.map(String) : [tags];
      } catch {
        // Если это просто строка с запятыми: "todo, urgent"
        return tags.split(",").map(tag => tag.trim());
      }
    }

    return [];
  };

  const taskTags = parseTags(task.tags);

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      className={`bg-white rounded-lg shadow-sm border-l-4 p-4 cursor-move hover:shadow-md transition-shadow ${getPriorityColor(
        task.priority
      )}`}
    >
      {/* Заголовок задачи */}
      <h4 className="font-medium text-gray-900 mb-2 line-clamp-2">
        {task.title}
      </h4>

      {/* Описание */}
      {task.description && (
        <p className="text-sm text-gray-600 mb-3 line-clamp-3">
          {task.description}
        </p>
      )}

      {/* Теги */}
      {taskTags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {taskTags.map(tag => (
            <span
              key={tag}
              className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Метаинформация */}
      <div className="space-y-2">
        {/* Приоритет */}
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-gray-500">
            {getPriorityLabel(task.priority)}
          </span>

          {/* Исполнитель */}
          {assignee && (
            <div className="flex items-center space-x-1">
              <UserIcon className="w-3 h-3 text-gray-400" />
              <span className="text-xs text-gray-600">{assignee.name}</span>
            </div>
          )}
        </div>

        {/* Временная информация */}
        <div className="flex items-center justify-between text-xs text-gray-500">
          {/* Оценка времени */}
          {task.estimatedHours && (
            <div className="flex items-center space-x-1">
              <ClockIcon className="w-3 h-3" />
              <span>
                {task.actualHours
                  ? `${task.actualHours}/${task.estimatedHours}ч`
                  : `${task.estimatedHours}ч`}
              </span>
            </div>
          )}

          {/* Дедлайн */}
          {task.dueDate && (
            <div
              className={`flex items-center space-x-1 ${
                isOverdue ? "text-red-500" : ""
              }`}
            >
              <CalendarIcon className="w-3 h-3" />
              <span>
                {new Date(task.dueDate).toLocaleDateString("ru-RU", {
                  day: "2-digit",
                  month: "2-digit",
                })}
              </span>
            </div>
          )}
        </div>

        {/* Индикатор просроченности */}
        {isOverdue && (
          <div className="text-xs text-red-500 font-medium">Просрочено</div>
        )}
      </div>
    </div>
  );
}
