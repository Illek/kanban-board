// src/components/FileUpload.tsx
"use client";

import React, { useState } from "react";

interface Props {
  taskId?: string;
  currentUserId?: string; // <-- обязательно передавайте currentUser.id сюда
  onUploadSuccess?: (material: any) => void;
  accept?: string;
}

export function FileUpload({
  taskId,
  currentUserId,
  onUploadSuccess,
  accept,
}: Props) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setProgress(0);

    try {
      const fd = new FormData();
      fd.append("file", file);
      if (taskId) fd.append("taskId", taskId);
      if (currentUserId) fd.append("userId", currentUserId);

      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/api/materials/upload");
        // передаём заголовок — сервер умеет читать x-user-id
        if (currentUserId) xhr.setRequestHeader("x-user-id", currentUserId);

        xhr.upload.onprogress = ev => {
          if (ev.lengthComputable)
            setProgress(Math.round((ev.loaded / ev.total) * 100));
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const res = JSON.parse(xhr.responseText);
              if (res.success) {
                onUploadSuccess?.(res.material);
                resolve();
              } else {
                reject(res.error || "Upload failed");
              }
            } catch (err) {
              reject("Invalid server response");
            }
          } else {
            reject(xhr.statusText || `HTTP ${xhr.status}`);
          }
        };
        xhr.onerror = () => reject("Network error");
        xhr.send(fd);
      });
    } catch (err) {
      console.error("Upload error", err);
      alert("Ошибка загрузки файла: " + (err as any).toString());
    } finally {
      setUploading(false);
      setProgress(null);
      (e.target as HTMLInputElement).value = "";
    }
  };

  return (
    <div className="flex items-center gap-2">
      <label className="cursor-pointer inline-flex items-center gap-2 px-3 py-1 border rounded-md text-sm bg-white hover:bg-gray-50">
        <input
          type="file"
          onChange={handleFile}
          className="hidden"
          accept={accept}
        />
        {uploading ? (
          <div className="text-xs">
            Загружаю{progress ? ` ${progress}%` : "..."}
          </div>
        ) : (
          <div className="text-xs">Добавить файл</div>
        )}
      </label>
    </div>
  );
}
