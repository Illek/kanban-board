// src/components/FileUpload.tsx
"use client";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";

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
  const { t } = useTranslation("fileUpload");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);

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
                  reject(res.error || t("upload_failed"));
                }
              } catch (e) {
                reject(t("invalid_server_response"));
              }
            } else {
              reject(t("http_error", { status: xhr.status }));
            }
          };
          xhr.onerror = () => reject(t("network_error"));
          xhr.send(fd);
        });
      } catch (err) {
        console.error("Upload error", err);
        alert(t("upload_error_message", { error: (err as any).toString() }));
      } finally {
        setProgress(null);
      }
    }

    setUploading(false);
  };

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files);
    if (e.target) (e.target as HTMLInputElement).value = "";
  };

  return (
    <label className="cursor-pointer inline-flex items-center gap-2 px-3 py-1 border rounded-md text-sm bg-white hover:bg-gray-50">
      <input
        type="file"
        onChange={onChange}
        className="hidden"
        accept={accept}
        multiple
      />
      {uploading ? (
        <div className="text-xs">
          {t("uploading_progress", { progress: progress || 0 })}
        </div>
      ) : (
        <div className="text-xs">{t("add_files_button")}</div>
      )}
    </label>
  );
}
