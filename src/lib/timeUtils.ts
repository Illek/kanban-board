// src/lib/timeUtils.ts

/**
 * Интерфейс для хранения разницы во времени
 */
export interface TimeDifference {
  years: number;
  months: number;
  weeks: number;
  days: number;
  hours: number;
  minutes: number;
  totalMilliseconds: number;
  isPast: boolean;
}

/**
 * Вычисляет разницу между двумя датами в различных единицах времени
 */
export function calculateTimeDifference(
  startDate: Date,
  endDate: Date
): TimeDifference {
  const start = new Date(startDate).getTime();
  const end = new Date(endDate).getTime();

  const totalMs = end - start;
  const isPast = totalMs < 0;
  const absTotalMs = Math.abs(totalMs);

  // Преобразуем миллисекунды в различные единицы
  let remaining = absTotalMs;

  const msInMinute = 60 * 1000;
  const msInHour = 60 * msInMinute;
  const msInDay = 24 * msInHour;
  const msInWeek = 7 * msInDay;

  // Для месяцев и лет используем Date API для точности
  const startDateObj = new Date(startDate);
  const endDateObj = new Date(endDate);

  let years = 0;
  let months = 0;

  // Вычисляем годы и месяцы
  years = endDateObj.getFullYear() - startDateObj.getFullYear();
  months = endDateObj.getMonth() - startDateObj.getMonth();

  if (months < 0) {
    years--;
    months += 12;
  }

  // Создаем промежуточную дату для вычисления оставшихся дней
  const intermediateDate = new Date(startDateObj);
  intermediateDate.setFullYear(intermediateDate.getFullYear() + years);
  intermediateDate.setMonth(intermediateDate.getMonth() + months);

  remaining = Math.abs(endDateObj.getTime() - intermediateDate.getTime());

  const weeks = Math.floor(remaining / msInWeek);
  remaining = remaining % msInWeek;

  const days = Math.floor(remaining / msInDay);
  remaining = remaining % msInDay;

  const hours = Math.floor(remaining / msInHour);
  remaining = remaining % msInHour;

  const minutes = Math.floor(remaining / msInMinute);

  return {
    years,
    months,
    weeks,
    days,
    hours,
    minutes,
    totalMilliseconds: totalMs,
    isPast,
  };
}

/**
 * Форматирует разницу во времени в читаемую строку
 * @param diff - объект TimeDifference
 * @param short - краткий формат (для карточек)
 */
export function formatTimeDifference(
  diff: TimeDifference,
  short: boolean = false
): string {
  if (diff.isPast) {
    return short ? "Просрочено" : "Срок истёк";
  }

  const parts: string[] = [];

  // Полный формат
  if (!short) {
    if (diff.years > 0) {
      parts.push(
        `${diff.years} ${pluralize(diff.years, "год", "года", "лет")}`
      );
    }
    if (diff.months > 0) {
      parts.push(
        `${diff.months} ${pluralize(diff.months, "месяц", "месяца", "месяцев")}`
      );
    }
    if (diff.weeks > 0) {
      parts.push(
        `${diff.weeks} ${pluralize(diff.weeks, "неделя", "недели", "недель")}`
      );
    }
    if (diff.days > 0) {
      parts.push(`${diff.days} ${pluralize(diff.days, "день", "дня", "дней")}`);
    }
    if (diff.hours > 0) {
      parts.push(
        `${diff.hours} ${pluralize(diff.hours, "час", "часа", "часов")}`
      );
    }
    if (diff.minutes > 0) {
      parts.push(
        `${diff.minutes} ${pluralize(
          diff.minutes,
          "минута",
          "минуты",
          "минут"
        )}`
      );
    }

    if (parts.length === 0) {
      return "Менее минуты";
    }

    // Ограничиваем количество отображаемых единиц (максимум 3)
    return parts.slice(0, 3).join(" ");
  }

  // Краткий формат для карточек - показываем только самые значимые единицы
  if (diff.years > 0) {
    return `${diff.years}г ${diff.months}м`;
  }
  if (diff.months > 0) {
    return `${diff.months}м ${diff.weeks}н`;
  }
  if (diff.weeks > 0) {
    return `${diff.weeks}н ${diff.days}д`;
  }
  if (diff.days > 0) {
    return `${diff.days}д ${diff.hours}ч`;
  }
  if (diff.hours > 0) {
    return `${diff.hours}ч ${diff.minutes}мин`;
  }
  if (diff.minutes > 0) {
    return `${diff.minutes}мин`;
  }

  return "<1мин";
}

/**
 * Вычисляет прогресс времени в процентах (от создания до дедлайна)
 */
export function calculateTimeProgress(createdAt: Date, dueDate: Date): number {
  const now = new Date();
  const created = new Date(createdAt).getTime();
  const due = new Date(dueDate).getTime();
  const current = now.getTime();

  // Если дедлайн уже прошёл
  if (current >= due) {
    return 100;
  }

  // Если текущее время до создания задачи
  if (current <= created) {
    return 0;
  }

  const totalTime = due - created;
  const elapsedTime = current - created;

  return Math.min(100, Math.max(0, (elapsedTime / totalTime) * 100));
}

/**
 * Возвращает цвет для прогресс-бара в зависимости от процента
 */
export function getProgressColor(progress: number): {
  bg: string;
  text: string;
} {
  if (progress >= 100) {
    return { bg: "bg-red-500", text: "text-red-600" };
  }
  if (progress >= 80) {
    return { bg: "bg-orange-500", text: "text-orange-600" };
  }
  if (progress >= 50) {
    return { bg: "bg-yellow-500", text: "text-yellow-600" };
  }
  return { bg: "bg-green-500", text: "text-green-600" };
}

/**
 * Вспомогательная функция для правильного склонения существительных
 */
function pluralize(
  count: number,
  one: string,
  few: string,
  many: string
): string {
  const mod10 = count % 10;
  const mod100 = count % 100;

  if (mod100 >= 11 && mod100 <= 19) {
    return many;
  }

  if (mod10 === 1) {
    return one;
  }

  if (mod10 >= 2 && mod10 <= 4) {
    return few;
  }

  return many;
}

/**
 * Возвращает краткое описание состояния дедлайна
 */
export function getDeadlineStatus(
  createdAt: Date,
  dueDate: Date
): {
  label: string;
  color: string;
  progress: number;
} {
  const progress = calculateTimeProgress(createdAt, dueDate);
  const diff = calculateTimeDifference(new Date(), dueDate);

  if (diff.isPast) {
    return {
      label: "Просрочено",
      color: "text-red-600 bg-red-50",
      progress: 100,
    };
  }

  if (progress >= 80) {
    return {
      label: "Срочно",
      color: "text-orange-600 bg-orange-50",
      progress,
    };
  }

  if (progress >= 50) {
    return {
      label: "Скоро",
      color: "text-yellow-600 bg-yellow-50",
      progress,
    };
  }

  return {
    label: "В работе",
    color: "text-green-600 bg-green-50",
    progress,
  };
}
