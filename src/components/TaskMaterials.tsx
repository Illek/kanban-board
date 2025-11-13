// src/components/TaskMaterials.tsx
"use client";
import { useEffect, useState } from "react";

export function TaskMaterials({
  taskId,
  currentUserId,
  refreshVersion = 0,
}: {
  taskId: string;
  currentUserId?: string;
  refreshVersion?: number;
}) {
  const [materials, setMaterials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/materials?taskId=${taskId}`);
      const json = await res.json();
      // handle both { success: true, data } and raw array
      const data = json?.data ?? json ?? [];
      setMaterials(data);
    } catch (e) {
      console.error("Failed load materials", e);
      setMaterials([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (taskId) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskId, refreshVersion]); // reload on explicit refreshVersion update

  const handleDelete = async (id: string) => {
    if (!confirm("Удалить файл?")) return;
    try {
      // Delete by query param to match existing backend route (/api/materials?id=...)
      const res = await fetch(`/api/materials?id=${id}`, { method: "DELETE" });
      const json = await res.json();
      if (json.success) {
        // just reload the list — DO NOT close parent modal
        await load();
      } else {
        alert(json.error || "Ошибка удаления");
      }
    } catch (e) {
      console.error("Delete material failed", e);
      alert("Ошибка удаления файла");
    }
  };

  if (loading)
    return <div className="text-sm text-gray-500">Загрузка файлов…</div>;
  if (!materials.length)
    return <div className="text-sm text-gray-500">Файлов нет</div>;

  return (
    <div className="max-h-48 overflow-auto border rounded-md p-2 bg-white">
      <ul className="space-y-2">
        {materials.map(m => (
          <li key={m.id} className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <a
                href={m.content}
                target="_blank"
                rel="noreferrer"
                className="text-sm truncate block"
              >
                {m.name}
              </a>
              {m.description && (
                <div className="text-xs text-gray-400 truncate">
                  {m.description}
                </div>
              )}
              {/* If backend provides tasks info, show first linked task title */}
              {m._linkedTasksTitle && (
                <div className="text-xs text-gray-500">
                  Задача: {m._linkedTasksTitle}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <a
                href={m.content}
                target="_blank"
                rel="noreferrer"
                className="text-xs underline"
              >
                Открыть
              </a>
              <button className="text-xs" onClick={() => handleDelete(m.id)}>
                Удалить
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
