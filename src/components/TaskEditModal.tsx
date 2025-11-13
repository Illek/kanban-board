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
  StarIcon,
  DocumentTextIcon,
  HashtagIcon,
  PlusIcon,
} from "@heroicons/react/24/outline";
import { RichTextEditor } from "./RichTextEditor";
import { toast } from "react-hot-toast";
import { TimeProgressBar } from "./TimeProgressBar";
import { FileUpload } from "./FileUpload";
import { TaskMaterials } from "./TaskMaterials";

interface CustomField {
  id: string;
  type: string;
  label: string;
  value: string | number;
}

interface TaskEditModalProps {
  taskId: string;
  currentUser: User;
  onClose: () => void;
  onUpdated?: (updatedTask: Task) => void;
  onDeleted?: (taskId: string) => void;
}

const FIELD_TYPES = [
  { value: "text", label: "Текст", icon: DocumentTextIcon },
  { value: "textarea", label: "Многострочный текст", icon: DocumentTextIcon },
  { value: "number", label: "Число", icon: HashtagIcon },
  { value: "date", label: "Дата", icon: CalendarIcon },
  { value: "user", label: "Пользователь", icon: UserIcon },
  { value: "stars", label: "Сложность (звезды)", icon: StarIcon },
];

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
  const [complexity, setComplexity] = useState(0);
  const [customFields, setCustomFields] = useState<CustomField[]>([]);
  const [showAddFieldMenu, setShowAddFieldMenu] = useState(false);

  // Права на редактирование - загружаем с сервера
  const [permissions, setPermissions] = useState<any>({});

  const [materialsVersion, setMaterialsVersion] = useState(0);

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
    const cleanedValue = value.replace(/[^a-zA-Zа-яА-ЯёЁ0-9\-\,\s]/g, "");
    setTagsInput(cleanedValue);
  };

  // Загрузка задачи, пользователей и прав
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

          // Теперь загружаем права с правильным boardId
          const permsWithBoard = await fetch(
            `/api/permissions?userId=${currentUser.id}&boardId=${taskData.boardId}`
          );
          const permsJson = await permsWithBoard.json();
          if (permsJson.success) {
            setPermissions(permsJson.data);
          }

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
          setComplexity(taskData.complexity || 0);

          // Парсим кастомные поля
          if (taskData.customFields) {
            try {
              const parsed =
                typeof taskData.customFields === "string"
                  ? JSON.parse(taskData.customFields)
                  : taskData.customFields;
              setCustomFields(Array.isArray(parsed) ? parsed : []);
            } catch {
              setCustomFields([]);
            }
          }
        }

        if (usersJson.success) {
          setUsers(usersJson.data);
        }
      } catch (error) {
        console.error("Ошибка загрузки:", error);
        toast.error("Не удалось загрузить данные задачи");
      } finally {
        setLoading(false);
      }
    })();
  }, [taskId, currentUser.id]);

  // === ИСПРАВЛЕННАЯ ПРОВЕРКА ПРАВ ===
  const canFullAccess =
    permissions.canEdit && permissions.canDelete && permissions.canCreateTasks;

  const canCreate = permissions.canCreateTasks || false;
  const canDelete = permissions.canDeleteTasks || false;

  const canEditTitle =
    permissions.canEditTaskTitle || permissions.canEdit || false;
  const canEditDescription =
    permissions.canEditTaskDescription || permissions.canEdit || false;
  const canEditPriority =
    permissions.canEditTaskPriority || permissions.canEdit || false;
  const canEditAssignee =
    permissions.canEditTaskAssignee || permissions.canEdit || false;
  const canEditDueDate =
    permissions.canEditTaskDueDate || permissions.canEdit || false;
  const canEditHours =
    permissions.canEditTaskHours || permissions.canEdit || false;
  const canEditTags =
    permissions.canEditTaskTags || permissions.canEdit || false;

  const addCustomField = (type: string) => {
    const newField: CustomField = {
      id: `custom_${Date.now()}`,
      type,
      label: `Новое поле (${FIELD_TYPES.find(f => f.value === type)?.label})`,
      value: type === "stars" ? 0 : "",
    };
    setCustomFields([...customFields, newField]);
    setShowAddFieldMenu(false);
  };

  const removeCustomField = (fieldId: string) => {
    setCustomFields(customFields.filter(f => f.id !== fieldId));
  };

  const updateCustomField = (fieldId: string, key: string, value: any) => {
    setCustomFields(
      customFields.map(f => (f.id === fieldId ? { ...f, [key]: value } : f))
    );
  };

  const renderCustomField = (field: CustomField) => {
    const FieldIcon =
      FIELD_TYPES.find(t => t.value === field.type)?.icon || DocumentTextIcon;

    return (
      <div key={field.id} className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 flex-1">
            <FieldIcon className="w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={field.label}
              onChange={e =>
                updateCustomField(field.id, "label", e.target.value)
              }
              className="flex-1 text-sm font-medium text-gray-700 bg-transparent border-b border-dashed border-gray-300 focus:border-blue-500 focus:outline-none px-1"
              placeholder="Название поля"
            />
          </div>
          <button
            onClick={() => removeCustomField(field.id)}
            className="p-1 text-gray-400 hover:text-red-500 transition-colors"
            type="button"
          >
            <XMarkIcon className="w-4 h-4" />
          </button>
        </div>

        {field.type === "text" && (
          <input
            type="text"
            value={field.value}
            onChange={e => updateCustomField(field.id, "value", e.target.value)}
            className="task-form-input"
            placeholder="Введите значение"
          />
        )}

        {field.type === "textarea" && (
          <textarea
            value={field.value as string}
            onChange={e => updateCustomField(field.id, "value", e.target.value)}
            rows={3}
            className="task-form-textarea"
            placeholder="Введите текст"
          />
        )}

        {field.type === "number" && (
          <input
            type="number"
            value={field.value}
            onChange={e => updateCustomField(field.id, "value", e.target.value)}
            className="task-form-input"
            placeholder="0"
          />
        )}

        {field.type === "date" && (
          <input
            type="date"
            value={field.value as string}
            onChange={e => updateCustomField(field.id, "value", e.target.value)}
            className="task-form-input"
          />
        )}

        {field.type === "user" && (
          <select
            value={field.value as string}
            onChange={e => updateCustomField(field.id, "value", e.target.value)}
            className="task-form-select"
          >
            <option value="">Не назначен</option>
            {users.map(user => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </select>
        )}

        {field.type === "stars" && (
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map(star => (
              <button
                key={star}
                type="button"
                onClick={() => updateCustomField(field.id, "value", star)}
                className="p-1 transition-colors"
              >
                <StarIcon
                  className={`w-6 h-6 ${
                    star <= (field.value as number)
                      ? "fill-yellow-400 text-yellow-400"
                      : "text-gray-300"
                  }`}
                />
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  async function handleDelete() {
    if (!canDelete) {
      toast.error("У вас нет прав на удаление задач.");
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
        if (onDeleted) onDeleted(taskId);
        toast.success("Задача удалена");
        onClose();
      } else {
        toast.error(json.message || "Не удалось удалить задачу");
      }
    } catch (err) {
      console.error(err);
      toast.error("Ошибка при удалении");
    } finally {
      setIsDeleting(false);
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const tags = tagsInput
        .split(",")
        .map(s => s.trim())
        .filter(Boolean)
        .map(tag => tag.replace(/[^a-zA-Zа-яА-ЯёЁ0-9\-]/g, ""))
        .filter(tag => tag.length > 0);

      const body: any = {
        title,
        description,
        tags: tags.length > 0 ? tags : null,
        priority,
        assigneeId: assigneeId || null,
        dueDate: dueDate || null,
        estimatedHours: estimatedHours ? parseInt(estimatedHours) : null,
        complexity: typeof complexity !== "undefined" ? complexity : null,
        // ⚠️ progress НЕ отправляем - он вычисляется автоматически
        customFields: customFields.length ? customFields : null,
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
        toast.success("Задача успешно обновлена!");
        onClose();
      } else {
        toast.error(json.message || "Не удалось сохранить задачу");
      }
    } catch (error) {
      console.error("Ошибка сохранения:", error);
      toast.error("Произошла ошибка при сохранении");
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
                  disabled={!canEditTitle}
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
                  readOnly={!canEditDescription}
                />
              </div>
            </div>

            {/* <div className="mt-3">
              <label className="text-sm font-medium">Файлы</label>
              <div className="flex items-center gap-2 mt-2">
                <FileUpload
                  taskId={task.id}
                  currentUserId={currentUser?.id}
                  onUploadSuccess={m => {
                    // опционально обновить локальный стейт списка материалов
                    // например вызвать refetchMaterials()
                  }}
                />
              </div>
              <div className="mt-2">
                <TaskMaterials taskId={task.id} />
              </div>
            </div> */}

            {/* ===== Файлы ===== */}
            <div className="mt-4">
              <label className="text-sm font-medium">Файлы</label>
              <div className="mt-2 flex items-center gap-2">
                {/* Передаём task.id и currentUser.id */}
                <FileUpload
                  taskId={task.id}
                  currentUserId={currentUser?.id}
                  onUploadSuccess={() => {
                    // bump version so TaskMaterials reloads immediately
                    setMaterialsVersion(v => v + 1);
                  }}
                />
              </div>
              <div className="mt-2">
                <TaskMaterials
                  taskId={task.id}
                  currentUserId={currentUser?.id}
                  refreshVersion={materialsVersion}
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
                    disabled={!canEditPriority}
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
                    disabled={!canEditAssignee}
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
                    disabled={!canEditDueDate}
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
                    disabled={!canEditHours}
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
                  disabled={!canEditTags}
                />
                <p className="task-form-hint">
                  Разрешены только буквы, цифры и дефис. Теги разделяются
                  запятыми.
                </p>
              </div>

              {/* Сложность */}
              <div className="task-form-group">
                <label className="task-form-label">
                  <StarIcon className="task-form-icon" />
                  <span className="task-form-label-text">Сложность задачи</span>
                </label>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map(star => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setComplexity(star)}
                      className="p-1 transition-transform hover:scale-110"
                      disabled={!canEditTitle}
                    >
                      <StarIcon
                        className={`w-8 h-8 ${
                          star <= complexity
                            ? "fill-yellow-400 text-yellow-400"
                            : "text-gray-300 hover:text-yellow-200"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Прогресс времени - только для просмотра */}
              {task?.dueDate && task?.createdAt && (
                <div className="task-form-group">
                  <label className="task-form-label">
                    <ClockIcon className="task-form-icon" />
                    <span className="task-form-label-text">
                      Прогресс времени до дедлайна
                    </span>
                  </label>
                  <TimeProgressBar
                    createdAt={task.createdAt}
                    dueDate={task.dueDate}
                    variant="full"
                    showLabel={true}
                  />
                </div>
              )}

              {/* Кастомные поля */}
              {customFields.length > 0 && (
                <div className="task-form-group">
                  <label className="task-form-label">
                    <span className="task-form-label-text">
                      Дополнительные поля
                    </span>
                  </label>
                  <div className="space-y-3">
                    {customFields.map(field => renderCustomField(field))}
                  </div>
                </div>
              )}

              {/* Добавление кастомных полей */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowAddFieldMenu(!showAddFieldMenu)}
                  className="w-full px-3 py-2 border-2 border-dashed border-gray-300 rounded-md text-gray-600 hover:border-blue-400 hover:text-blue-600 transition-colors flex items-center justify-center gap-2"
                >
                  <PlusIcon className="w-4 h-4" />
                  <span className="text-sm">Добавить поле</span>
                </button>

                {showAddFieldMenu && (
                  <div className="absolute left-0 right-0 mt-2 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-20">
                    {FIELD_TYPES.map(type => {
                      const Icon = type.icon;
                      return (
                        <button
                          key={type.value}
                          type="button"
                          onClick={() => addCustomField(type.value)}
                          className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                        >
                          <Icon className="w-4 h-4 text-gray-400" />
                          {type.label}
                        </button>
                      );
                    })}
                  </div>
                )}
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
              <button
                type="button"
                onClick={handleDelete}
                className="task-btn task-btn-danger"
                disabled={saving || isDeleting || !canDelete}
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
