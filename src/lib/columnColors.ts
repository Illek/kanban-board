export const COLUMN_COLORS = [
  "#e3f2fd", // soft blue
  "#fff3e0", // soft peach
  "#f3e5f5", // soft lilac
  "#e8f5e8", // soft green
  "#ffe0f0", // soft pink
  "#e1f5fe", // soft cyan
  "#f0f4c3", // soft lime
  "#f9fbe7", // light lemon
  "#fce4ec", // pale pink
  "#ede7f6", // pastel purple
];

export const DEFAULT_COLUMN_COLOR = "#9eb9d669";

// Функция для преобразования цвета в темный вариант
export function getDarkVersion(color: string): string {
  // Простое затемнение - добавляем темный оттенок
  const darkColors: Record<string, string> = {
    "#e3f2fd": "#1e3a8a", // blue
    "#fff3e0": "#92400e", // peach/orange
    "#f3e5f5": "#581c87", // lilac/purple
    "#e8f5e8": "#166534", // green
    "#ffe0f0": "#9d174d", // pink
    "#e1f5fe": "#0c4a6e", // cyan
    "#f0f4c3": "#4d7c0f", // lime
    "#f9fbe7": "#713f12", // lemon/amber
    "#fce4ec": "#831843", // rose
    "#ede7f6": "#4c1d95", // purple/violet
    "#9eb9d669": "#1e3a8a99", // default с прозрачностью
  };

  return darkColors[color] || color;
}

// Функция для получения цвета в зависимости от темы
export function getThemeColor(color: string, isDarkMode: boolean): string {
  return isDarkMode ? getDarkVersion(color) : color;
}
