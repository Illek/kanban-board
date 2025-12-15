"use client";

import { Material, MaterialType } from "@/types";
import {
  DocumentIcon,
  PhotoIcon,
  ArrowTopRightOnSquareIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import { useState } from "react";
import { useTranslation } from "react-i18next";

interface TaskFileListProps {
  materials: Material[];
  onDelete?: (materialId: string) => void;
}

export function TaskFileList({ materials, onDelete }: TaskFileListProps) {
  const { t } = useTranslation("taskFileList");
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

  const getFileName = (material: Material): string => {
    return material.content.split("/").pop() || material.content;
  };

  const handleFileClick = (material: Material) => {
    if (material.type === MaterialType.FILE) {
      const fileName = getFileName(material);
      if (isImageFile(fileName)) {
        setImageModal({
          isOpen: true,
          src: material.content,
          name: material.name,
        });
      } else {
        // Для не-изображений открываем в новой вкладке
        window.open(material.content, "_blank");
      }
    } else if (material.type === MaterialType.LINK) {
      window.open(material.content, "_blank");
    }
  };

  const getFileIcon = (material: Material) => {
    if (material.type === MaterialType.LINK) {
      return <ArrowTopRightOnSquareIcon className="w-4 h-4 text-purple-500" />;
    }

    const fileName = getFileName(material);
    if (isImageFile(fileName)) {
      return <PhotoIcon className="w-4 h-4 text-pink-500" />;
    }

    return <DocumentIcon className="w-4 h-4 text-blue-500" />;
  };

  const getDisplayName = (material: Material): string => {
    if (material.type === MaterialType.FILE) {
      return getFileName(material);
    }
    return material.content;
  };

  const handleDelete = (e: React.MouseEvent, materialId: string) => {
    e.stopPropagation();
    if (onDelete) {
      onDelete(materialId);
    }
  };

  return (
    <>
      <div className="space-y-2">
        {materials.map(material => (
          <div
            key={material.id}
            onClick={() => handleFileClick(material)}
            className="flex items-center justify-between p-3 bg-gray-100 dark:bg-gray-600 rounded-lg border border-gray-200 dark:border-gray-500 hover:bg-gray-200 dark:hover:bg-gray-500 cursor-pointer transition-colors group"
          >
            <div className="flex items-center space-x-3 flex-1 min-w-0">
              {getFileIcon(material)}
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                  {getDisplayName(material)}
                </div>
                {material.name !== getDisplayName(material) && (
                  <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    {material.name}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center space-x-2 flex-shrink-0 ml-2">
              <div className="text-xs text-gray-400 dark:text-gray-500">
                {new Date(material.createdAt).toLocaleDateString()}
              </div>

              {onDelete && (
                <button
                  type="button"
                  onClick={e => handleDelete(e, material.id)}
                  className="p-1 text-gray-500 dark:text-gray-400 hover:text-red-500 dark:hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                  title={t("delete_file_tooltip")}
                >
                  <TrashIcon className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Модалка для просмотра изображений */}
      {imageModal && (
        <div
          className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4"
          onClick={() => setImageModal(null)}
        >
          <div
            className="max-w-4xl max-h-full bg-white dark:bg-[#313947] rounded-lg overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="p-4 border-b border-gray-200 dark:border-gray-600 flex items-center justify-between">
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">
                {imageModal.name}
              </h3>
              <button
                onClick={() => setImageModal(null)}
                className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 text-2xl transition-colors"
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
    </>
  );
}
