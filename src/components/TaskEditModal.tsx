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
} from "@heroicons/react/24/outline";
import { RichTextEditor } from "./RichTextEditor";
import { usePermissions } from "@/hooks/usePermissions"; // 👈 ИМПОРТ

interface TaskEditModalProps {
  taskId: string;
  currentUser: User;
  onClose: () => void;
  onUpdated?: (updatedTask: Task) => void;
  onDeleted?: (taskId: string) => void;
}

export function TaskEditModal({
  taskId,
  currentUser,
  onClose,
  onUpdated,
  onDeleted,
}: TaskEditModalProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [task, setTask] = useState<any>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);

  // Поля формы
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [priority, setPriority] = useState<TaskPriority>(TaskPriority.MEDIUM);
  const [assigneeId, setAssigneeId] = useState<string>("");
  const [dueDate, setDueDate] = useState<string>("");
  const [estimatedHours, setEstimatedHours] = useState<string>("");

  // 👇 ВЫЗОВ ХУКА ДЛЯ ПРОВЕРКИ ПРАВ
  const {
    canEditTaskTitle,
    canEditTaskDescription,
    canEditTaskPriority,
    canEditTaskAssignee,
    canEditTaskDueDate,
    canEditTaskHours,
    canEditTaskTags,
    canDeleteTasks, // Также используем право на удаление
  } = usePermissions(currentUser?.id, task?.boardId);
  // NOTE: boardId передается после загрузки task (смотрите useEffect ниже)

  // Закрытие только по ESC
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [onClose]);

  const handleTagsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Разрешаем только буквы, цифры, дефис и запятую для разделения
    const cleanedValue = value.replace(/[^a-zA-Zа-яА-ЯёЁ0-9\-\,\s]/g, "");
    setTagsInput(cleanedValue);
  };

  // Загрузка задачи и пользователей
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
          // 👇 Устанавливаем task, чтобы usePermissions мог получить boardId
          setTask(taskData);

          setTitle(taskData.title || "");
          setDescription(taskData.description || "");

          // Парсим теги
          if (taskData.tags) {
            try {
              const parsed = JSON.parse(taskData.tags);
              if (Array.isArray(parsed)) {
                setTagsInput(parsed.join(", "));
              } else {
                setTagsInput(String(parsed));
              }
            } catch {
              // Если не удалось распарсить, значит это обычная строка
              setTagsInput(taskData.tags);
            }
          } else {
            setTagsInput("");
          }

          setPriority(taskData.priority || TaskPriority.MEDIUM);
          setAssigneeId(taskData.assigneeId || "");
          setDueDate(
            taskData.dueDate
              ? new Date(taskData.dueDate).toISOString().slice(0, 10)
              : ""
          );
          setEstimatedHours(taskData.estimatedHours?.toString() || "");
        }

        if (usersJson.success) {
          setUsers(usersJson.data);
        }
      } catch (error) {
        console.error("Ошибка загрузки:", error);
        alert("Не удалось загрузить данные задачи");
      } finally {
        setLoading(false);
      }
    })();
  }, [taskId]);

  // Функция удаления задачи
  async function handleDelete() {
    // В отличие от инпутов, удаление не должно зависеть от canEditTaskX
    if (!canDeleteTasks) {
      alert("У вас нет прав на удаление задач.");
      return;
    }

    const ok = confirm(
      "Вы уверены, что хотите удалить эту задачу? Это действие необратимо."
    );
    if (!ok) return;

    setIsDeleting(true);

    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": currentUser?.id ?? "",
        },
        body: JSON.stringify({ userId: currentUser?.id }),
      });
      const json = await res.json();

      if (json.success) {
        if (onDeleted) onDeleted(taskId); // Вызываем onDeleted после успешного удаления
        alert("Задача удалена");
        onClose();
      } else {
        alert(json.message || "Не удалось удалить задачу");
      }
    } catch (err) {
      console.error(err);
      alert("Ошибка при удалении");
    } finally {
      setIsDeleting(false);
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    // NOTE: Серверная проверка прав (task.edit или task.edit.own) все равно выполняется
    // в роуте PATCH /api/tasks/[id]/route.ts.

    try {
      // Валидация и очистка тегов
      const tags = tagsInput
        .split(",")
        .map(s => s.trim())
        .filter(Boolean)
        .map(tag => tag.replace(/[^a-zA-Zа-яА-ЯёЁ0-9\-]/g, "")) // Оставляем только буквы, цифры и дефис
        .filter(tag => tag.length > 0); // Убираем пустые после очистки

      const body: any = {
        title,
        description,
        tags: tags.length > 0 ? tags : null,
        priority,
        assigneeId: assigneeId || null,
        dueDate: dueDate || null,
        estimatedHours: estimatedHours ? parseInt(estimatedHours) : null,
        editorId: currentUser?.id || null,
      };

      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const json = await res.json();

      if (json.success) {
        if (onUpdated) onUpdated(json.data);
        alert("Задача успешно обновлена!");
        onClose();
      } else {
        alert(json.message || "Не удалось сохранить задачу");
      }
    } catch (error) {
      console.error("Ошибка сохранения:", error);
      alert("Произошла ошибка при сохранении");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="task-modal-backdrop">
        <div className="task-modal-card task-modal-loading">
          <div className="task-modal-spinner"></div>
          <p className="task-modal-loading-text">Загрузка...</p>
        </div>
      </div>
    );
  }

  const creatorName = task?.creator?.name || "Неизвестно";
  const creatorRole = task?.creator?.role || "";
  const createdAt = task?.createdAt
    ? new Date(task.createdAt).toLocaleString("ru-RU")
    : "—";
  const updatedAt = task?.updatedAt
    ? new Date(task.updatedAt).toLocaleString("ru-RU")
    : "—";
  const lastEditor = task?.lastEditor?.name || "—";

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

  return (
    <div className="task-modal-backdrop" role="dialog" aria-modal="true">
      <div className="task-modal-card">
        {/* Шапка */}
        <div className="task-modal-header">
          <h3 className="task-modal-title">Редактирование задачи</h3>
          <button
            aria-label="Закрыть"
            onClick={onClose}
            className="task-modal-close btn-danger"
          >
            <XMarkIcon className="task-icon" />
          </button>
        </div>

        {/* Контент */}
        <div className="task-modal-content">
          <form onSubmit={handleSave} className="task-form">
            {/* Основная информация */}
            <div className="task-form-section">
              <div className="task-form-group">
                <label className="task-form-label">
                  <span className="task-form-label-text">Название задачи</span>
                  <span className="task-form-required">*</span>
                </label>
                <input
                  className="task-form-input"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  required
                  placeholder="Введите название задачи"
                  disabled={!canEditTaskTitle} // 👈 ОТКЛЮЧЕНИЕ ПО ПРАВУ
                />
              </div>

              <div className="task-form-group">
                <label className="task-form-label">
                  <span className="task-form-label-text">Описание</span>
                </label>
                <RichTextEditor
                  value={description}
                  onChange={setDescription}
                  placeholder="Подробное описание задачи..."
                  readOnly={!canEditTaskDescription} // 👈 ОТКЛЮЧЕНИЕ ПО ПРАВУ
                />
              </div>
            </div>
            {/* Параметры задачи */}
            <div className="task-form-section">
              <div className="task-form-grid">
                <div className="task-form-group">
                  <label className="task-form-label">
                    <FlagIcon className="task-form-icon" />
                    <span className="task-form-label-text">Приоритет</span>
                  </label>
                  <select
                    className="task-form-select"
                    value={priority}
                    onChange={e => setPriority(e.target.value as TaskPriority)}
                    disabled={!canEditTaskPriority} // 👈 ОТКЛЮЧЕНИЕ ПО ПРАВУ
                  >
                    <option value={TaskPriority.LOW}>
                      {getPriorityLabel(TaskPriority.LOW)}
                    </option>
                    <option value={TaskPriority.MEDIUM}>
                      {getPriorityLabel(TaskPriority.MEDIUM)}
                    </option>
                    <option value={TaskPriority.HIGH}>
                      {getPriorityLabel(TaskPriority.HIGH)}
                    </option>
                    <option value={TaskPriority.URGENT}>
                      {getPriorityLabel(TaskPriority.URGENT)}
                    </option>
                  </select>
                </div>

                <div className="task-form-group">
                  <label className="task-form-label">
                    <UserIcon className="task-form-icon" />
                    <span className="task-form-label-text">Исполнитель</span>
                  </label>
                  <select
                    className="task-form-select"
                    value={assigneeId}
                    onChange={e => setAssigneeId(e.target.value)}
                    disabled={!canEditTaskAssignee} // 👈 ОТКЛЮЧЕНИЕ ПО ПРАВУ
                  >
                    <option value="">Не назначен</option>
                    {users.map(user => (
                      <option key={user.id} value={user.id}>
                        {user.name} ({user.role})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="task-form-group">
                  <label className="task-form-label">
                    <CalendarIcon className="task-form-icon" />
                    <span className="task-form-label-text">
                      Срок выполнения
                    </span>
                  </label>
                  <input
                    className="task-form-input"
                    type="date"
                    value={dueDate}
                    onChange={e => setDueDate(e.target.value)}
                    disabled={!canEditTaskDueDate} // 👈 ОТКЛЮЧЕНИЕ ПО ПРАВУ
                  />
                </div>

                <div className="task-form-group">
                  <label className="task-form-label">
                    <ClockIcon className="task-form-icon" />
                    <span className="task-form-label-text">Оценка (часы)</span>
                  </label>
                  <input
                    className="task-form-input"
                    type="number"
                    min="0"
                    step="0.5"
                    value={estimatedHours}
                    onChange={e => setEstimatedHours(e.target.value)}
                    placeholder="8"
                    disabled={!canEditTaskHours} // 👈 ОТКЛЮЧЕНИЕ ПО ПРАВУ
                  />
                </div>
              </div>

              <div className="task-form-group">
                <label className="task-form-label">
                  <TagIcon className="task-form-icon" />
                  <span className="task-form-label-text">Теги</span>
                </label>
                <input
                  className="task-form-input"
                  value={tagsInput}
                  onChange={handleTagsChange}
                  placeholder="ui, тест, bug, фича"
                  disabled={!canEditTaskTags} // 👈 ОТКЛЮЧЕНИЕ ПО ПРАВУ
                />
                <p className="task-form-hint">
                  Разрешены только буквы, цифры и дефис. Теги разделяются
                  запятыми.
                </p>
              </div>
            </div>
            {/* Информация о задаче */}
            <div className="task-meta-section">
              <h4 className="task-meta-title">
                <ClockIcon className="task-meta-title-icon" />
                История задачи
              </h4>
              <dl className="task-meta-list">
                <div className="task-meta-pair">
                  <dt className="task-meta-label">
                    <UserIcon className="task-meta-inline-icon" />
                    Создал:
                  </dt>
                  <dd className="task-meta-value">
                    {creatorName}
                    {creatorRole && (
                      <span className="task-meta-role"> ({creatorRole})</span>
                    )}
                  </dd>
                </div>

                <div className="task-meta-pair">
                  <dt className="task-meta-label">
                    <CalendarIcon className="task-meta-inline-icon" />
                    Дата создания:
                  </dt>
                  <dd className="task-meta-value">{createdAt}</dd>
                </div>

                <div className="task-meta-pair">
                  <dt className="task-meta-label">
                    <UserIcon className="task-meta-inline-icon" />
                    Последний редактор:
                  </dt>
                  <dd className="task-meta-value">{lastEditor}</dd>
                </div>

                <div className="task-meta-pair">
                  <dt className="task-meta-label">
                    <ClockIcon className="task-meta-inline-icon" />
                    Последнее изменение:
                  </dt>
                  <dd className="task-meta-value">{updatedAt}</dd>
                </div>
              </dl>
            </div>

            {/* Кнопки действий */}
            <div className="task-modal-footer">
              {/* Кнопка "Удалить" отключена, если нет прав canDeleteTasks */}
              <button
                type="button"
                onClick={handleDelete}
                className="task-btn task-btn-danger"
                disabled={saving || isDeleting || !canDeleteTasks} // 👈 ОТКЛЮЧЕНИЕ ПО ПРАВУ
              >
                {isDeleting ? "Удаление..." : "Удалить задачу"}
              </button>
              <div className="flex justify-between items-center gap-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="task-btn task-btn-secondary"
                  disabled={saving || isDeleting}
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="task-btn task-btn-primary"
                  disabled={saving || isDeleting}
                >
                  {saving ? (
                    <>
                      <svg
                        className="task-btn-spinner"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                      <span>Сохранение...</span>
                    </>
                  ) : (
                    <span>Сохранить</span>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
