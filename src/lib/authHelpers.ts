// src/lib/authHelpers.ts

/**
 * Вспомогательные функции для работы с аутентификацией
 */

/**
 * Сохраняет пользователя в localStorage и очищает старый кэш прав
 */
export function loginUser(user: any) {
  try {
    // Сохраняем пользователя
    localStorage.setItem("currentUser", JSON.stringify(user));

    // Очищаем старый кэш прав (они будут загружены заново для нового userId)
    localStorage.removeItem("kanban.permissions.v1");

    console.log("✅ User logged in:", user.id);
  } catch (error) {
    console.error("Error saving user to localStorage:", error);
  }
}

/**
 * Удаляет пользователя из localStorage и очищает кэш прав
 */
export function logoutUser() {
  try {
    localStorage.removeItem("currentUser");
    localStorage.removeItem("kanban.permissions.v1");

    console.log("✅ User logged out");
  } catch (error) {
    console.error("Error during logout:", error);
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
