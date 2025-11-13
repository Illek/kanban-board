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
      const data = json?.data ?? json ?? [];
      setMaterials(data);
    } catch (e) {
      console.error("Failed to load materials", e);
      setMaterials([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (taskId) load();
  }, [taskId, refreshVersion]);

  const handleDelete = async (id: string) => {
    if (!confirm("Удалить файл?")) return;
    try {
      const res = await fetch(`/api/materials/${id}`, {
        method: "DELETE",
        headers: { "x-user-id": currentUserId || "" },
      });
      const json = await res.json();
      if (json.success) {
        await load(); // reload list only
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
              {m._linkedTasksTitle && (
                <div className="text-xs text-gray-500">
                  Задача: {m._linkedTasksTitle}
                </div>
              )}
              {m.description && (
                <div className="text-xs text-gray-400 truncate">
                  {m.description}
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
