// src/lib/authHelpers.ts

/**
 * Вспомогательные функции для работы с аутентификацией
 */

/**
 * Сохраняет пользователя в localStorage и очищает старый кэш прав
 */
export function loginUser(user: any) {
  try {
    localStorage.setItem("currentUser", JSON.stringify(user));
    // очищаем старый кэш прав — они будут загружены заново
    localStorage.removeItem("kanban.permissions.v1");

    // --- ВАЖНО: уведомляем текущую вкладку и другие вкладки о смене аутентификации
    // кастомное событие для same-tab listeners
    try {
      window.dispatchEvent(
        new CustomEvent("kanban:authChanged", { detail: { user } })
      );
    } catch (e) {
      // безопасно — если window не доступен (SSR) — молча продолжаем
    }

    return true;
  } catch (error) {
    console.error("loginUser error:", error);
    return false;
  }
}

export function logoutUser() {
  try {
    localStorage.removeItem("currentUser");
    localStorage.removeItem("kanban.permissions.v1");
    try {
      window.dispatchEvent(
        new CustomEvent("kanban:authChanged", { detail: { user: null } })
      );
    } catch (e) {}
    return true;
  } catch (err) {
    console.error("logoutUser error:", err);
    return false;
  }
}

/**
 * Получает текущего пользователя из localStorage
 */
export function getCurrentUser(): any | null {
  try {
    const userStr = localStorage.getItem("currentUser");
    if (!userStr) return null;

    return JSON.parse(userStr);
  } catch (error) {
    console.error("Error getting current user:", error);
    return null;
  }
}

/**
 * Получает ID текущего пользователя
 */
export function getCurrentUserId(): string | null {
  const user = getCurrentUser();
  return user?.id || null;
}
