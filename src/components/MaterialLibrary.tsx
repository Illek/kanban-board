"use client";

import { useState, useEffect } from "react";
import { Material, MaterialType, User, UserRole, Task } from "@/types";
import { MaterialCard } from "./MaterialCard";
import { MaterialCreateModal } from "./MaterialCreateModal";
import {
  PlusIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  DocumentIcon,
  LinkIcon,
  DocumentTextIcon,
  XMarkIcon,
  ChevronDownIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";
import { useTranslation } from "react-i18next";

interface MaterialLibraryProps {
  currentUser: User | null;
}

// 🔄 ОПРЕДЕЛЯЕМ НОВЫЕ ТИПЫ ДЛЯ ФИЛЬТРАЦИИ
enum CustomMaterialType {
  ALL = "all",
  SPECIFICATION = "SPECIFICATION",
  RESULT = "RESULT",
}

export function MaterialLibrary({ currentUser }: MaterialLibraryProps) {
  const { t } = useTranslation("materialLibrary");
  const [materials, setMaterials] = useState<Material[]>([]);
  const [filteredMaterials, setFilteredMaterials] = useState<Material[]>([]);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Фильтры
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<CustomMaterialType>(CustomMaterialType.ALL);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [isTagsExpanded, setIsTagsExpanded] = useState(false);

  // Все доступные теги
  const [allTags, setAllTags] = useState<string[]>([]);

  // Парсим теги из JSON строки
  const parseTags = (tags: string): string[] => {
    try {
      if (!tags) return [];

      // Если tags уже массив, возвращаем его
      if (Array.isArray(tags)) return tags;

      // Если это JSON строка, парсим
      const parsed = JSON.parse(tags);

      // Убеждаемся, что результат - массив строк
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

  useEffect(() => {
    loadMaterials();
  }, []);

  useEffect(() => {
    filterMaterials();
  }, [materials, searchQuery, selectedType, selectedTags]);

  const loadMaterials = async () => {
    try {
      const response = await fetch("/api/materials");
      const data = await response.json();

      if (data.success) {
        setMaterials(data.data);

        // Собираем все уникальные теги с улучшенной обработкой
        const tags = new Set<string>();
        data.data.forEach((material: Material) => {
          const materialTags = parseTags(material.tags);

          if (Array.isArray(materialTags)) {
            materialTags.forEach(tag => {
              if (typeof tag === "string" && tag.trim().length > 0) {
                tags.add(tag.trim());
              }
            });
          }
        });
        setAllTags(Array.from(tags).sort());
      }
    } catch (error) {
      console.error("Ошибка при загрузке материалов:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const filterMaterials = () => {
    let filtered = materials;

    // 🔍 ПОИСК ПО ТРЕМ ПАРАМЕТРАМ: название материала, название задачи, теги
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(material => {
        const materialTags = parseTags(material.tags);
        const taskTitle = material._linkedTasksTitle || "";

        return (
          material.name.toLowerCase().includes(query) ||
          material.description?.toLowerCase().includes(query) ||
          taskTitle.toLowerCase().includes(query) ||
          materialTags.some(tag => tag.toLowerCase().includes(query))
        );
      });
    }

    // Фильтр по типу
    if (selectedType !== CustomMaterialType.ALL) {
      filtered = filtered.filter(material => {
        // Определяем тип материала для фильтрации
        if (selectedType === CustomMaterialType.SPECIFICATION) {
          return material.type === MaterialType.TEXT;
        } else if (selectedType === CustomMaterialType.RESULT) {
          return material.type === MaterialType.FILE || material.type === MaterialType.LINK;
        }
        return true;
      });
    }

    // Фильтр по тегам
    if (selectedTags.length > 0) {
      filtered = filtered.filter(material => {
        const materialTags = parseTags(material.tags);
        return selectedTags.some(tag => materialTags.includes(tag));
      });
    }

    setFilteredMaterials(filtered);
  };

  const handleCreateMaterial = async (materialData: Partial<Material>) => {
    if (!currentUser) return;

    try {
      const response = await fetch("/api/materials", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...materialData,
          createdBy: currentUser.id,
        }),
      });

      const data = await response.json();
      if (data.success) {
        setMaterials(prev => [data.data, ...prev]);
        setIsCreateModalOpen(false);
      }
    } catch (error) {
      console.error("Ошибка при создании материала:", error);
    }
  };

  const handleDeleteMaterial = async (materialId: string) => {
    if (!confirm(t("delete_material_confirm"))) return;

    try {
      const response = await fetch(`/api/materials?id=${materialId}`, {
        method: "DELETE",
        headers: {
          "x-user-id": currentUser?.id || "",
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        setMaterials(prev => prev.filter(m => m.id !== materialId));
      } else {
        const data = await response.json().catch(() => ({}));
        console.error("Ошибка при удалении:", data);
        alert(t("delete_material_error"));
      }
    } catch (error) {
      console.error("Ошибка при удалении материала:", error);
      alert(t("delete_material_failed"));
    }
  };

  const toggleTag = (tag: string) => {
    setSelectedTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const resetFilters = () => {
    setSelectedType(CustomMaterialType.ALL);
    setSelectedTags([]);
    setIsTagsExpanded(false);
    // searchQuery не сбрасываем, как просили
  };

  const getTypeLabel = (type: CustomMaterialType) => {
    switch (type) {
      case CustomMaterialType.ALL:
        return "Все типы";
      case CustomMaterialType.SPECIFICATION:
        return "ТЗ";
      case CustomMaterialType.RESULT:
        return "Результат";
      default:
        return type;
    }
  };

  // Статистика для компактного отображения
  const totalMaterials = materials.length;
  const specificationsCount = materials.filter(m => m.type === MaterialType.TEXT).length;
  const resultsCount = materials.filter(m => m.type === MaterialType.FILE || m.type === MaterialType.LINK).length;
  const foundCount = filteredMaterials.length;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Заголовок и кнопка создания */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            {t("page_title")}
          </h2>
          <p className="text-gray-600 mt-1">{t("page_description")}</p>
        </div>

        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <PlusIcon className="w-5 h-5" />
          <span>{t("add_material_button")}</span>
        </button>
      </div>

      {/* Компактная область фильтров и статистики */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        {/* Первый ряд: Поиск + Типы материалов + Статистика */}
        <div className="flex items-start justify-between mb-4">
          {/* Поиск - уменьшенная ширина */}
          <div className="flex-1 max-w-md">
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder={t("search_placeholder")}
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Типы материалов */}
          <div className="flex-1 max-w-md">
            <div className="flex items-center gap-2">
              <FunnelIcon className="w-5 h-5 text-gray-500 flex-shrink-0" />
              <span className="text-sm font-medium text-gray-700 flex-shrink-0">
                Тип:
              </span>
              <div className="flex flex-wrap gap-2">
                {Object.values(CustomMaterialType).map(type => (
                  <button
                    key={type}
                    onClick={() => setSelectedType(type)}
                    className={`px-3 py-1.5 text-sm rounded-lg transition-colors border ${
                      selectedType === type
                        ? "bg-blue-100 text-blue-800 border-blue-300"
                        : "bg-gray-100 text-gray-700 border-gray-300 hover:bg-gray-200"
                    }`}
                  >
                    {getTypeLabel(type)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Компактная статистика - два столбца */}
          <div className="flex-1 max-w-xs">
            <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
              <div className="text-gray-600">{t("total_materials")}:</div>
              <div className="font-bold text-gray-900 text-right">{totalMaterials}</div>
              
              <div className="text-gray-600">{t("found")}:</div>
              <div className="font-bold text-gray-900 text-right">{foundCount}</div>
              
              <div className="text-gray-600">{t("specification")}:</div>
              <div className="font-bold text-gray-900 text-right">{specificationsCount}</div>
              
              <div className="text-gray-600">{t("")}:</div>
              <div className="font-bold text-gray-900 text-right">{resultsCount}</div>
            </div>
          </div>
        </div>

        {/* Второй ряд: Теги с возможностью развернуть */}
        <div className="flex items-start gap-4 pt-4 border-t border-gray-200">
          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="text-sm font-medium text-gray-700">
              {t("tags_label")}:
            </span>
            <button
              onClick={() => setIsTagsExpanded(!isTagsExpanded)}
              className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800"
            >
              {isTagsExpanded ? "Свернуть" : "Все теги"}
              <ChevronDownIcon 
                className={`w-4 h-4 transition-transform ${isTagsExpanded ? "rotate-180" : ""}`} 
              />
            </button>
          </div>
          
          <div className={`flex-1 transition-all duration-300 ${isTagsExpanded ? '' : 'max-h-20 overflow-hidden'}`}>
            <div className="flex flex-wrap gap-1">
              {allTags.map(tag => (
                <button
                  key={tag}
                  onClick={() => toggleTag(tag)}
                  className={`px-2 py-1 text-xs rounded-full transition-colors ${
                    selectedTags.includes(tag)
                      ? "bg-blue-100 text-blue-800 border-blue-200"
                      : "bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-200"
                  } border`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Кнопка сброса фильтров */}
          <button
            onClick={resetFilters}
            className="flex items-center gap-1 px-3 py-1.5 text-sm text-gray-600 hover:text-gray-800 bg-gray-100 hover:bg-gray-200 rounded-lg border border-gray-300 transition-colors flex-shrink-0"
          >
            <XMarkIcon className="w-4 h-4" />
            Сбросить фильтры
          </button>
        </div>
      </div>

      {/* Список материалов */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredMaterials.map(material => (
          <MaterialCard
            key={material.id}
            material={material}
            onDelete={() => handleDeleteMaterial(material.id)}
            canDelete={
              currentUser?.id === material.createdBy ||
              currentUser?.role === UserRole.ADMIN
            }
          />
        ))}
      </div>

      {/* Пустое состояние */}
      {filteredMaterials.length === 0 && (
        <div className="text-center py-12">
          <DocumentIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {materials.length === 0 ? t("no_materials") : t("nothing_found")}
          </h3>
          <p className="text-gray-500 mb-4">
            {materials.length === 0
              ? t("create_first_material")
              : t("try_changing_search")}
          </p>
          {materials.length === 0 && (
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <PlusIcon className="w-5 h-5" />
              <span>{t("add_material_button")}</span>
            </button>
          )}
        </div>
      )}

      {/* Модальное окно создания материала */}
      {isCreateModalOpen && (
        <MaterialCreateModal
          onSubmit={handleCreateMaterial}
          onClose={() => setIsCreateModalOpen(false)}
          currentUser={currentUser}
        />
      )}
    </div>
  );
}