"use client";

import React, { useState } from "react";
import { Column, Task, User, TaskPriority } from "@/types";
import {
  XMarkIcon,
  UserIcon,
  CalendarIcon,
  ClockIcon,
  TagIcon,
  FlagIcon,
  PlusIcon,
  StarIcon,
  ChartBarIcon,
  DocumentTextIcon,
  HashtagIcon,
  CheckIcon,
} from "@heroicons/react/24/outline";
import { FileUpload } from "./FileUpload";
import { TaskMaterials } from "./TaskMaterials";

const FIELD_TYPES = [
  { value: "text", label: "Текст", icon: DocumentTextIcon },
  { value: "textarea", label: "Многострочный текст", icon: DocumentTextIcon },
  { value: "number", label: "Число", icon: HashtagIcon },
  { value: "date", label: "Дата", icon: CalendarIcon },
  { value: "user", label: "Пользователь", icon: UserIcon },
  { value: "stars", label: "Сложность (звезды)", icon: StarIcon },
];

const EXTENDED_FIELDS = [
  { id: "priority", label: "Приоритет", icon: FlagIcon },
  { id: "assignee", label: "Исполнитель", icon: UserIcon },
  { id: "dueDate", label: "Дедлайн", icon: CalendarIcon },
  { id: "estimatedHours", label: "Оценка времени", icon: ClockIcon },
  { id: "tags", label: "Теги", icon: TagIcon },
];

interface CustomField {
  id: string;
  type: string;
  label: string;
  value: string | number;
}

interface TaskCreateModalProps {
  column: Column;
  users: User[];
  onSubmit: (taskData: Partial<Task>, pendingFiles?: File[]) => void;
  onClose: () => void;
}

