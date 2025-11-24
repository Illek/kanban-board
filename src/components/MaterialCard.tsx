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
          <DocumentIcon className="w-7 h-7 text-gray-500" />
        </div>
      );
    }

    if (material.type === MaterialType.LINK) {
      return (
        <div className="w-full h-full flex items-center justify-center">
          <LinkIcon className="w-7 h-7 text-purple-400" />
        </div>
      );
    }

    if (material.type === MaterialType.TEXT) {
      return (
        <div className="w-full h-full flex items-center justify-center">
          <DocumentTextIcon className="w-7 h-7 text-green-400" />
        </div>
      );
    }

    return null;
  };

  return (
    <div className="relative bg-gray-700 rounded-xl border border-gray-600 hover:border-gray-500 transition-all duration-200 p-3">
      {/* Grid layout: превью слева, контент справа и снизу */}
      <div className="grid grid-cols-[60px_1fr] gap-3">
        {/* Превью в левом верхнем углу */}
        <div
          onClick={handleContentClick}
          className="w-[60px] h-[60px] bg-gray-600/50 rounded-lg border border-gray-500 overflow-hidden cursor-pointer hover:border-gray-400 transition-colors row-span-2"
        >
          {renderPreview()}
        </div>

        {/* Верхняя правая область: иконка типа, название, дата и удаление */}
        <div className="flex items-start gap-2 min-w-0">
          <div
            className={`p-1 rounded-lg ${getTypeColor(
              material.type
            )} flex-shrink-0`}
          >
            {getTypeIcon(material.type)}
          </div>

          <div className="flex-1 min-w-0">
            {material._linkedTasksTitle && (
              <div className="text-[10px] text-blue-400 font-medium truncate leading-tight">
                {t("task_label")}: {material._linkedTasksTitle}
              </div>
            )}
            <h3 className="font-semibold text-gray-100 text-xs truncate leading-tight">
              {material.name}
            </h3>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <div className="flex items-center gap-0.5 text-[10px] text-gray-400">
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
                className="p-1 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors"
                title={t("delete_material_title")}
              >
                <TrashIcon className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Нижняя правая область: описание и теги */}
        <div className="flex flex-col gap-1.5 min-w-0">
          {material.description && (
            <p className="text-[10px] text-gray-400 line-clamp-2 leading-tight">
              {material.description}
            </p>
          )}

          {materialTags.length > 0 && (
            <div className="flex items-center gap-1">
              <TagIcon className="w-3 h-3 text-gray-500 flex-shrink-0" />
              <div className="flex flex-wrap gap-1">
                {materialTags.map(tag => (
                  <span
                    key={tag}
                    className="px-1.5 py-0.5 bg-gray-600 text-gray-300 text-[10px] rounded-full truncate max-w-[80px] border border-gray-500"
                    title={tag}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Кнопки действий внизу на всю ширину */}
      <div className="flex items-center gap-2 mt-3 pt-2 border-t border-gray-600">
        <button
          onClick={handleCopyContent}
          className="flex-1 flex items-center justify-center gap-1 px-2 py-1 bg-gray-600 hover:bg-gray-500 rounded transition-colors text-[10px] text-gray-300 border border-gray-500"
          title={t("copy_content_title")}
        >
          <ClipboardDocumentIcon className="w-3 h-3" />
          <span>{t("copy_button")}</span>
        </button>

        <button
          onClick={handleDownload}
          className="flex-1 flex items-center justify-center gap-1 px-2 py-1 bg-gray-600 hover:bg-gray-500 rounded transition-colors text-[10px] text-gray-300 border border-gray-500"
          title={t("download_material_title")}
        >
          <ArrowDownTrayIcon className="w-3 h-3" />
          <span>{t("download_button")}</span>
        </button>
      </div>

      {/* Бейдж шаблона */}
      {material.isTemplate && (
        <div className="absolute top-2 right-2">
          <span className="px-1.5 py-0.5 bg-yellow-500/20 text-yellow-400 text-[10px] font-medium rounded border border-yellow-500/30">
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