"use client";

export default function ThemeToggle() {
  const toggle = () => {
    const html = document.documentElement;
    const isDark = html.classList.contains("dark");

    if (isDark) {
      html.classList.remove("dark");
      localStorage.setItem("theme", "light");
    } else {
      html.classList.add("dark");
      localStorage.setItem("theme", "dark");
    }
  };

  const isDark =
    typeof document !== "undefined" &&
    document.documentElement.classList.contains("dark");

  return (
    <button
      onClick={toggle}
      className="theme-toggle"
      role="switch"
      aria-checked={isDark}
    >
      <span className="theme-toggle-circle" />
    </button>
  );
}