export function TaskCreateModal({
  column,
  users,
  onSubmit,
  onClose,
}: TaskCreateModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>(TaskPriority.MEDIUM);
  const [assigneeId, setAssigneeId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [estimatedHours, setEstimatedHours] = useState("");
  const [tags, setTags] = useState("");
  const [complexity, setComplexity] = useState(0);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [enabledFields, setEnabledFields] = useState({
    priority: true,
    assignee: true,
    dueDate: true,
    estimatedHours: true,
    tags: true,
  });

  const [customFieldsBasic, setCustomFieldsBasic] = useState<CustomField[]>([]);
  const [customFieldsExtended, setCustomFieldsExtended] = useState<
    CustomField[]
  >([]);
  const [showAddFieldMenu, setShowAddFieldMenu] = useState<string | null>(null);

  const toggleField = (fieldId: string) => {
    setEnabledFields(prev => ({
      ...prev,
      [fieldId]: !prev[fieldId],
    }));
  };

  const addCustomField = (section: string, type: string) => {
    const newField: CustomField = {
      id: `custom_${Date.now()}`,
      type,
      label: `Новое поле (${FIELD_TYPES.find(f => f.value === type)?.label})`,
      value: type === "stars" ? 0 : "",
    };

    if (section === "basic") {
      setCustomFieldsBasic([...customFieldsBasic, newField]);
    } else {
      setCustomFieldsExtended([...customFieldsExtended, newField]);
    }
    setShowAddFieldMenu(null);
  };

  const removeCustomField = (section: string, fieldId: string) => {
    if (section === "basic") {
      setCustomFieldsBasic(customFieldsBasic.filter(f => f.id !== fieldId));
    } else {
      setCustomFieldsExtended(
        customFieldsExtended.filter(f => f.id !== fieldId)
      );
    }
  };

  const updateCustomField = (
    section: string,
    fieldId: string,
    key: string,
    value: any
  ) => {
    const updateFn = (fields: CustomField[]) =>
      fields.map(f => (f.id === fieldId ? { ...f, [key]: value } : f));

    if (section === "basic") {
      setCustomFieldsBasic(updateFn(customFieldsBasic));
    } else {
      setCustomFieldsExtended(updateFn(customFieldsExtended));
    }
  };

  // ✅ ИСПРАВЛЕНО: Правильная валидация тегов
  const handleTagsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const cleanedValue = value.replace(/[^a-zA-Zа-яА-ЯёЁ0-9\-\,\s]/g, "");
    setTags(cleanedValue);
  };

  const renderCustomField = (field: CustomField, section: string) => {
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
                updateCustomField(section, field.id, "label", e.target.value)
              }
              className="flex-1 text-sm font-medium text-gray-700 bg-transparent border-b border-dashed border-gray-300 focus:border-blue-500 focus:outline-none px-1"
              placeholder="Название поля"
            />
          </div>
          <button
            onClick={() => removeCustomField(section, field.id)}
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
            onChange={e =>
              updateCustomField(section, field.id, "value", e.target.value)
            }
            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Введите значение"
          />
        )}

        {field.type === "textarea" && (
          <textarea
            value={field.value as string}
            onChange={e =>
              updateCustomField(section, field.id, "value", e.target.value)
            }
            rows={3}
            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            placeholder="Введите текст"
          />
        )}

        {field.type === "number" && (
          <input
            type="number"
            value={field.value}
            onChange={e =>
              updateCustomField(section, field.id, "value", e.target.value)
            }
            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="0"
          />
        )}

        {field.type === "date" && (
          <input
            type="date"
            value={field.value as string}
            onChange={e =>
              updateCustomField(section, field.id, "value", e.target.value)
            }
            className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        )}

        {field.type === "stars" && (
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map(star => (
              <button
                key={star}
                type="button"
                onClick={() =>
                  updateCustomField(section, field.id, "value", star)
                }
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

  const totalExecutors = assigneeId ? 1 : 0;
  const daysUntilDeadline = dueDate
    ? Math.ceil(
        (new Date(dueDate).getTime() - new Date().getTime()) /
          (1000 * 60 * 60 * 24)
      )
    : null;

  // ✅ ИСПРАВЛЕНО: Используем для отображения, но НЕ отправляем на сервер
  const timeProgress = daysUntilDeadline
    ? Math.max(0, Math.min(100, ((7 - daysUntilDeadline) / 7) * 100))
    : 0;

  const handleTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) return;

    // ✅ ИСПРАВЛЕНО: Правильная обработка и очистка тегов
    const cleanedTags = tags
      .split(",")
      .map(tag => tag.trim())
      .filter(Boolean)
      .map(tag => tag.replace(/[^a-zA-Zа-яА-ЯёЁ0-9\-]/g, ""))
      .filter(tag => tag.length > 0);

    console.log("📝 Processed tags for creation:", cleanedTags);

    const mergedCustomFields = [
      ...customFieldsBasic,
      ...customFieldsExtended,
    ].map(f => ({
      id: f.id,
      type: f.type,
      label: f.label,
      value: f.value,
    }));

    const taskData: Partial<Task> = {
      title: title.trim(),
      description: description.trim() || undefined,
      priority,
      assigneeId: assigneeId || undefined,
      dueDate: dueDate ? new Date(dueDate) : undefined,
      estimatedHours: estimatedHours ? parseInt(estimatedHours) : undefined,
      // ✅ ИСПРАВЛЕНО: Отправляем массив тегов или undefined
      tags: cleanedTags.length > 0 ? cleanedTags : undefined,
      complexity: typeof complexity !== "undefined" ? complexity : undefined,
      customFields: mergedCustomFields.length ? mergedCustomFields : undefined,
      // ⚠️ КРИТИЧНО: НЕ отправляем progress - он вычисляется на фронтенде!
      // progress удалён отсюда полностью
    };

    console.log("📤 Sending task data:", taskData);
    onSubmit(taskData, pendingFiles);
  };

  const getPriorityLabel = (priority: TaskPriority) => {
    switch (priority) {
      case TaskPriority.LOW:
        return "Низкий";
      case TaskPriority.MEDIUM:
        return "Средний";
      case TaskPriority.HIGH:
        return "Высокий";
      case TaskPriority.URGENT:
        return "Срочно";
      default:
        return priority;
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 z-10 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h3 className="text-xl font-semibold text-gray-900">
            Новая задача в "{column.name}"
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-full hover:bg-gray-100"
            type="button"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleTaskSubmit} className="p-6 space-y-6">
          {/* Переключатели Extended полей */}
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <h4 className="text-sm font-medium text-gray-700 mb-3">
              Дополнительные поля
            </h4>
            <div className="flex flex-wrap gap-2">
              {EXTENDED_FIELDS.map(field => {
                const Icon = field.icon;
                const isEnabled =
                  enabledFields[field.id as keyof typeof enabledFields];
                return (
                  <button
                    key={field.id}
                    type="button"
                    onClick={() => toggleField(field.id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all ${
                      isEnabled
                        ? "bg-blue-100 text-blue-700 border-2 border-blue-300"
                        : "bg-white text-gray-600 border-2 border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{field.label}</span>
                    {isEnabled && <CheckIcon className="w-4 h-4 ml-1" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* BASIC: Основная информация */}
          <div className="space-y-4 bg-blue-50 rounded-lg p-5 border border-blue-100">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-sm font-semibold text-blue-900 uppercase tracking-wide">
                Основная информация
              </h4>
              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setShowAddFieldMenu(
                      showAddFieldMenu === "basic" ? null : "basic"
                    )
                  }
                  className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-blue-700 bg-blue-100 rounded-md hover:bg-blue-200 transition-colors"
                >
                  <PlusIcon className="w-3 h-3" />
                  Добавить поле
                </button>

                {/* <div className="mt-3">
                  <label className="text-sm font-medium">Файлы</label>
                  <div className="flex items-center gap-2 mt-2">
                    <FileUpload
                      taskId={task.id}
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

                <div className="mt-4">
                  <label className="block text-sm font-medium mb-1">
                    Прикрепить файлы
                  </label>
                  <input
                    type="file"
                    multiple
                    onChange={e => {
                      if (e.target.files)
                        setPendingFiles(Array.from(e.target.files));
                      if (e.target) (e.target as HTMLInputElement).value = "";
                    }}
                  />
                  {pendingFiles.length > 0 && (
                    <ul className="mt-2 text-sm text-gray-600">
                      {pendingFiles.map((f, i) => (
                        <li key={i}>📎 {f.name}</li>
                      ))}
                    </ul>
                  )}
                </div>

                {showAddFieldMenu === "basic" && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-20">
                    {FIELD_TYPES.map(type => {
                      const Icon = type.icon;
                      return (
                        <button
                          key={type.value}
                          type="button"
                          onClick={() => addCustomField("basic", type.value)}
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

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Название задачи *
              </label>
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Введите название задачи"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Описание
              </label>
              <textarea
                value={description}
                onChange={e => setDescription(e.target.value)}
                rows={4}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                placeholder="Опишите задачу подробнее"
              />
            </div>

            {customFieldsBasic.map(field => renderCustomField(field, "basic"))}
          </div>

          {/* EXTENDED: Расширенные параметры */}
          <div className="space-y-4 bg-purple-50 rounded-lg p-5 border border-purple-100">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-sm font-semibold text-purple-900 uppercase tracking-wide">
                Расширенные параметры
              </h4>
              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setShowAddFieldMenu(
                      showAddFieldMenu === "extended" ? null : "extended"
                    )
                  }
                  className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-purple-700 bg-purple-100 rounded-md hover:bg-purple-200 transition-colors"
                >
                  <PlusIcon className="w-3 h-3" />
                  Добавить поле
                </button>

                {showAddFieldMenu === "extended" && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-20">
                    {FIELD_TYPES.map(type => {
                      const Icon = type.icon;
                      return (
                        <button
                          key={type.value}
                          type="button"
                          onClick={() => addCustomField("extended", type.value)}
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

            <div className="grid grid-cols-2 gap-4">
              {enabledFields.priority && (
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1">
                    <FlagIcon className="w-4 h-4" />
                    Приоритет
                  </label>
                  <select
                    value={priority}
                    onChange={e => setPriority(e.target.value as TaskPriority)}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
              )}

              {enabledFields.assignee && (
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1">
                    <UserIcon className="w-4 h-4" />
                    Исполнитель
                  </label>
                  <select
                    value={assigneeId}
                    onChange={e => setAssigneeId(e.target.value)}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Не назначен</option>
                    {users.map(user => (
                      <option key={user.id} value={user.id}>
                        {user.name} ({user.role})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {enabledFields.dueDate && (
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1">
                    <CalendarIcon className="w-4 h-4" />
                    Дедлайн
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={e => setDueDate(e.target.value)}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              )}

              {enabledFields.estimatedHours && (
                <div>
                  <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1">
                    <ClockIcon className="w-4 h-4" />
                    Оценка времени (часы)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={estimatedHours}
                    onChange={e => setEstimatedHours(e.target.value)}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="8"
                  />
                </div>
              )}
            </div>

            {enabledFields.tags && (
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1">
                  <TagIcon className="w-4 h-4" />
                  Теги
                </label>
                <input
                  type="text"
                  value={tags}
                  onChange={handleTagsChange}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="дизайн, ui/ux, backend (через запятую)"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Разрешены только буквы, цифры и дефис. Теги разделяются
                  запятыми.
                </p>
              </div>
            )}

            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                <StarIcon className="w-4 h-4" />
                Сложность задачи
              </label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map(star => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setComplexity(star)}
                    className="p-1 transition-transform hover:scale-110"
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

            {customFieldsExtended.map(field =>
              renderCustomField(field, "extended")
            )}
          </div>

          {/* STATS: Статистика и метрики */}
          <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-5 border border-gray-200">
            <h4 className="flex items-center gap-2 text-sm font-semibold text-gray-900 uppercase tracking-wide mb-4">
              <ChartBarIcon className="w-4 h-4" />
              Статистика и метрики
            </h4>

            <div className="grid grid-cols-3 gap-4">
              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <div className="flex items-center gap-2 text-xs font-medium text-gray-500 mb-2">
                  <UserIcon className="w-4 h-4" />
                  Исполнители
                </div>
                <div className="text-2xl font-bold text-gray-900">
                  {totalExecutors}
                </div>
              </div>

              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <div className="flex items-center gap-2 text-xs font-medium text-gray-500 mb-2">
                  <CalendarIcon className="w-4 h-4" />
                  До дедлайна
                </div>
                <div className="text-2xl font-bold text-gray-900">
                  {daysUntilDeadline !== null ? (
                    <>
                      {daysUntilDeadline > 0 ? (
                        <span className="text-green-600">
                          {daysUntilDeadline} дн.
                        </span>
                      ) : daysUntilDeadline === 0 ? (
                        <span className="text-orange-600">Сегодня</span>
                      ) : (
                        <span className="text-red-600">Просрочено</span>
                      )}
                    </>
                  ) : (
                    <span className="text-gray-400">—</span>
                  )}
                </div>
              </div>

              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <div className="flex items-center gap-2 text-xs font-medium text-gray-500 mb-2">
                  <ClockIcon className="w-4 h-4" />
                  Оценка
                </div>
                <div className="text-2xl font-bold text-gray-900">
                  {estimatedHours || "—"}{" "}
                  {estimatedHours && <span className="text-sm">ч</span>}
                </div>
              </div>
            </div>

            {/* Прогресс времени только для ОТОБРАЖЕНИЯ */}
            {dueDate && (
              <div className="mt-4">
                <div className="flex items-center justify-between text-xs text-gray-600 mb-2">
                  <span>Прогресс времени</span>
                  <span className="font-medium">
                    {Math.round(timeProgress)}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      timeProgress < 50
                        ? "bg-green-500"
                        : timeProgress < 80
                        ? "bg-yellow-500"
                        : "bg-red-500"
                    }`}
                    style={{ width: `${timeProgress}%` }}
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Показывает, какая часть времени до дедлайна уже прошла
                </p>
              </div>
            )}
          </div>

          {/* Кнопки действий */}
          <div className="flex space-x-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 border border-gray-300 rounded-md text-gray-700 font-medium hover:bg-gray-50 transition-colors"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2.5 bg-blue-600 text-white rounded-md font-medium hover:bg-blue-700 transition-colors shadow-sm"
            >
              Создать задачу
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
