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
    // refreshVersion нужен чтобы обновлять список снаружи (например, после загрузки файлов)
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
        // только локально обновляем список — НЕ закрываем модалку, НЕ навигируем, НЕ перезагружаем страницу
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
    <div className="space-y-2">
      <ul className="list-disc pl-5">
        {materials.map(m => (
          <li key={m.id} className="flex items-center justify-between">
            <div>
              <a
                href={m.url || "#"}
                target="_blank"
                rel="noreferrer"
                className="underline text-sm"
              >
                {m.name}
              </a>
              <div className="text-xs text-gray-500">
                {m.size ? `${m.size} bytes` : null}
              </div>
            </div>
            <div className="flex gap-2">
              <a
                href={m.url || "#"}
                target="_blank"
                rel="noreferrer"
                className="text-xs underline"
              >
                Открыть
              </a>
              <button
                type="button" // ✅ ЭТО ГЛАВНОЕ - предотвращает сабмит формы
                className="text-xs"
                onClick={() => handleDelete(m.id)}
              >
                Удалить
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
