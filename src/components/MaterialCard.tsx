"use client";

import { Material, MaterialType } from "@/types";
import {
  DocumentIcon,
  LinkIcon,
  DocumentTextIcon,
  TrashIcon,
  ClipboardDocumentIcon,
  CalendarIcon,
} from "@heroicons/react/24/outline";

interface MaterialCardProps {
  material: Material;
  onDelete: () => void;
  canDelete: boolean;
}

export function MaterialCard({
  material,
  onDelete,
  canDelete,
}: MaterialCardProps) {
  // Парсим теги из JSON строки
  const parseTags = (tags: string): string[] => {
    try {
      return JSON.parse(tags);
    } catch {
      return [];
    }
  };

  const materialTags = parseTags(material.tags);

  const getTypeIcon = (type: MaterialType) => {
    switch (type) {
      case MaterialType.FILE:
        return <DocumentIcon className="w-5 h-5" />;
      case MaterialType.LINK:
        return <LinkIcon className="w-5 h-5" />;
      case MaterialType.TEXT:
        return <DocumentTextIcon className="w-5 h-5" />;
    }
  };

  const getTypeLabel = (type: MaterialType) => {
    switch (type) {
      case MaterialType.FILE:
        return "Файл";
      case MaterialType.LINK:
        return "Ссылка";
      case MaterialType.TEXT:
        return "Текст";
    }
  };

  const getTypeColor = (type: MaterialType) => {
    switch (type) {
      case MaterialType.FILE:
        return "text-blue-600 bg-blue-50";
      case MaterialType.LINK:
        return "text-purple-600 bg-purple-50";
      case MaterialType.TEXT:
        return "text-green-600 bg-green-50";
    }
  };

  const handleContentClick = () => {
    if (material.type === MaterialType.LINK) {
      // Открываем ссылку в новой вкладке
      window.open(material.content, "_blank");
    } else if (material.type === MaterialType.TEXT) {
      // Копируем текст в буфер обмена
      navigator.clipboard.writeText(material.content);
      // Здесь можно добавить уведомление о копировании
    } else if (material.type === MaterialType.FILE) {
      // Для файлов можно добавить загрузку или просмотр
      console.log("Открытие файла:", material.content);
    }
  };

  const handleCopyContent = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(material.content);
    // Здесь можно добавить уведомление о копировании
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
      {/* Заголовок карточки */}
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center space-x-2 mb-2">
              <div className={`p-1 rounded ${getTypeColor(material.type)}`}>
                {getTypeIcon(material.type)}
              </div>
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                {getTypeLabel(material.type)}
              </span>
              {material.isTemplate && (
                <span className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs font-medium rounded-full">
                  Шаблон
                </span>
              )}
            </div>
            {/* Рендер названия задачи */}
            {material._linkedTasksTitle && (
              <div className="text-s text-gray-700">
                Задача: {material._linkedTasksTitle}
              </div>
            )}

            <h3 className="font-semibold text-gray-900 line-clamp-2 mb-1">
              {material.name}
            </h3>

            {material.description && (
              <p className="text-sm text-gray-600 line-clamp-2">
                {material.description}
              </p>
            )}
          </div>

          {/* Кнопка удаления */}
          {canDelete && (
            <button
              onClick={onDelete}
              className="p-1 text-gray-400 hover:text-red-500 transition-colors"
              title="Удалить материал"
            >
              <TrashIcon className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Содержимое */}
      <div className="p-4">
        {/* Превью контента */}
        <div
          onClick={handleContentClick}
          className="mb-3 p-3 bg-gray-50 rounded border cursor-pointer hover:bg-gray-100 transition-colors"
        >
          {material.type === MaterialType.LINK ? (
            <div className="flex items-center space-x-2">
              <LinkIcon className="w-4 h-4 text-purple-500 flex-shrink-0" />
              <span className="text-sm text-purple-600 hover:underline truncate">
                {material.content}
              </span>
            </div>
          ) : material.type === MaterialType.TEXT ? (
            <div className="text-sm text-gray-700 line-clamp-3">
              {material.content}
            </div>
          ) : (
            <div className="flex items-center space-x-2">
              <DocumentIcon className="w-4 h-4 text-blue-500 flex-shrink-0" />
              <span className="text-sm text-gray-700 truncate">
                {material.content.split("/").pop() || material.content}
              </span>
            </div>
          )}
        </div>

        {/* Теги */}
        {materialTags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {materialTags.map(tag => (
              <span
                key={tag}
                className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Действия и метаинформация */}
        <div className="flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center space-x-1">
            <CalendarIcon className="w-3 h-3" />
            <span>
              {new Date(material.createdAt).toLocaleDateString("ru-RU", {
                day: "2-digit",
                month: "2-digit",
                year: "2-digit",
              })}
            </span>
          </div>

          <button
            onClick={handleCopyContent}
            className="flex items-center space-x-1 px-2 py-1 hover:bg-gray-100 rounded transition-colors"
            title="Скопировать содержимое"
          >
            <ClipboardDocumentIcon className="w-3 h-3" />
            <span>Копировать</span>
          </button>
        </div>
      </div>
    </div>
  );
}
