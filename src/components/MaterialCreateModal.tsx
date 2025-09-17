'use client';

import { useState } from 'react';
import { Material, MaterialType } from '@/types';
import { XMarkIcon, DocumentIcon, LinkIcon, DocumentTextIcon } from '@heroicons/react/24/outline';

interface MaterialCreateModalProps {
  onSubmit: (materialData: Partial<Material>) => void;
  onClose: () => void;
}

export function MaterialCreateModal({ onSubmit, onClose }: MaterialCreateModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<MaterialType>(MaterialType.TEXT);
  const [content, setContent] = useState('');
  const [tags, setTags] = useState('');
  const [isTemplate, setIsTemplate] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim() || !content.trim()) return;

    const materialData: Partial<Material> = {
      name: name.trim(),
      description: description.trim() || undefined,
      type,
      content: content.trim(),
      tags: JSON.stringify(tags ? tags.split(',').map(tag => tag.trim()).filter(Boolean) : []),
      isTemplate,
    };

    onSubmit(materialData);
  };

  const getTypeIcon = (materialType: MaterialType) => {
    switch (materialType) {
      case MaterialType.FILE:
        return <DocumentIcon className="w-5 h-5" />;
      case MaterialType.LINK:
        return <LinkIcon className="w-5 h-5" />;
      case MaterialType.TEXT:
        return <DocumentTextIcon className="w-5 h-5" />;
    }
  };

  const getContentPlaceholder = () => {
    switch (type) {
      case MaterialType.FILE:
        return 'Путь к файлу или URL для загрузки';
      case MaterialType.LINK:
        return 'https://example.com';
      case MaterialType.TEXT:
        return 'Введите текстовое содержимое...';
    }
  };

  const getContentLabel = () => {
    switch (type) {
      case MaterialType.FILE:
        return 'Путь к файлу';
      case MaterialType.LINK:
        return 'URL ссылки';
      case MaterialType.TEXT:
        return 'Текстовое содержимое';
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Заголовок */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">
            Добавить материал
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
              Название материала *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Введите название материала"
              required
            />
          </div>

          {/* Описание */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Описание
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Опишите материал (необязательно)"
            />
          </div>

          {/* Тип материала */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Тип материала *
            </label>
            <div className="grid grid-cols-3 gap-3">
              {Object.values(MaterialType).map(materialType => (
                <label
                  key={materialType}
                  className={`relative flex items-center space-x-3 p-4 border rounded-lg cursor-pointer transition-colors ${
                    type === materialType
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-300 hover:border-gray-400'
                  }`}
                >
                  <input
                    type="radio"
                    value={materialType}
                    checked={type === materialType}
                    onChange={(e) => setType(e.target.value as MaterialType)}
                    className="sr-only"
                  />
                  <div className={`${type === materialType ? 'text-blue-600' : 'text-gray-400'}`}>
                    {getTypeIcon(materialType)}
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-medium">
                      {materialType === MaterialType.FILE && 'Файл'}
                      {materialType === MaterialType.LINK && 'Ссылка'}
                      {materialType === MaterialType.TEXT && 'Текст'}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {materialType === MaterialType.FILE && 'Документы, изображения'}
                      {materialType === MaterialType.LINK && 'Внешние ресурсы'}
                      {materialType === MaterialType.TEXT && 'Заметки, инструкции'}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Содержимое */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {getContentLabel()} *
            </label>
            {type === MaterialType.TEXT ? (
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={6}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder={getContentPlaceholder()}
                required
              />
            ) : (
              <input
                type={type === MaterialType.LINK ? 'url' : 'text'}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder={getContentPlaceholder()}
                required
              />
            )}
          </div>

          {/* Теги */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Теги
            </label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="дизайн, инструкция, шаблон (через запятую)"
            />
            <p className="text-xs text-gray-500 mt-1">
              Используйте теги для удобного поиска и группировки материалов
            </p>
          </div>

          {/* Чекбокс шаблона */}
          <div>
            <label className="flex items-center space-x-3">
              <input
                type="checkbox"
                checked={isTemplate}
                onChange={(e) => setIsTemplate(e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <div>
                <span className="text-sm font-medium text-gray-700">
                  Это шаблон
                </span>
                <p className="text-xs text-gray-500">
                  Шаблоны можно использовать как основу для новых материалов
                </p>
              </div>
            </label>
          </div>

          {/* Кнопки */}
          <div className="flex space-x-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Создать материал
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}