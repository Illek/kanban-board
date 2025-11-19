"use client";

import { useState, useEffect } from "react";
import { Material, MaterialType, Board, Task } from "@/types";
import {
  XMarkIcon,
  DocumentIcon,
  LinkIcon,
  DocumentTextIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CloudArrowUpIcon,
} from "@heroicons/react/24/outline";
import { useTranslation } from "react-i18next";

interface MaterialCreateModalProps {
  onSubmit: (materialData: Partial<Material>) => void;
  onClose: () => void;
  currentUser: any;
}

// 🔄 ОПРЕДЕЛЯЕМ НОВЫЕ ТИПЫ
enum CustomMaterialType {
  SPECIFICATION = "SPECIFICATION", // ТЗ
  RESULT = "RESULT", // Результат
}

export function MaterialCreateModal({
  onSubmit,
  onClose,
  currentUser,
}: MaterialCreateModalProps) {
  const { t } = useTranslation("materialCreateModal");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<CustomMaterialType>(
    CustomMaterialType.SPECIFICATION
  );
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");
  const [selectedTaskId, setSelectedTaskId] = useState<string>("");
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);

  // Состояния для выбора задач
  const [boards, setBoards] = useState<Board[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [expandedBoards, setExpandedBoards] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // Загружаем доски и задачи при открытии модалки
  useEffect(() => {
    loadBoardsAndTasks();
  }, []);

  const loadBoardsAndTasks = async () => {
    setIsLoading(true);
    try {
      const [boardsRes, tasksRes] = await Promise.all([
        fetch("/api/boards"),
        fetch("/api/tasks"),
      ]);

      const boardsData = await boardsRes.json();
      const tasksData = await tasksRes.json();

      if (boardsData.success) setBoards(boardsData.data);
      if (tasksData.success) setTasks(tasksData.data);
    } catch (error) {
      console.error("Ошибка загрузки данных:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleBoard = (boardId: string) => {
    setExpandedBoards(prev => {
      const newSet = new Set(prev);
      if (newSet.has(boardId)) {
        newSet.delete(boardId);
      } else {
        newSet.add(boardId);
      }
      return newSet;
    });
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      setPendingFiles(prev => [...prev, ...filesArray]);

      // Если выбраны файлы, автоматически ставим тип "Результат"
      if (filesArray.length > 0) {
        setType(CustomMaterialType.RESULT);
      }

      // Сбрасываем input чтобы можно было выбрать те же файлы снова
      if (e.target) (e.target as HTMLInputElement).value = "";
    }
  };

  const removeFile = (index: number) => {
    setPendingFiles(prev => prev.filter((_, i) => i !== index));
  };

  const uploadFiles = async (): Promise<Material[]> => {
    if (pendingFiles.length === 0) return [];

    const uploadedMaterials: Material[] = [];
    setIsUploading(true);

    try {
      for (const file of pendingFiles) {
        const formData = new FormData();
        formData.append("file", file);
        if (currentUser?.id) formData.append("userId", currentUser.id);

        // Передаем taskId и название материала в загрузку файлов
        if (selectedTaskId) formData.append("taskId", selectedTaskId);
        if (name.trim()) formData.append("materialName", name.trim());

        const response = await fetch("/api/materials/upload", {
          method: "POST",
          body: formData,
        });

        const data = await response.json();
        if (data.success && data.material) {
          uploadedMaterials.push(data.material);
        } else {
          throw new Error(data.error || t("upload_error"));
        }
      }
    } catch (error) {
      console.error("Ошибка загрузки файлов:", error);
      throw error;
    } finally {
      setIsUploading(false);
    }

    return uploadedMaterials;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      alert(t("name_required"));
      return;
    }

    if (pendingFiles.length === 0 && !content.trim()) {
      alert(t("content_required"));
      return;
    }

    try {
      // Если есть файлы - загружаем их и создаем материалы через upload endpoint
      if (pendingFiles.length > 0) {
        const uploadedMaterials = await uploadFiles();

        // Обновляем названия загруженных материалов
        for (const material of uploadedMaterials) {
          await fetch(`/api/materials/${material.id}`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              name: name.trim(),
              description: description.trim() || undefined,
              tags: tags
                ? JSON.stringify(
                    tags
                      .split(",")
                      .map(tag => tag.trim())
                      .filter(Boolean)
                  )
                : "[]",
            }),
          });
        }
      }
      // Если это текстовый материал (без файлов) - создаем через основной endpoint
      else if (content.trim()) {
        const materialType = MaterialType.TEXT;

        const materialData: Partial<Material> = {
          name: name.trim(),
          description: description.trim() || undefined,
          type: materialType,
          content: content.trim(),
          tags: JSON.stringify(
            tags
              ? tags
                  .split(",")
                  .map(tag => tag.trim())
                  .filter(Boolean)
              : []
          ),
          taskId: selectedTaskId || undefined,
          isTemplate: false,
        };

        await onSubmit(materialData);
      }

      onClose();
    } catch (error) {
      alert(t("creation_error"));
    }
  };

  const getTypeIcon = (materialType: CustomMaterialType) => {
    switch (materialType) {
      case CustomMaterialType.SPECIFICATION:
        return <DocumentTextIcon className="w-5 h-5" />;
      case CustomMaterialType.RESULT:
        return <CloudArrowUpIcon className="w-5 h-5" />;
      default:
        return <DocumentIcon className="w-5 h-5" />;
    }
  };

  const getTypeLabel = (materialType: CustomMaterialType) => {
    switch (materialType) {
      case CustomMaterialType.SPECIFICATION:
        return t("type_specification");
      case CustomMaterialType.RESULT:
        return t("type_result");
      default:
        return materialType;
    }
  };

  const getTypeDescription = (materialType: CustomMaterialType) => {
    switch (materialType) {
      case CustomMaterialType.SPECIFICATION:
        return t("type_specification_description");
      case CustomMaterialType.RESULT:
        return t("type_result_description");
      default:
        return "";
    }
  };

  // Группируем задачи по доскам
  const tasksByBoard = boards.map(board => ({
    board,
    tasks: tasks.filter(task => task.boardId === board.id),
  }));

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Заголовок */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">
            {t("modal_title")}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <XMarkIcon className="w-6 h-6" />
          </button>
        </div>

        {/* Форма */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Название */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t("name_label")} *
            </label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder={t("name_placeholder")}
              required
            />
          </div>

          {/* Описание */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t("description_label")}
            </label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={3}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder={t("description_placeholder")}
            />
          </div>

          {/* Тип материала */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t("type_label")} *
            </label>
            <div className="grid grid-cols-2 gap-3">
              {Object.values(CustomMaterialType).map(materialType => (
                <label
                  key={materialType}
                  className={`relative flex items-center space-x-3 p-4 border rounded-lg cursor-pointer transition-colors ${
                    type === materialType
                      ? "border-blue-500 bg-blue-50 text-blue-700"
                      : "border-gray-300 hover:border-gray-400"
                  }`}
                >
                  <input
                    type="radio"
                    value={materialType}
                    checked={type === materialType}
                    onChange={e =>
                      setType(e.target.value as CustomMaterialType)
                    }
                    className="sr-only"
                  />
                  <div
                    className={`${
                      type === materialType ? "text-blue-600" : "text-gray-400"
                    }`}
                  >
                    {getTypeIcon(materialType)}
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-medium">
                      {getTypeLabel(materialType)}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {getTypeDescription(materialType)}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Загрузка файлов */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t("files_label")}
            </label>
            <div className="border-2 border-dashed border-gray-300 rounded-md p-4">
              <input
                type="file"
                multiple
                onChange={handleFileSelect}
                className="hidden"
                id="file-upload"
              />
              <label
                htmlFor="file-upload"
                className="flex flex-col items-center justify-center cursor-pointer p-4 hover:bg-gray-50 rounded-md"
              >
                <CloudArrowUpIcon className="w-8 h-8 text-gray-400 mb-2" />
                <span className="text-sm text-gray-600">
                  {t("file_upload_text")}
                </span>
                <span className="text-xs text-gray-500 mt-1">
                  {t("file_upload_supported")}
                </span>
              </label>

              {/* Список выбранных файлов */}
              {pendingFiles.length > 0 && (
                <div className="mt-4 space-y-2">
                  <p className="text-sm font-medium text-gray-700">
                    {t("selected_files", { count: pendingFiles.length })}
                  </p>
                  {pendingFiles.map((file, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between bg-gray-50 rounded-md px-3 py-2"
                    >
                      <span className="text-sm text-gray-600 truncate flex-1">
                        {file.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFile(index)}
                        className="text-red-500 hover:text-red-700 ml-2"
                      >
                        <XMarkIcon className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Текстовое содержимое (для ТЗ) */}
          {type === CustomMaterialType.SPECIFICATION && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t("content_label")} *
              </label>
              <textarea
                value={content}
                onChange={e => setContent(e.target.value)}
                rows={6}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder={t("content_placeholder")}
                required={pendingFiles.length === 0}
              />
            </div>
          )}

          {/* Теги */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t("tags_label")}
            </label>
            <input
              type="text"
              value={tags}
              onChange={e => setTags(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder={t("tags_placeholder")}
            />
            <p className="text-xs text-gray-500 mt-1">
              {t("tags_description")}
            </p>
          </div>

          {/* Выбор задачи для привязки */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t("attach_task_label")}
            </label>
            <div className="border border-gray-300 rounded-md max-h-60 overflow-y-auto">
              {isLoading ? (
                <div className="p-4 text-center text-gray-500">
                  {t("loading_tasks")}
                </div>
              ) : (
                <div className="divide-y divide-gray-200">
                  {tasksByBoard.map(({ board, tasks }) => (
                    <div key={board.id}>
                      <button
                        type="button"
                        onClick={() => toggleBoard(board.id)}
                        className="w-full px-4 py-3 text-left hover:bg-gray-50 flex items-center justify-between"
                      >
                        <span className="font-medium text-gray-900">
                          {board.name}
                        </span>
                        {expandedBoards.has(board.id) ? (
                          <ChevronDownIcon className="w-4 h-4 text-gray-400" />
                        ) : (
                          <ChevronRightIcon className="w-4 h-4 text-gray-400" />
                        )}
                      </button>

                      {expandedBoards.has(board.id) && (
                        <div className="bg-gray-50 border-t">
                          {tasks.length === 0 ? (
                            <div className="px-6 py-3 text-sm text-gray-500">
                              {t("no_tasks_in_board")}
                            </div>
                          ) : (
                            tasks.map(task => (
                              <label
                                key={task.id}
                                className="flex items-center px-6 py-3 hover:bg-gray-100 cursor-pointer"
                              >
                                <input
                                  type="radio"
                                  name="selectedTask"
                                  value={task.id}
                                  checked={selectedTaskId === task.id}
                                  onChange={e =>
                                    setSelectedTaskId(e.target.value)
                                  }
                                  className="mr-3"
                                />
                                <span className="text-sm text-gray-700">
                                  {task.title}
                                </span>
                              </label>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
            {selectedTaskId && (
              <p className="text-xs text-green-600 mt-2">
                {t("material_will_be_attached")}
              </p>
            )}
          </div>

          {/* Кнопки */}
          <div className="flex space-x-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
              disabled={isUploading}
            >
              {t("cancel_button")}
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center justify-center"
              disabled={isUploading}
            >
              {isUploading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  {t("uploading_button")}
                </>
              ) : (
                t("create_material_button")
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
