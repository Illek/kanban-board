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

  const getFileName = (): string => {
    return material.content.split("/").pop() || material.content;
  };

  const getTypeIcon = (type: MaterialType) => {
    switch (type) {
      case MaterialType.FILE:
        if (isImageFile(getFileName())) {
          return <PhotoIcon className="w-5 h-5" />;
        }
        return <DocumentIcon className="w-5 h-5" />;
      case MaterialType.LINK:
        return <LinkIcon className="w-5 h-5" />;
      case MaterialType.TEXT:
        return <DocumentTextIcon className="w-5 h-5" />;
    }
  };

  const getTypeColor = (type: MaterialType) => {
    switch (type) {
      case MaterialType.FILE:
        if (isImageFile(getFileName())) {
          return "text-pink-400 bg-pink-500/10";
        }
        return "text-blue-400 bg-blue-500/10";
      case MaterialType.LINK:
        return "text-purple-400 bg-purple-500/10";
      case MaterialType.TEXT:
        return "text-green-400 bg-green-500/10";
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
        setImageModal({
          isOpen: true,
          src: material.content,
          name: material.name,
        });
      } else {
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
      navigator.clipboard.writeText(material.content);
    }
  };

  const renderPreview = () => {
    if (material.type === MaterialType.FILE) {
      const fileName = getFileName();
      const isImage = isImageFile(fileName);

      if (isImage && !imageError) {
        return (
          <img
            src={material.content}
            alt={material.name}
            className="w-full h-full object-cover"
            onError={() => setImageError(true)}
          />
        );
      }

      return (
        <div className="w-full h-full flex items-center justify-center">
          <DocumentIcon className="w-8 h-8 text-gray-500" />
        </div>
      );
    }

    if (material.type === MaterialType.LINK) {
      return (
        <div className="w-full h-full flex items-center justify-center">
          <LinkIcon className="w-8 h-8 text-purple-400" />
        </div>
      );
    }

    if (material.type === MaterialType.TEXT) {
      return (
        <div className="w-full h-full flex items-center justify-center">
          <DocumentTextIcon className="w-8 h-8 text-green-400" />
        </div>
      );
    }

    return null;
  };

  return (
    <div className="relative bg-gray-700 rounded-xl border border-gray-600 hover:border-gray-500 transition-all duration-200 p-4">
      {/* Основной контейнер с превью и информацией */}
      <div className="flex gap-4">
        {/* Превью 65x65 */}
        <div
          onClick={handleContentClick}
          className="w-[65px] h-[65px] flex-shrink-0 bg-gray-600/50 rounded-lg border border-gray-500 overflow-hidden cursor-pointer hover:border-gray-400 transition-colors"
        >
          {renderPreview()}
        </div>

        {/* Правая часть с информацией */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Верхняя строка: иконка типа, название и кнопка удаления */}
          <div className="flex items-start gap-2 mb-2">
            <div
              className={`p-1.5 rounded-lg ${getTypeColor(
                material.type
              )} flex-shrink-0`}
            >
              {getTypeIcon(material.type)}
            </div>

            <div className="flex-1 min-w-0">
              {material._linkedTasksTitle && (
                <div className="text-xs text-blue-400 font-medium truncate mb-0.5">
                  {t("task_label")}: {material._linkedTasksTitle}
                </div>
              )}
              <h3 className="font-semibold text-gray-100 text-sm truncate">
                {material.name}
              </h3>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <div className="flex items-center gap-1 text-xs text-gray-400">
                <CalendarIcon className="w-3.5 h-3.5" />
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
                  className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                  title={t("delete_material_title")}
                >
                  <TrashIcon className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Описание */}
          {material.description && (
            <p className="text-xs text-gray-400 line-clamp-2 mb-2">
              {material.description}
            </p>
          )}

          {/* Теги */}
          {materialTags.length > 0 && (
            <div className="flex items-center gap-1.5 mb-2">
              <TagIcon className="w-3.5 h-3.5 text-gray-500 flex-shrink-0" />
              <div className="flex flex-wrap gap-1.5">
                {materialTags.map(tag => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 bg-gray-600 text-gray-300 text-xs rounded-full truncate max-w-[100px] border border-gray-500"
                    title={tag}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Кнопки действий */}
          <div className="flex items-center gap-2 mt-auto">
            <button
              onClick={handleCopyContent}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-600 hover:bg-gray-500 rounded-lg transition-colors text-xs text-gray-300 border border-gray-500"
              title={t("copy_content_title")}
            >
              <ClipboardDocumentIcon className="w-3.5 h-3.5" />
              <span>{t("copy_button")}</span>
            </button>

            <button
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors text-xs text-gray-300 border border-gray-600"
              title={t("download_material_title")}
            >
              <ArrowDownTrayIcon className="w-3.5 h-3.5" />
              <span>{t("download_button")}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Бейдж шаблона */}
      {material.isTemplate && (
        <div className="absolute top-3 right-3">
          <span className="px-2 py-1 bg-yellow-500/20 text-yellow-400 text-xs font-medium rounded-lg border border-yellow-500/30">
            {t("template_badge")}
          </span>
        </div>
      )}

      {/* Модалка для просмотра изображений */}
      {imageModal && (
        <div
          className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-8"
          onClick={() => setImageModal(null)}
        >
          <div
            className="relative bg-white p-4 rounded-sm shadow-2xl"
            onClick={e => e.stopPropagation()}
            style={{
              maxWidth: "90vw",
              maxHeight: "90vh",
            }}
          >
            <img
              src={imageModal.src}
              alt={imageModal.name}
              className="block max-w-full max-h-[calc(90vh-80px)] object-contain"
              style={{ display: "block" }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
