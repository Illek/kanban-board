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
  PencilIcon,
  ChartBarIcon,
  CheckIcon,
} from "@heroicons/react/24/outline";
import { RichTextEditor } from "./RichTextEditor";
import { toast } from "react-hot-toast";
import { TimeProgressBar } from "./TimeProgressBar";
import { FileUpload } from "./FileUpload";
import { TaskMaterials } from "./TaskMaterials";
import { useTranslation } from "react-i18next";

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
  { value: "text", label: "text_field", icon: DocumentTextIcon },
  { value: "textarea", label: "textarea_field", icon: DocumentTextIcon },
  { value: "number", label: "number_field", icon: HashtagIcon },
  { value: "date", label: "date_field", icon: CalendarIcon },
  { value: "user", label: "user_field", icon: UserIcon },
  { value: "stars", label: "stars_field", icon: StarIcon },
];

export function TaskEditModal({
  taskId,
  currentUser,
  onClose,
  onUpdated,
  onDeleted,
}: TaskEditModalProps) {
  const { t } = useTranslation("taskEditModal");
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
        console.error(t("load_data_error"), error);
        toast.error(t("load_data_error_message"));
      } finally {
        setLoading(false);
      }
    })();
  }, [taskId, currentUser.id, t]);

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
    const fieldType = FIELD_TYPES.find(f => f.value === type);
    const newField: CustomField = {
      id: `custom_${Date.now()}`,
      type,
      label: t("new_field_label", {
        fieldType: t(fieldType?.label || "text_field"),
      }),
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
            <FieldIcon className="w-3.5 h-3.5 text-gray-400" />
            <input
              type="text"
              value={field.label}
              onChange={e =>
                updateCustomField(field.id, "label", e.target.value)
              }
              className="flex-1 text-xs font-medium text-gray-700 bg-transparent border-b border-dashed border-gray-300 focus:border-gray-600 focus:outline-none px-1"
              placeholder={t("field_name_placeholder")}
            />
          </div>
          <button
            onClick={() => removeCustomField(field.id)}
            className="p-1 text-gray-400 hover:text-red-500 transition-colors"
            type="button"
          >
            <XMarkIcon className="w-3.5 h-3.5" />
          </button>
        </div>

        {field.type === "text" && (
          <input
            type="text"
            value={field.value}
            onChange={e => updateCustomField(field.id, "value", e.target.value)}
            className="w-full border-gray-100 border-[1.5px] rounded-lg px-3 py-2 text-sm focus:outline-none"
            placeholder={t("enter_value_placeholder")}
          />
        )}

        {field.type === "textarea" && (
          <textarea
            value={field.value as string}
            onChange={e => updateCustomField(field.id, "value", e.target.value)}
            rows={3}
            className="w-full border-gray-100 border-[1.5px] rounded-lg px-3 py-2 text-sm focus:outline-none resize-none"
            placeholder={t("enter_text_placeholder")}
          />
        )}

        {field.type === "number" && (
          <input
            type="number"
            value={field.value}
            onChange={e => updateCustomField(field.id, "value", e.target.value)}
            className="w-full border-gray-100 border-[1.5px] rounded-lg px-3 py-2 text-sm focus:outline-none"
            placeholder="0"
          />
        )}

        {field.type === "date" && (
          <input
            type="date"
            value={field.value as string}
            onChange={e => updateCustomField(field.id, "value", e.target.value)}
            className="w-full border-gray-100 border-[1.5px] rounded-lg px-3 py-2 text-sm focus:outline-none"
          />
        )}

        {field.type === "user" && (
          <select
            value={field.value as string}
            onChange={e => updateCustomField(field.id, "value", e.target.value)}
            className="w-full border-gray-100 border-[1.5px] rounded-lg px-3 py-2 text-sm focus:outline-none"
          >
            <option value="">{t("not_assigned")}</option>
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
                  className={`w-5 h-5 ${
                    star <= (field.value as number)
                      ? "fill-amber-400 text-amber-400"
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
      toast.error(t("no_delete_permission"));
      return;
    }

    const ok = confirm(t("delete_confirmation"));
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
        toast.success(t("delete_success"));
        onClose();
      } else {
        toast.error(json.message || t("delete_error"));
      }
    } catch (err) {
      console.error(err);
      toast.error(t("delete_error_message"));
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
        toast.success(t("save_success"));
        onClose();
      } else {
        toast.error(json.message || t("save_error"));
      }
    } catch (error) {
      console.error(t("save_error_detail"), error);
      toast.error(t("save_error_message"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="flex flex-col items-center space-y-4">
            <div className="w-10 h-10 border-3 border-gray-800 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-gray-600 text-sm">{t("loading")}</p>
          </div>
        </div>
      </div>
    );
  }

  const creatorName = task?.creator?.name || t("unknown");
  const creatorRole = task?.creator?.role || "";
  const createdAt = task?.createdAt
    ? new Date(task.createdAt).toLocaleString()
    : "—";
  const updatedAt = task?.updatedAt
    ? new Date(task.updatedAt).toLocaleString()
    : "—";
  const lastEditor = task?.lastEditor?.name || "—";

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
        return "text-gray-700 bg-[#FCFCFC] border-gray-200";
    }
  };

  const daysUntilDeadline = task?.dueDate
    ? Math.ceil(
        (new Date(task.dueDate).getTime() - new Date().getTime()) /
          (1000 * 60 * 60 * 24)
      )
    : null;

  return (
    <div
      className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4 z-50"
      draggable={false}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh]"
        draggable={false}
      >
        {/* Шапка */}
        <div className="lable-bg">
          <div className="sticky top-3 z-10 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between rounded-t-2xl">
            <h3 className="text-lg font-semibold text-gray-900">
              {t("edit_task_title")}
            </h3>
            <button
              aria-label={t("close_aria_label")}
              onClick={onClose}
              className="btn-danger p-2 text-gray-400 hover:text-white-600 hover:bg-[#FCFCFC] rounded-xl transition-colors"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Контент */}
        <div className="overflow-y-auto max-h-[80vh]">
          <form onSubmit={handleSave} className="p-6 space-y-5">
            {/* Основная информация */}
            <div className="space-y-4 bg-[#FCFCFC] rounded-xl p-5 border-gray-100 border-[1.5px]">
              <h4 className="text-xs font-semibold text-gray-700 uppercase tracking-wide mb-2">
                {t("basic_info_title")}
              </h4>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5 uppercase">
                  {t("task_title_label")} *
                </label>
                <input
                  className="w-full border-gray-100 border-[1.5px] rounded-lg px-3 py-2 text-sm focus:outline-none"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  required
                  placeholder={t("task_title_placeholder")}
                  disabled={!canEditTitle}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5 uppercase">
                  {t("description_label")}
                </label>
                <RichTextEditor
                  value={description}
                  onChange={setDescription}
                  placeholder={t("description_placeholder")}
                  readOnly={!canEditDescription}
                />
              </div>
            </div>

            {/* ===== Файлы ===== */}
            <div className="space-y-4 bg-[#FCFCFC] rounded-xl p-5 border-gray-100 border-[1.5px]">
              <div className="flex items-center gap-2 mb-3">
                <DocumentTextIcon className="w-5 h-5 text-gray-700" />
                <h4 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
                  {t("files_label")}
                </h4>
              </div>

              <div className="flex items-center gap-2">
                <FileUpload
                  taskId={task.id}
                  currentUserId={currentUser?.id}
                  onUploadSuccess={() => {
                    setMaterialsVersion(v => v + 1);
                  }}
                />
              </div>

              <div className="max-h-[260px] overflow-y-auto">
                <TaskMaterials
                  taskId={task.id}
                  currentUserId={currentUser?.id}
                  refreshVersion={materialsVersion}
                />
              </div>
            </div>

            {/* Параметры задачи */}
            <div className="space-y-4 bg-[#FCFCFC] rounded-xl p-5 border-gray-100 border-[1.5px]">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-semibold text-gray-700 uppercase tracking-wide">
                  {t("extended_params_title")}
                </h4>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowAddFieldMenu(!showAddFieldMenu)}
                    className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-gray-700 bg-white rounded-lg tabs-btn transition-colors border-gray-100 border-[1.5px]"
                  >
                    <PlusIcon className="w-3 h-3" />
                    {t("add_field_button")}
                  </button>

                  {showAddFieldMenu && (
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border-gray-100 border-[1.5px] py-2 z-20">
                      {FIELD_TYPES.map(type => {
                        const Icon = type.icon;
                        return (
                          <button
                            key={type.value}
                            type="button"
                            onClick={() => addCustomField(type.value)}
                            className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-[#FCFCFC] flex items-center gap-2"
                          >
                            <Icon className="w-4 h-4 text-gray-400" />
                            {t(type.label)}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-gray-600 mb-1.5 uppercase">
                    <FlagIcon className="w-3.5 h-3.5" />
                    {t("priority_label")}
                  </label>
                  <select
                    className="w-full border-gray-100 border-[1.5px] rounded-lg px-3 py-2 text-sm focus:outline-none"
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

                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-gray-600 mb-1.5 uppercase">
                    <UserIcon className="w-3.5 h-3.5" />
                    {t("assignee_label")}
                  </label>
                  <select
                    className="w-full border-gray-100 border-[1.5px] rounded-lg px-3 py-2 text-sm focus:outline-none"
                    value={assigneeId}
                    onChange={e => setAssigneeId(e.target.value)}
                    disabled={!canEditAssignee}
                  >
                    <option value="">{t("not_assigned")}</option>
                    {users.map(user => (
                      <option key={user.id} value={user.id}>
                        {user.name} ({user.role})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-gray-600 mb-1.5 uppercase">
                    <CalendarIcon className="w-3.5 h-3.5" />
                    {t("due_date_label")}
                  </label>
                  <input
                    className="w-full border-gray-100 border-[1.5px] rounded-lg px-3 py-2 text-sm focus:outline-none"
                    type="date"
                    value={dueDate}
                    onChange={e => setDueDate(e.target.value)}
                    disabled={!canEditDueDate}
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-gray-600 mb-1.5 uppercase">
                    <ClockIcon className="w-3.5 h-3.5" />
                    {t("estimated_hours_label")}
                  </label>
                  <input
                    className="w-full border-gray-100 border-[1.5px] rounded-lg px-3 py-2 text-sm focus:outline-none"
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

              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-gray-600 mb-1.5 uppercase">
                  <TagIcon className="w-3.5 h-3.5" />
                  {t("tags_label")}
                </label>
                <input
                  className="w-full border-gray-100 border-[1.5px] rounded-lg px-3 py-2 text-sm focus:outline-none"
                  value={tagsInput}
                  onChange={handleTagsChange}
                  placeholder={t("tags_placeholder")}
                  disabled={!canEditTags}
                />
                <p className="text-xs text-gray-500 mt-1.5">{t("tags_hint")}</p>
              </div>

              {/* Сложность */}
              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-gray-600 mb-2 uppercase">
                  <StarIcon className="w-3.5 h-3.5" />
                  {t("complexity_label")}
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
                        className={`w-6 h-6 ${
                          star <= complexity
                            ? "fill-amber-400 text-amber-400"
                            : "text-gray-300 hover:text-amber-200"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Прогресс времени - только для просмотра */}

              {/* Кастомные поля */}
              {customFields.length > 0 && (
                <div>
                  <label className="text-xs font-semibold text-gray-700 uppercase tracking-wide mb-3 block">
                    {t("additional_fields_label")}
                  </label>
                  <div className="space-y-3">
                    {customFields.map(field => renderCustomField(field))}
                  </div>
                </div>
              )}
            </div>

            {/* Информация о задаче */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              {/* Прогресс-бар (если есть дата дедлайна) */}
              {task?.dueDate && task?.createdAt && (
                <div>
                  <div className="bg-[#FCFCFC] rounded-xl border-gray-100 border-[1.5px] p-3 h-full">
                    <div className="pb-1 flex items-center gap-2 mb-3">
                      <ChartBarIcon className="w-5 h-5 text-gray-900" />
                      <h4 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
                        {t("time_progress_label")}
                      </h4>
                    </div>
                    <TimeProgressBar
                      createdAt={task.createdAt}
                      dueDate={task.dueDate}
                      variant="full"
                      showLabel={true}
                    />
                  </div>
                </div>
              )}

              {/* История изменений */}
              <div>
                <div className="bg-[#FCFCFC] rounded-xl border-gray-100 border-[1.5px] p-3">
                  <div className="pb-1 flex items-center gap-2 mb-3">
                    <ClockIcon className="w-5 h-5 text-gray-900" />
                    <h4 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
                      {t("task_history_title")}
                    </h4>
                  </div>
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-gray-200 flex items-center justify-center flex-shrink-0 border border-gray-300">
                        <UserIcon className="w-5 h-5 text-gray-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">
                          {t("last_editor_label")}
                        </p>
                        <p className="text-sm text-gray-600 truncate">
                          {creatorName}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          {task?.createdAt
                            ? new Date(task.createdAt).toLocaleString()
                            : "—"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-gray-200 flex items-center justify-center flex-shrink-0 border border-gray-300">
                        <PencilIcon className="w-4 h-4 text-gray-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">
                          {t("last_modified_label")}
                        </p>
                        <p className="text-sm text-gray-600 truncate">
                          {task?.lastEditor?.name || "—"}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          {task?.updatedAt
                            ? new Date(task.updatedAt).toLocaleString()
                            : "—"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Кнопки действий */}
            <div className="flex space-x-3 pt-4 border-t justify-between">
              <button
                type="button"
                onClick={handleDelete}
                className="px-4 py-2 text-sm font-medium text-red-600 bg-red-50 rounded-xl hover:bg-red-100 transition-colors border-red-200 border-[1.5px] disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={saving || isDeleting || !canDelete}
              >
                {isDeleting
                  ? t("deleting_in_progress")
                  : t("delete_task_button")}
              </button>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-[#FCFCFC] rounded-xl hover:bg-white-100 transition-colors border-gray-100 border-[1.5px] disabled:opacity-50"
                  disabled={saving || isDeleting}
                >
                  {t("cancel_button")}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-gray-900 rounded-xl hover:bg-gray-800 transition-colors flex items-center gap-2 disabled:opacity-50"
                  disabled={saving || isDeleting}
                >
                  {saving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>{t("saving_in_progress")}</span>
                    </>
                  ) : (
                    <span>{t("save_button")}</span>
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
