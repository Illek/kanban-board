"use client";

import { useEffect, useState } from "react";
import { Material } from "@/types";
import { TaskFileList } from "./TaskFileList";
import { useTranslation } from "react-i18next";

export function TaskMaterials({
  taskId,
  currentUserId,
  refreshVersion = 0,
}: {
  taskId: string;
  currentUserId?: string;
  refreshVersion?: number;
}) {
  const { t } = useTranslation("taskMaterials");
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);

  const loadMaterials = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/materials?taskId=${taskId}`);
      const json = await res.json();
      if (json.success) setMaterials(json.data || []);
    } catch (err) {
      console.error(t("load_materials_error"), err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!taskId) return;
    loadMaterials();
  }, [taskId, refreshVersion]);

  const handleDelete = async (id: string) => {
    if (!confirm(t("delete_file_confirmation"))) return;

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
        console.error(t("delete_material_error"), json);
      }
    } catch (err) {
      console.error(t("delete_material_error"), err);
    }
  };

  if (loading) return <div className="text-sm py-2">{t("loading_files")}</div>;
  if (!materials.length)
    return (
      <div className="text-gray-500 text-sm italic p-2">{t("no_files")}</div>
    );

  return (
    <div className="space-y-4">
      {/* Основной список файлов с возможностью просмотра */}
      <TaskFileList materials={materials} onDelete={handleDelete} />
    </div>
  );
}
