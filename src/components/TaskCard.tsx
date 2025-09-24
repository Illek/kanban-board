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
  const saveTask = async (id, updates) => {
    const res = await fetch(`/api/tasks/${id}`, {
      method: "PATCH",
      body: JSON.stringify(updates),
      headers: { "Content-Type": "application/json" },
    });
    const json = await res.json();
    if (json.success)
      setTasks(prev => prev.map(t => (t.id === id ? json.data : t)));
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
      className={`bg-white rounded-lg shadow-sm p-4 cursor-move hover:shadow-md transition-shadow relative ${getCardBackgroundColor(
        task.priority
      )}`} // Здесь добавляем класс фона
    >
      {/* Маркер приоритета */}
      <div
        className={`absolute left-0 top-2 bottom-2 w-3 rounded-lg ${getPriorityColor(
          task.priority
        )}`}
      />

      {/* Контент с отступом от маркера */}
      <div className="ml-5">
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
    </div>
  );
}
