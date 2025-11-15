"use client";

import { Material, MaterialType } from "@/types";
import {
  DocumentIcon,
  LinkIcon,
  DocumentTextIcon,
  TrashIcon,
  ClipboardDocumentIcon,
  CalendarIcon,
  TagIcon,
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
        return <DocumentIcon className="w-4 h-4" />;
      case MaterialType.LINK:
        return <LinkIcon className="w-4 h-4" />;
      case MaterialType.TEXT:
        return <DocumentTextIcon className="w-4 h-4" />;
    }
  };

  const getTypeColor = (type: MaterialType) => {
    switch (type) {
      case MaterialType.FILE:
        return "text-blue-600 bg-blue-100";
      case MaterialType.LINK:
        return "text-purple-600 bg-purple-100";
      case MaterialType.TEXT:
        return "text-green-600 bg-green-100";
    }
  };

  const handleContentClick = () => {
    if (material.type === MaterialType.LINK) {
      window.open(material.content, "_blank");
    } else if (material.type === MaterialType.TEXT) {
      navigator.clipboard.writeText(material.content);
    } else if (material.type === MaterialType.FILE) {
      console.log("Открытие файла:", material.content);
    }
  };

  const handleCopyContent = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(material.content);
  };

  return (
    <div className="bg-blue-50 rounded-lg border border-blue-100 shadow-sm hover:shadow-md transition-shadow p-3">
      {/* Заголовок и тип */}
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center space-x-2 flex-1 min-w-0">
          <div className={`p-1.5 rounded-full ${getTypeColor(material.type)}`}>
            {getTypeIcon(material.type)}
          </div>
          <div className="min-w-0 flex-1">
            {/* Название связанной задачи */}
            {material._linkedTasksTitle && (
              <div className="text-xs text-blue-700 font-medium truncate">
                {material._linkedTasksTitle}
              </div>
            )}
            {/* Название материала */}
            <h3 className="font-semibold text-gray-900 text-sm truncate">
              {material.name}
            </h3>
          </div>
        </div>

        {/* Кнопка удаления и дата */}
        <div className="flex items-center space-x-2 ml-2">
          <div className="flex items-center space-x-1 text-xs text-gray-500">
            <CalendarIcon className="w-3 h-3" />
            <span>
              {new Date(material.createdAt).toLocaleDateString("ru-RU", {
                day: "2-digit",
                month: "2-digit",
              })}
            </span>
          </div>
          {canDelete && (
            <button
              onClick={onDelete}
              className="p-1 text-gray-400 hover:text-red-500 transition-colors flex-shrink-0"
              title="Удалить материал"
            >
              <TrashIcon className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Описание */}
      {material.description && (
        <p className="text-xs text-gray-600 line-clamp-2 mb-2">
          {material.description}
        </p>
      )}

      {/* Контент */}
      <div
        onClick={handleContentClick}
        className="mb-2 p-2 bg-white rounded border border-blue-200 cursor-pointer hover:bg-blue-100 transition-colors"
      >
        {material.type === MaterialType.LINK ? (
          <div className="flex items-center space-x-2">
            <LinkIcon className="w-3.5 h-3.5 text-purple-500 flex-shrink-0" />
            <span className="text-xs text-purple-600 hover:underline truncate">
              {material.content}
            </span>
          </div>
        ) : material.type === MaterialType.TEXT ? (
          <div className="text-xs text-gray-700 line-clamp-2">
            {material.content}
          </div>
        ) : (
          <div className="flex items-center space-x-2">
            <DocumentIcon className="w-3.5 h-3.5 text-blue-500 flex-shrink-0" />
            <span className="text-xs text-gray-700 truncate">
              {material.content.split("/").pop() || material.content}
            </span>
          </div>
        )}
      </div>

      {/* Теги и действия */}
      <div className="flex items-center justify-between">
        {/* Теги */}
        {materialTags.length > 0 && (
          <div className="flex items-center space-x-1 flex-1 min-w-0">
            <TagIcon className="w-3 h-3 text-gray-400 flex-shrink-0" />
            <div className="flex flex-wrap gap-1 flex-1 min-w-0">
              {materialTags.slice(0, 2).map(tag => (
                <span
                  key={tag}
                  className="px-1.5 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full truncate max-w-[80px]"
                  title={tag}
                >
                  {tag}
                </span>
              ))}
              {materialTags.length > 2 && (
                <span className="px-1.5 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full">
                  +{materialTags.length - 2}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Кнопка копирования */}
        <button
          onClick={handleCopyContent}
          className="flex items-center space-x-1 px-2 py-1 hover:bg-blue-200 rounded transition-colors text-xs text-gray-600 flex-shrink-0 ml-2"
          title="Скопировать содержимое"
        >
          <ClipboardDocumentIcon className="w-3 h-3" />
          <span>Копировать</span>
        </button>
      </div>

      {/* Бейдж шаблона */}
      {material.isTemplate && (
        <div className="absolute top-2 right-2">
          <span className="px-1.5 py-0.5 bg-yellow-100 text-yellow-800 text-xs font-medium rounded-full">
            Шаблон
          </span>
        </div>
      )}
    </div>
  );
}
