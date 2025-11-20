// src/components/TimeProgressBar.tsx
"use client";

import { useEffect, useState } from "react";
import { ClockIcon } from "@heroicons/react/24/outline";
import {
  calculateTimeDifference,
  calculateTimeProgress,
  formatTimeDifference,
  getProgressColor,
  getDeadlineStatus,
} from "@/lib/timeUtils";
import { useTranslation } from "react-i18next";

interface TimeProgressBarProps {
  createdAt: Date | string;
  dueDate: Date | string;
  variant?: "compact" | "full"; // compact для карточек, full для модалки
  showLabel?: boolean;
}

export function TimeProgressBar({
  createdAt,
  dueDate,
  variant = "full",
  showLabel = true,
}: TimeProgressBarProps) {
  const { t } = useTranslation("timeProgressBar");
  const [progress, setProgress] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState("");
  const [status, setStatus] = useState({
    label: "",
    color: "",
    progress: 0,
  });

  // Обновляем данные каждую минуту
  useEffect(() => {
    const updateTime = () => {
      const created = new Date(createdAt);
      const due = new Date(dueDate);
      const now = new Date();

      const currentProgress = calculateTimeProgress(created, due);
      const diff = calculateTimeDifference(now, due);
      const formatted = formatTimeDifference(diff, variant === "compact");
      const currentStatus = getDeadlineStatus(created, due);

      setProgress(currentProgress);
      setTimeRemaining(formatted);
      setStatus(currentStatus);
    };

    updateTime();
    const interval = setInterval(updateTime, 60000); // Обновляем каждую минуту

    return () => clearInterval(interval);
  }, [createdAt, dueDate, variant]);

  const colors = getProgressColor(progress);

  // Компактный вариант для карточек
  if (variant === "compact") {
    return (
      <div className="w-full">
        <div className="flex items-center justify-between text-xs mb-1">
          <span className="text-gray-600 flex items-center gap-1">
            <ClockIcon className="w-3 h-3" />
            {timeRemaining}
          </span>
          <span className={`font-medium ${colors.text}`}>
            {Math.round(progress)}%
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${colors.bg}`}
            style={{ width: `${Math.min(100, progress)}%` }}
          />
        </div>
      </div>
    );
  }

  // Полный вариант для модального окна
  return (
    <div className="w-full bg-white rounded-lg p-4 border border-gray-200">
      {showLabel && (
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-medium text-gray-600 flex items-center gap-1">
            <ClockIcon className="w-4 h-4" />
            {t("time_progress_label")}
          </span>
          <span
            className={`text-xs font-bold px-2 py-1 rounded-full ${status.color}`}
          >
            {status.label}
          </span>
        </div>
      )}

      <div className="mb-2">
        <div className="flex items-center justify-between text-sm mb-1">
          <span className="text-gray-700">{timeRemaining}</span>
          <span className={`font-bold ${colors.text}`}>
            {Math.round(progress)}%
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${colors.bg}`}
            style={{ width: `${Math.min(100, progress)}%` }}
          />
        </div>
      </div>

      <p className="text-xs text-gray-500 mt-2">
        {progress >= 100
          ? t("deadline_expired")
          : progress >= 80
          ? t("little_time_remaining")
          : progress >= 50
          ? t("more_than_half_passed")
          : t("some_time_passed")}
      </p>
    </div>
  );
}
