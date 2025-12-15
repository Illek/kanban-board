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
import { useTranslation } from "react-i18next";

const FIELD_TYPES = [
  { value: "text", label: "text", icon: DocumentTextIcon },
  { value: "textarea", label: "textarea", icon: DocumentTextIcon },
  { value: "number", label: "number", icon: HashtagIcon },
  { value: "date", label: "date", icon: CalendarIcon },
  { value: "user", label: "user", icon: UserIcon },
  { value: "stars", label: "stars", icon: StarIcon },
];

const EXTENDED_FIELDS = [
  { id: "priority", label: "priority", icon: FlagIcon },
  { id: "assignee", label: "assignee", icon: UserIcon },
  { id: "dueDate", label: "due_date", icon: CalendarIcon },
  { id: "estimatedHours", label: "estimated_hours", icon: ClockIcon },
  { id: "tags", label: "tags", icon: TagIcon },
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
  const { t } = useTranslation("taskCreateModal");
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
    const fieldTypeLabel =
      FIELD_TYPES.find(f => f.value === type)?.label || "field";
    const newField: CustomField = {
      id: `custom_${Date.now()}`,
      type,
      label: t("new_field_label", {
        field_type: t(`field_types.${fieldTypeLabel}`),
      }),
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
            <FieldIcon className="w-3.5 h-3.5 text-gray-400" />
            <input
              type="text"
              value={field.label}
              onChange={e =>
                updateCustomField(section, field.id, "label", e.target.value)
              }
              className="flex-1 text-xs font-medium text-gray-700 bg-transparent border-b border-dashed border-gray-300 focus:border-gray-600 focus:outline-none px-1 dark:border-gray-400 dark:text-gray-200"
              placeholder={t("field_name_placeholder")}
            />
          </div>
          <button
            onClick={() => removeCustomField(section, field.id)}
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
            onChange={e =>
              updateCustomField(section, field.id, "value", e.target.value)
            }
            className="w-full border-gray-100 dark:border-gray-600 border-[1.5px] rounded-lg px-3 py-2 text-sm focus:outline-none dark:border-gray-600 dark:bg-[#313947]"
            placeholder={t("text_value_placeholder")}
          />
        )}

        {field.type === "textarea" && (
          <textarea
            value={field.value as string}
            onChange={e =>
              updateCustomField(section, field.id, "value", e.target.value)
            }
            rows={3}
            className="w-full border-gray-100 dark:border-gray-600 border-[1.5px] rounded-lg px-3 py-2 text-sm focus:outline-none resize-none dark:bg-[#313947]"
            placeholder={t("textarea_placeholder")}
          />
        )}

        {field.type === "number" && (
          <input
            type="number"
            value={field.value}
            onChange={e =>
              updateCustomField(section, field.id, "value", e.target.value)
            }
            className="dark:border-gray-600 dark:bg-[#313947] w-full border-gray-100 dark:border-gray-600 border-[1.5px] rounded-lg px-3 py-2 text-sm focus:outline-none   "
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
            className="dark:border-gray-600 dark:bg-[#313947]w-full border-gray-100 dark:border-gray-600 border-[1.5px] rounded-lg px-3 py-2 text-sm focus:outline-none   "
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

  const totalExecutors = assigneeId ? 1 : 0;
  const daysUntilDeadline = dueDate
    ? Math.ceil(
        (new Date(dueDate).getTime() - new Date().getTime()) /
          (1000 * 60 * 60 * 24)
      )
    : null;

  const timeProgress = daysUntilDeadline
    ? Math.max(0, Math.min(100, ((7 - daysUntilDeadline) / 7) * 100))
    : 0;

  const handleTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) return;

    const cleanedTags = tags
      .split(",")
      .map(tag => tag.trim())
      .filter(Boolean)
      .map(tag => tag.replace(/[^a-zA-Zа-яА-ЯёЁ0-9\-]/g, ""))
      .filter(tag => tag.length > 0);

    console.log("📋 Processed tags for creation:", cleanedTags);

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
      tags: cleanedTags.length > 0 ? cleanedTags : undefined,
      complexity: typeof complexity !== "undefined" ? complexity : undefined,
      customFields: mergedCustomFields.length ? mergedCustomFields : undefined,
    };

    console.log("📤 Sending task data:", taskData);
    onSubmit(taskData, pendingFiles);
  };

  const getPriorityLabel = (priority: TaskPriority) => {
    switch (priority) {
      case TaskPriority.LOW:
        return t("priority_low");
      case TaskPriority.MEDIUM:
        return t("priority_medium");
      case TaskPriority.HIGH:
        return t("priority_high");
      case TaskPriority.URGENT:
        return t("priority_urgent");
      default:
        return priority;
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4 z-50"
      draggable={false}
    >
      <div
        className="bg-white dark:bg-[#313947] rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh]"
        draggable={false}
      >
        <div className="lable-bg">
          <div className=" sticky top-3 z-10 bg-white border-b border-gray-100 dark:bg-[#313947] dark:border-gray-600 px-6 py-4 flex items-center justify-between rounded-t-2xl">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              {t("modal_title", { column_name: column.name })}
            </h3>
            <button onClick={onClose} className="btn-danger" type="button">
              <XMarkIcon className="w-5 h-5 " />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto max-h-[80vh]">
          <form onSubmit={handleTaskSubmit} className="p-6 space-y-5">
            {/* Переключатели Extended полей */}
            <div className="dark:bg-gray-700 dark:border-gray-600 bg-[#FCFCFC] rounded-xl p-4 border-gray-100 border-[1.5px]">
              <h4 className="text-xs font-semibold text-gray-600 dark:text-gray-300  mb-3 uppercase">
                {t("additional_fields_title")}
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
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                        isEnabled
                          ? "text-white tabs-btn-active dark:dark-btn-active"
                          : "bg-white text-gray-600 tabs-btn dark:dark-btn "
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{t(`extended_fields.${field.label}`)}</span>
                      {isEnabled}
                    </button>
                  );
                })}
              </div>
            </div>
            {/* BASIC: Основная информация */}
            <div className="space-y-4 bg-[#FCFCFC] rounded-xl p-5 border-gray-100 border-[1.5px] dark:bg-gray-700 dark:border-gray-600 ">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wide">
                  {t("basic_info_title")}
                </h4>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setShowAddFieldMenu(
                        showAddFieldMenu === "basic" ? null : "basic"
                      )
                    }
                    className="flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-gray-700 bg-white rounded-lg tabs-btn dark:dark-btn-sec transition-colors border-gray-100 border-[1.5px] "
                  >
                    <PlusIcon className="w-3 h-3" />
                    {t("add_field_button")}
                  </button>

                  {showAddFieldMenu === "basic" && (
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border-gray-100 border-[1.5px] py-2 z-20 dark:bg-[#313947] dark:border-gray-600">
                      {FIELD_TYPES.map(type => {
                        const Icon = type.icon;
                        return (
                          <button
                            key={type.value}
                            type="button"
                            onClick={() => addCustomField("basic", type.value)}
                            className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-200 hover:bg-[#FCFCFC] dark:hover:bg-gray-700 flex items-center gap-2"
                          >
                            <Icon className="w-4 h-4 text-gray-400" />
                            {t(`field_types.${type.label}`)}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5 uppercase">
                  {t("task_title_label")} *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  className="w-full border-gray-100 border-[1.5px] rounded-lg px-3 py-2 text-sm focus:outline-none dark:border-gray-600 dark:bg-[#313947]"
                  placeholder={t("task_title_placeholder")}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5 uppercase ">
                  {t("description_label")}
                </label>
                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  rows={4}
                  className="dark:border-gray-600 dark:bg-[#313947] w-full border-gray-100 border-[1.5px] rounded-lg px-3 py-2 text-sm focus:outline-none    resize-none"
                  placeholder={t("description_placeholder")}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5 uppercase">
                  {t("attach_files_label")}
                </label>
                <input
                  type="file"
                  multiple
                  onChange={e => {
                    if (e.target.files)
                      setPendingFiles(Array.from(e.target.files));
                    if (e.target) (e.target as HTMLInputElement).value = "";
                  }}
                  className="w-full text-sm text-gray-600 dark:text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-gray-100 file:text-gray-700 hover:file:bg-gray-200 "
                />
                {pendingFiles.length > 0 && (
                  <ul className="mt-2 text-xs text-gray-600 dark:text-gray-300 space-y-1">
                    {pendingFiles.map((f, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 bg-gray-400 rounded-full"></span>
                        {f.name}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {customFieldsBasic.map(field =>
                renderCustomField(field, "basic")
              )}
            </div>

            {/* EXTENDED: Расширенные параметры */}
            <div className="space-y-4 bg-[#FCFCFC] rounded-xl p-5 border-gray-100 border-[1.5px] dark:bg-gray-700 dark:border-gray-600">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wide">
                  {t("extended_params_title")}
                </h4>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setShowAddFieldMenu(
                        showAddFieldMenu === "extended" ? null : "extended"
                      )
                    }
                    className="flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-gray-700 bg-white rounded-lg tabs-btn dark:dark-btn-sec transition-colors border-gray-100 border-[1.5px] "
                  >
                    <PlusIcon className="w-3 h-3" />
                    {t("add_field_button")}
                  </button>

                  {showAddFieldMenu === "extended" && (
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border-gray-100 border-[1.5px] py-2 z-20 dark:bg-[#313947] dark:border-gray-600">
                      {FIELD_TYPES.map(type => {
                        const Icon = type.icon;
                        return (
                          <button
                            key={type.value}
                            type="button"
                            onClick={() =>
                              addCustomField("extended", type.value)
                            }
                            className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-[#FCFCFC] flex items-center gap-2 dark:text-gray-200 hover:bg-[#FCFCFC] dark:hover:bg-gray-700 "
                          >
                            <Icon className="w-4 h-4 text-gray-400" />
                            {t(`field_types.${type.label}`)}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 dark:text-gray-200 dark">
                {enabledFields.priority && (
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5 uppercase ">
                      <FlagIcon className="w-3.5 h-3.5" />
                      {t("priority_label")}
                    </label>
                    <select
                      value={priority}
                      onChange={e =>
                        setPriority(e.target.value as TaskPriority)
                      }
                      className="priority-select"
                      style={{
                        backgroundColor: "var(--select-bg)",
                        borderColor: "var(--select-border)",
                        color: "var(--select-text)",
                      }}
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
                    <label className="flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5 uppercase">
                      <UserIcon className="w-3.5 h-3.5" />
                      {t("assignee_label")}
                    </label>
                    <select
                      value={assigneeId}
                      onChange={e => setAssigneeId(e.target.value)}
                      className="dark:border-gray-600 dark:bg-[#313947] w-full border-gray-100 border-[1.5px] rounded-lg px-3 py-2 text-sm focus:outline-none   "
                    >
                      <option value="">{t("not_assigned")}</option>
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
                    <label className="flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5 uppercase">
                      <CalendarIcon className="w-3.5 h-3.5" />
                      {t("due_date_label")}
                    </label>
                    <div className="relative">
                      <input
                        type="date"
                        value={dueDate}
                        onChange={e => setDueDate(e.target.value)}
                        className="dark:border-gray-600 dark:bg-[#313947] w-full border-gray-100 border-[1.5px] rounded-lg px-3 py-2 text-sm focus:outline-none"
                        style={{
                          // CSS для темной темы через style prop
                          colorScheme: "dark",
                        }}
                      />
                      {/* Добавляем CSS через style tag */}
                      <style jsx>{`
                        .dark
                          input[type="date"]::-webkit-calendar-picker-indicator {
                          filter: invert(1);
                          cursor: pointer;
                        }
                        .dark
                          input[type="date"]::-webkit-calendar-picker-indicator:hover {
                          opacity: 0.8;
                        }
                      `}</style>
                    </div>
                  </div>
                )}

                {enabledFields.estimatedHours && (
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5 uppercase">
                      <ClockIcon className="w-3.5 h-3.5" />
                      {t("estimated_hours_label")}
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={estimatedHours}
                      onChange={e => setEstimatedHours(e.target.value)}
                      className="dark:border-gray-600 dark:bg-[#313947] dark:text-gray-400 w-full border-gray-100 border-[1.5px] rounded-lg px-3 py-2 text-sm focus:outline-none   "
                      placeholder="8"
                    />
                  </div>
                )}
              </div>

              {enabledFields.tags && (
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 mb-1.5 uppercase">
                    <TagIcon className="w-3.5 h-3.5" />
                    {t("tags_label")}
                  </label>
                  <input
                    type="text"
                    value={tags}
                    onChange={handleTagsChange}
                    className="dark:border-gray-600 dark:bg-[#313947] w-full border-gray-100 dark:border-gray-600 border-[1.5px] rounded-lg px-3 py-2 text-sm focus:outline-none   "
                    placeholder={t("tags_placeholder")}
                  />
                  <p className="text-xs text-gray-500 mt-1.5">
                    {t("tags_description")}
                  </p>
                </div>
              )}

              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 mb-2 uppercase">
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

              {customFieldsExtended.map(field =>
                renderCustomField(field, "extended")
              )}
            </div>
            {/* STATS: Статистика и метрики */}
            <div className="bg-[#FCFCFC] dark:bg-gray-700 rounded-xl p-5 border-gray-100 dark:border-gray-600 border-[1.5px]">
              <h4 className="flex items-center gap-2 text-xs font-semibold text-gray-700 uppercase tracking-wide dark:text-gray-200 mb-4">
                <ChartBarIcon className="w-4 h-4" />
                {t("stats_title")}
              </h4>

              <div className="grid grid-cols-3 gap-3">
                <div className="dark:border-gray-600 dark:bg-[#313947] bg-white rounded-lg p-3 border-gray-100 dark:border-gray-600 border-[1.5px]">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-gray-500 mb-1.5 dark:text-gray-400">
                    <UserIcon className="w-3.5 h-3.5" />
                    {t("executors_label")}
                  </div>
                  <div className="text-xl font-bold text-gray-900 dark:text-gray-400">
                    {totalExecutors}
                  </div>
                </div>

                <div className="dark:border-gray-600 dark:bg-[#313947] bg-white rounded-lg p-3 border-gray-100 dark:border-gray-600 border-[1.5px]">
                  <div className="dark:text-gray-400 flex items-center gap-1.5 text-xs font-medium text-gray-500 mb-1.5">
                    <CalendarIcon className="w-3.5 h-3.5" />
                    {t("until_deadline_label")}
                  </div>
                  <div className="text-xl font-bold text-gray-900 dark:text-gray-400">
                    {daysUntilDeadline !== null ? (
                      <>
                        {daysUntilDeadline > 0 ? (
                          <span className="text-emerald-600">
                            {t("days_left", { count: daysUntilDeadline })}
                          </span>
                        ) : daysUntilDeadline === 0 ? (
                          <span className="text-amber-600">{t("today")}</span>
                        ) : (
                          <span className="text-red-600">{t("overdue")}</span>
                        )}
                      </>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </div>
                </div>

                <div className="dark:border-gray-600 dark:bg-[#313947] bg-white rounded-lg p-3 border-gray-100 dark:border-gray-600 border-[1.5px]">
                  <div className="dark:text-gray-400 flex items-center gap-1.5 text-xs font-medium text-gray-500 mb-1.5">
                    <ClockIcon className="w-3.5 h-3.5" />
                    {t("estimate_label")}
                  </div>
                  <div className="text-xl font-bold text-gray-900 dark:text-gray-400">
                    {estimatedHours || "—"}{" "}
                    {estimatedHours && (
                      <span className="text-sm">{t("hours_short")}</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Прогресс времени только для ОТОБРАЖЕНИЯ */}
              {dueDate && (
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-300 mb-2">
                    <span>{t("time_progress_label")}</span>
                    <span className="font-medium">
                      {Math.round(timeProgress)}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        timeProgress < 50
                          ? "bg-emerald-500"
                          : timeProgress < 80
                          ? "bg-amber-500"
                          : "bg-red-500"
                      }`}
                      style={{ width: `${timeProgress}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1.5">
                    {t("time_progress_description")}
                  </p>
                </div>
              )}
            </div>

            {/* Кнопки действий */}
            <div className="flex space-x-3 pt-4 border-t justify-between">
              <button type="button" onClick={onClose} className="btn-cancel">
                {t("cancel_button")}
              </button>
              <button type="submit" className="btn-confirm">
                {t("create_task_button")}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
