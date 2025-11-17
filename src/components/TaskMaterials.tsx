"use client";

import { useEffect, useState } from "react";
import { Material } from "@/types";
import { TaskFileList } from "./TaskFileList";

export function TaskMaterials({
  taskId,
  currentUserId,
  refreshVersion = 0,
}: {
  taskId: string;
  currentUserId?: string;
  refreshVersion?: number;
}) {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);

  const loadMaterials = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/materials?taskId=${taskId}`);
      const json = await res.json();
      if (json.success) setMaterials(json.data || []);
    } catch (err) {
      console.error("Ошибка загрузки материалов:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!taskId) return;
    loadMaterials();
  }, [taskId, refreshVersion]);

  const handleDelete = async (id: string) => {
    if (!confirm("Удалить файл?")) return;

    try {
      const res = await fetch(`/api/materials/${id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": currentUserId || "",
        },
      });
      const json = await res.json();
      if (json.success) {
        setMaterials(prev => prev.filter(m => m.id !== id));
      } else {
        console.error("Ошибка при удалении материала:", json);
      }
    } catch (err) {
      console.error("Ошибка при удалении материала:", err);
    }
  };

  if (loading) return <div className="text-sm py-2">Загрузка файлов...</div>;
  if (!materials.length) return <div className="text-sm py-2">Файлов нет</div>;

  return (
    <div className="space-y-4">
      {/* Основной список файлов с возможностью просмотра */}
      <TaskFileList materials={materials} onDelete={handleDelete} />
    </div>
  );
}
