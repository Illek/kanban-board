"use client";

import React from "react";
import { COLUMN_COLORS, DEFAULT_COLUMN_COLOR } from "./KanbanBoard";

interface ColorPickerProps {
  currentColor: string;
  onColorSelect: (color: string) => void;
  onClose: () => void;
}

export function ColorPicker({
  currentColor,
  onColorSelect,
  onClose,
}: ColorPickerProps) {
  const allColors = [DEFAULT_COLUMN_COLOR, ...COLUMN_COLORS];

  return (
    <div className="absolute z-50 bg-white dark:bg-gray-800 rounded-lg shadow-xl p-4 border border-gray-200 dark:border-gray-700 min-w-[200px]">
      <div className="mb-2 flex justify-between items-center">
        <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Выберите цвет
        </h4>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
        >
          ✕
        </button>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {allColors.map(color => (
          <button
            key={color}
            onClick={() => {
              onColorSelect(color);
              onClose();
            }}
            className={`
              w-8 h-8 rounded-full border-2 transition-transform
              ${
                currentColor === color
                  ? "border-gray-700 dark:border-gray-300 scale-110"
                  : "border-transparent hover:scale-105"
              }
            `}
            style={{ backgroundColor: color }}
            title={color === DEFAULT_COLUMN_COLOR ? "По умолчанию" : color}
          >
            {currentColor === color && (
              <div className="flex items-center justify-center h-full">
                <span className="text-xs">✓</span>
              </div>
            )}
          </button>
        ))}
      </div>

      <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-2">
          <div
            className="w-6 h-6 rounded-full border border-gray-300"
            style={{ backgroundColor: currentColor }}
          />
          <span className="text-xs text-gray-500 dark:text-gray-400">
            Текущий цвет
          </span>
        </div>
      </div>
    </div>
  );
}
