// src/components/PermissionsDebug.tsx
"use client";

import { usePermissionsClient } from "@/lib/permissionsClient";
import { useState } from "react";

/**
 * Компонент для отладки системы прав
 * Показывает текущее состояние загруженных прав
 *
 * Использование:
 * <PermissionsDebug />
 *
 * Удалите после отладки!
 */
export function PermissionsDebug() {
  const { permissions, loaded, has } = usePermissionsClient();
  const [isOpen, setIsOpen] = useState(false);

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 left-4 bg-purple-600 text-white px-4 py-2 rounded-lg shadow-lg hover:bg-purple-700 transition-colors z-50 text-sm font-medium"
      >
        🔍 Debug Permissions
      </button>
    );
  }

  const permissionKeys = Object.keys(permissions);
  const activePermissions = permissionKeys.filter(key => permissions[key]);

  return (
    <div className="fixed bottom-4 left-4 bg-white border-2 border-purple-600 rounded-lg shadow-2xl p-4 max-w-md max-h-96 overflow-auto z-50">
      <div className="flex justify-between items-center mb-3 pb-2 border-b">
        <h3 className="font-bold text-purple-900 text-lg">
          🔍 Permissions Debug
        </h3>
        <button
          onClick={() => setIsOpen(false)}
          className="text-gray-500 hover:text-red-600 font-bold"
        >
          ✕
        </button>
      </div>

      <div className="space-y-3">
        {/* Статус загрузки */}
        <div className="bg-gray-50 p-2 rounded">
          <div className="text-xs font-semibold text-gray-600 mb-1">
            STATUS:
          </div>
          <div
            className={`text-sm font-mono ${
              loaded ? "text-green-600" : "text-yellow-600"
            }`}
          >
            {loaded ? "✅ Loaded" : "⏳ Loading..."}
          </div>
        </div>

        {/* Текущий userId */}
        <div className="bg-gray-50 p-2 rounded">
          <div className="text-xs font-semibold text-gray-600 mb-1">
            USER ID:
          </div>
          <div className="text-sm font-mono text-gray-800">
            {typeof window !== "undefined" &&
            localStorage.getItem("currentUser")
              ? JSON.parse(localStorage.getItem("currentUser") || "{}")?.id ||
                "N/A"
              : "N/A"}
          </div>
        </div>

        {/* Активные права */}
        <div className="bg-gray-50 p-2 rounded">
          <div className="text-xs font-semibold text-gray-600 mb-1">
            ACTIVE PERMISSIONS ({activePermissions.length}):
          </div>
          {activePermissions.length === 0 ? (
            <div className="text-sm text-gray-500 italic">
              No permissions loaded
            </div>
          ) : (
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {activePermissions.map(key => (
                <div
                  key={key}
                  className="text-xs font-mono bg-green-50 text-green-700 px-2 py-1 rounded"
                >
                  ✓ {key}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Тестовые проверки */}
        <div className="bg-blue-50 p-2 rounded">
          <div className="text-xs font-semibold text-blue-900 mb-2">
            QUICK TESTS:
          </div>
          <div className="space-y-1 text-xs">
            {[
              "task.create",
              "task.edit",
              "task.delete",
              "board.view",
              "column.create",
            ].map(permission => (
              <div key={permission} className="flex items-center gap-2">
                <span
                  className={
                    has(permission) ? "text-green-600" : "text-red-600"
                  }
                >
                  {has(permission) ? "✓" : "✗"}
                </span>
                <span className="font-mono text-gray-700">{permission}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3 pt-2 border-t text-xs text-gray-500">
        💡 Tip: Проверьте консоль браузера для подробных логов
      </div>
    </div>
  );
}
