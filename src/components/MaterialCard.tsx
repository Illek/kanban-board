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
  ArrowDownTrayIcon,
  PhotoIcon,
} from "@heroicons/react/24/outline";
import { useState } from "react";
import { useTranslation } from "react-i18next";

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
  const { t } = useTranslation("materialCard");
  // Парсим теги из JSON строки
  const parseTags = (tags: string): string[] => {
    try {
      if (!tags) return [];

      if (Array.isArray(tags)) return tags;

      const parsed = JSON.parse(tags);

      if (Array.isArray(parsed)) {
        return parsed.filter(
          tag => typeof tag === "string" && tag.trim().length > 0
        );
      }

      return [];
    } catch {
      return [];
    }
  };

  const materialTags = parseTags(material.tags);
  const [imageError, setImageError] = useState(false);
  const [imageModal, setImageModal] = useState<{
    isOpen: boolean;
    src: string;
    name: string;
  } | null>(null);

  // Проверяем, является ли файл изображением
  const isImageFile = (fileName: string): boolean => {
    const imageExtensions = [
      ".jpg",
      ".jpeg",
      ".png",
      ".gif",
      ".bmp",
      ".webp",
      ".svg",
    ];
    return imageExtensions.some(ext => fileName.toLowerCase().endsWith(ext));
  };

  // Получаем имя файла из content
  const getFileName = (): string => {
    return material.content.split("/").pop() || material.content;
  };

  const getTypeIcon = (type: MaterialType) => {
    switch (type) {
      case MaterialType.FILE:
        // Для файлов показываем иконку фото если это изображение
        if (isImageFile(getFileName())) {
          return <PhotoIcon className="w-4 h-4" />;
        }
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
        // Для изображений используем другой цвет
        if (isImageFile(getFileName())) {
          return "text-pink-600 bg-pink-100";
        }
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
      const fileName = getFileName();
      if (isImageFile(fileName)) {
        // Для изображений открываем модалку
        setImageModal({
          isOpen: true,
          src: material.content,
          name: material.name,
        });
      } else {
        // Для других файлов открываем в новой вкладке
        window.open(material.content, "_blank");
      }
    }
  };

  const handleCopyContent = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(material.content);
  };

  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation();

    if (material.type === MaterialType.FILE) {
      const link = document.createElement("a");
      link.href = material.content;
      link.download = getFileName();
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else if (material.type === MaterialType.TEXT) {
      const blob = new Blob([material.content], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${material.name}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } else if (material.type === MaterialType.LINK) {
      // Для ссылок копируем URL
      navigator.clipboard.writeText(material.content);
    }
  };

  // Рендерим превью в зависимости от типа контента
  const renderContentPreview = () => {
    if (material.type === MaterialType.LINK) {
      return (
        <div className="flex items-center space-x-2">
          <LinkIcon className="w-3.5 h-3.5 text-purple-500 flex-shrink-0" />
          <span className="text-xs text-purple-600 hover:underline truncate">
            {material.content}
          </span>
        </div>
      );
    }

    if (material.type === MaterialType.TEXT) {
      return (
        <div className="text-xs text-gray-700 line-clamp-3">
          {material.content}
        </div>
      );
    }

    if (material.type === MaterialType.FILE) {
      const fileName = getFileName();
      const isImage = isImageFile(fileName);

      if (isImage && !imageError) {
        return (
          <div className="flex flex-col space-y-2">
            {/* Уменьшенное превью изображения */}
            <div className="relative h-20 bg-gray-100 rounded overflow-hidden cursor-pointer">
              <img
                src={material.content}
                alt={material.name}
                className="w-full h-full object-cover"
                onError={() => setImageError(true)}
              />
            </div>
            {/* Название файла под превью */}
            <span className="text-xs text-gray-600 truncate text-center">
              {fileName}
            </span>
          </div>
        );
      }

      // Для не-изображений или если загрузка изображения не удалась
      return (
        <div className="flex items-center space-x-2">
          <DocumentIcon className="w-3.5 h-3.5 text-blue-500 flex-shrink-0" />
          <span className="text-xs text-gray-700 truncate">{fileName}</span>
        </div>
      );
    }

    return null;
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
                {t("task_label")}: {material._linkedTasksTitle}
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
              title={t("delete_material_title")}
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

      {/* Контент с превью */}
      <div
        onClick={handleContentClick}
        className="mb-2 p-2 bg-white rounded border border-blue-200 cursor-pointer hover:bg-blue-100 transition-colors"
      >
        {renderContentPreview()}
      </div>

      {/* Теги - ВСЕГДА показываем если есть теги */}
      {materialTags.length > 0 && (
        <div className="mb-2 flex items-start space-x-1">
          <TagIcon className="w-3 h-3 text-gray-400 flex-shrink-0 mt-0.5" />
          <div className="flex flex-wrap gap-1 flex-1">
            {materialTags.map(tag => (
              <span
                key={tag}
                className="px-1.5 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full truncate max-w-[80px]"
                title={tag}
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Кнопки действий */}
      <div className="flex items-center justify-end space-x-2">
        <button
          onClick={handleCopyContent}
          className="flex items-center space-x-1 px-2 py-1 hover:bg-blue-200 rounded transition-colors text-xs text-gray-600"
          title={t("copy_content_title")}
        >
          <ClipboardDocumentIcon className="w-3 h-3" />
          <span>{t("copy_button")}</span>
        </button>

        <button
          onClick={handleDownload}
          className="flex items-center space-x-1 px-2 py-1 hover:bg-blue-200 rounded transition-colors text-xs text-gray-600"
          title={t("download_material_title")}
        >
          <ArrowDownTrayIcon className="w-3 h-3" />
          <span>{t("download_button")}</span>
        </button>
      </div>

      {/* Бейдж шаблона */}
      {material.isTemplate && (
        <div className="absolute top-2 right-2">
          <span className="px-1.5 py-0.5 bg-yellow-100 text-yellow-800 text-xs font-medium rounded-full">
            {t("template_badge")}
          </span>
        </div>
      )}

      {/* Модалка для просмотра изображений */}
      {imageModal && (
        <div
          className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4"
          onClick={() => setImageModal(null)}
        >
          <div
            className="max-w-4xl max-h-full bg-white rounded-lg overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-medium text-gray-900">
                {imageModal.name}
              </h3>
              <button
                onClick={() => setImageModal(null)}
                className="text-gray-400 hover:text-gray-600 text-2xl"
              >
                ×
              </button>
            </div>
            <div className="p-4 max-h-[80vh] overflow-auto">
              <img
                src={imageModal.src}
                alt={imageModal.name}
                className="max-w-full max-h-full object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
