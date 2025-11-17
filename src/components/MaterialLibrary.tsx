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
} from "@heroicons/react/24/outline";

interface MaterialLibraryProps {
  currentUser: User | null;
}

export function MaterialLibrary({ currentUser }: MaterialLibraryProps) {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [filteredMaterials, setFilteredMaterials] = useState<Material[]>([]);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Фильтры
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<MaterialType | "all">("all");
  const [showTemplatesOnly, setShowTemplatesOnly] = useState(false);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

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
  }, [materials, searchQuery, selectedType, showTemplatesOnly, selectedTags]);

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

          // ДОБАВЬТЕ ЭТУ ПРОВЕРКУ:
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
    if (selectedType !== "all") {
      filtered = filtered.filter(material => material.type === selectedType);
    }

    // Фильтр по шаблонам
    if (showTemplatesOnly) {
      filtered = filtered.filter(material => material.isTemplate);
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

  // Остальные функции остаются без изменений...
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
    if (!confirm("Удалить материал?")) return;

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
        alert("Ошибка при удалении материала");
      }
    } catch (error) {
      console.error("Ошибка при удалении материала:", error);
      alert("Не удалось удалить материал");
    }
  };

  const toggleTag = (tag: string) => {
    setSelectedTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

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

  const getTypeLabel = (type: MaterialType) => {
    switch (type) {
      case MaterialType.FILE:
        return "Файлы";
      case MaterialType.LINK:
        return "Ссылки";
      case MaterialType.TEXT:
        return "Текст";
    }
  };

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
            Хранилище материалов
          </h2>
          <p className="text-gray-600 mt-1">
            Управление файлами, ссылками и документами для проектов
          </p>
        </div>

        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <PlusIcon className="w-5 h-5" />
          <span>Добавить материал</span>
        </button>
      </div>

      {/* Фильтры и поиск */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        {/* Поиск */}
        <div className="relative mb-4">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Поиск по названию, задаче или тегам..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Фильтры */}
        <div className="flex flex-wrap items-center gap-4">
          <FunnelIcon className="w-5 h-5 text-gray-500" />

          {/* Тип материала */}
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium text-gray-700">Тип:</span>
            <select
              value={selectedType}
              onChange={e =>
                setSelectedType(e.target.value as MaterialType | "all")
              }
              className="border border-gray-300 rounded px-3 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="all">Все типы</option>
              {Object.values(MaterialType).map(type => (
                <option key={type} value={type}>
                  {getTypeLabel(type)}
                </option>
              ))}
            </select>
          </div>

          {/* Только шаблоны */}
          <label className="flex items-center space-x-2">
            <input
              type="checkbox"
              checked={showTemplatesOnly}
              onChange={e => setShowTemplatesOnly(e.target.checked)}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-sm text-gray-700">Только шаблоны</span>
          </label>

          {/* Теги */}
          {allTags.length > 0 && (
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-gray-700">Теги:</span>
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
          )}
        </div>
      </div>

      {/* Статистика */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center space-x-2">
            <DocumentIcon className="w-5 h-5 text-blue-500" />
            <span className="text-sm font-medium text-gray-600">
              Всего материалов
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {materials.length}
          </p>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center space-x-2">
            <DocumentTextIcon className="w-5 h-5 text-green-500" />
            <span className="text-sm font-medium text-gray-600">Шаблоны</span>
          </div>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {materials.filter(m => m.isTemplate).length}
          </p>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center space-x-2">
            <LinkIcon className="w-5 h-5 text-purple-500" />
            <span className="text-sm font-medium text-gray-600">Ссылки</span>
          </div>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {materials.filter(m => m.type === MaterialType.LINK).length}
          </p>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium text-gray-600">Найдено</span>
          </div>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {filteredMaterials.length}
          </p>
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
            {materials.length === 0 ? "Нет материалов" : "Ничего не найдено"}
          </h3>
          <p className="text-gray-500 mb-4">
            {materials.length === 0
              ? "Создайте первый материал для начала работы"
              : "Попробуйте изменить параметры поиска"}
          </p>
          {materials.length === 0 && (
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <PlusIcon className="w-5 h-5" />
              <span>Добавить материал</span>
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
