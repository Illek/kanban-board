// src/components/FileUpload.tsx
"use client";

import React, { useState } from "react";

interface Props {
  taskId?: string;
  currentUserId?: string;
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

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);

    // Upload files one-by-one so we can update UI per-file
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      setProgress(0);
      try {
        await new Promise<void>((resolve, reject) => {
          const fd = new FormData();
          fd.append("file", file);
          if (taskId) fd.append("taskId", taskId);
          if (currentUserId) fd.append("userId", currentUserId);

          const xhr = new XMLHttpRequest();
          xhr.open("POST", "/api/materials/upload");
          if (currentUserId) xhr.setRequestHeader("x-user-id", currentUserId);
          xhr.upload.onprogress = ev => {
            if (ev.lengthComputable) {
              setProgress(Math.round((ev.loaded / ev.total) * 100));
            }
          };
          xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              try {
                const res = JSON.parse(xhr.responseText);
                if (res.success) {
                  // notify parent to refresh materials
                  onUploadSuccess && onUploadSuccess(res.material);
                  resolve();
                } else {
                  reject(res.error || "Upload failed");
                }
              } catch (e) {
                reject("Invalid server response");
              }
            } else {
              reject(`HTTP ${xhr.status}`);
            }
          };
          xhr.onerror = () => reject("Network error");
          xhr.send(fd);
        });
      } catch (err) {
        console.error("Upload error", err);
        // show alert but continue uploading next files
        alert("Ошибка загрузки файла: " + (err as any).toString());
      } finally {
        setProgress(null);
      }
    }

    setUploading(false);
  };

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    handleFiles(files);
    // reset so same file(s) can be chosen again
    if (e.target) (e.target as HTMLInputElement).value = "";
  };

  return (
    <label className="cursor-pointer inline-flex items-center gap-2 px-3 py-1 border rounded-md text-sm bg-white hover:bg-gray-50">
      <input
        type="file"
        onChange={onChange}
        className="hidden"
        accept={accept}
        multiple // enable multiple selection
      />
      {uploading ? (
        <div className="text-xs">
          Загружаю{progress ? ` ${progress}%` : "..."}
        </div>
      ) : (
        <div className="text-xs">Добавить файл(ы)</div>
      )}
    </label>
  );
}
