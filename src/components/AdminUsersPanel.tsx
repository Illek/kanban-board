"use client";

import React, { useEffect, useState } from "react";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import { apiFetch } from "@/lib/apiClient";
import { UserGroupIcon } from "@heroicons/react/24/outline";
import { useTranslation } from "react-i18next";

type RoleItem = { id: string; name: string };
type UserItem = {
  id: string;
  email: string;
  name: string;
  password?: string;
  createdAt: string;
  roles?: { id: string; role: RoleItem }[];
};

type AdminUsersPanelProps = {
  currentUser: {
    id: string;
    email: string;
    name: string;
    role?: string;
  };
};

export function AdminUsersPanel({ currentUser }: AdminUsersPanelProps) {
  const { t } = useTranslation("adminUsersPanel");
  const [users, setUsers] = useState<UserItem[]>([]);
  const [originalUsers, setOriginalUsers] = useState<UserItem[]>([]);
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<UserItem | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    email: "",
    name: "",
    initialRoleId: "",
    password: "",
  });
  const [hasChanges, setHasChanges] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [forceUpdate, setForceUpdate] = useState(0); // Принудительное обновление

  async function load() {
    setLoading(true);
    try {
      const [uJson, rJson] = await Promise.all([
        apiFetch("/api/users", {}, currentUser.id),
        apiFetch("/api/roles", {}, currentUser.id),
      ]);

      if (uJson.success) {
        setUsers(uJson.data);
        setOriginalUsers(JSON.parse(JSON.stringify(uJson.data)));
      }
      if (rJson.success)
        setRoles(rJson.data.map((r: any) => ({ id: r.id, name: r.name })));

      setHasChanges(false);
    } catch (e) {
      console.error(e);
      alert(t("load_error"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    const hasAnyChanges = users.some((user, index) => {
      const originalUser = originalUsers[index];
      if (!originalUser) return true;

      const currentRoleIds = (user.roles || []).map(r => r.role.id).sort();
      const originalRoleIds = (originalUser.roles || [])
        .map(r => r.role.id)
        .sort();

      return (
        JSON.stringify(currentRoleIds) !== JSON.stringify(originalRoleIds) ||
        user.name !== originalUser.name ||
        user.email !== originalUser.email
      );
    });

    setHasChanges(hasAnyChanges);
  }, [users, originalUsers]);

  async function createUser() {
    if (!form.email) return alert(t("email_required"));
    setLoading(true);

    try {
      // 1. Создаем пользователя
      const json = await apiFetch(
        "/api/users",
        {
          method: "POST",
          body: JSON.stringify({
            email: form.email,
            name: form.name,
            password: form.password || undefined, // Если пароль пустой, сервер установит дефолтный
            initialRoleId: form.initialRoleId || undefined,
            actorId: currentUser.id,
          }),
        },
        currentUser.id
      );

      if (!json.success) {
        throw new Error(json.error || t("create_user_error"));
      }

      alert(json.message || t("user_created_success"));

      // 2. Очищаем форму
      setForm({ email: "", name: "", initialRoleId: "", password: "" });
      setCreating(false);

      // 3. Перезагружаем список пользователей
      await load();
    } catch (error: any) {
      console.error("Ошибка запроса при создании пользователя:", error);
      alert(error.message || t("create_user_error"));
    } finally {
      setLoading(false);
    }
  }

  async function saveChanges() {
    if (!hasChanges) return;
    setSaving(true);
    let errorOccurred = false;

    try {
      const updatedUsers: UserItem[] = JSON.parse(JSON.stringify(users));

      for (const user of updatedUsers) {
        if (errorOccurred) break;

        const originalUser = originalUsers.find(u => u.id === user.id);
        if (!originalUser) continue;

        const currentRoleIds = (user.roles || []).map(r => r.role.id).sort();
        const originalRoleIds = (originalUser.roles || [])
          .map(r => r.role.id)
          .sort();

        // I. Обновление основных данных
        const userDetailsChanged =
          user.name !== originalUser.name || user.email !== originalUser.email;

        const passwordChanged = user.password && user.password.length >= 6;

        if (userDetailsChanged || passwordChanged) {
          try {
            const bodyPayload: Record<string, any> = {
              name: user.name,
              email: user.email,
              actorId: currentUser.id,
            };
            if (passwordChanged) {
              bodyPayload.password = user.password;
            }

            const json = await apiFetch(
              `/api/users/${user.id}`,
              {
                method: "PATCH",
                body: JSON.stringify(bodyPayload),
              },
              currentUser.id
            );

            if (!json.success) {
              throw new Error(json.error || t("update_user_error"));
            }

            user.name = json.data.name;
            user.email = json.data.email;
            user.password = undefined;
          } catch (err: any) {
            errorOccurred = true;
            alert(
              err.message || t("update_user_failed", { email: user.email })
            );
            break;
          }
        }

        // II. Обновление ролей
        if (
          JSON.stringify(currentRoleIds) !== JSON.stringify(originalRoleIds)
        ) {
          try {
            console.log("🔄 Updating roles for user:", user.id, currentRoleIds);

            const json = await apiFetch(
              `/api/users/${user.id}/roles`,
              {
                method: "POST",
                body: JSON.stringify({
                  roleIds: currentRoleIds,
                  actorId: currentUser.id,
                }),
              },
              currentUser.id
            );

            console.log("✅ Roles updated response:", json);

            if (!json.success) {
              throw new Error(json.error || t("save_roles_error"));
            }

            // ⭐ КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Полностью заменяем данные пользователя
            if (json.data) {
              const updatedUserData = json.data;
              Object.assign(user, updatedUserData);
              console.log("✅ Updated user data in state:", user);
            }
          } catch (err: any) {
            errorOccurred = true;
            alert(err.message || t("save_roles_failed", { email: user.email }));
            break;
          }
        }
      }

      // III. Финализация
      if (!errorOccurred) {
        console.log("✅ All changes saved successfully");

        // ⭐ КРИТИЧЕСКОЕ ИСПРАВЛЕНИЕ: Полностью перезагружаем данные
        await load(); // Просто перезагружаем все данные с сервера

        console.log("🎉 Changes saved successfully! UI updated.");
      } else {
        console.error("❌ Error occurred during save");
        await load();
      }
    } catch (err) {
      console.error("saveChanges error:", err);
      await load();
    } finally {
      setSaving(false);
    }
  }

  const discardChanges = () => {
    setUsers(JSON.parse(JSON.stringify(originalUsers)));
    setHasChanges(false);
    if (editing) {
      const originalEditingUser = originalUsers.find(u => u.id === editing.id);
      if (originalEditingUser) setEditing({ ...originalEditingUser });
    }
  };

  async function deleteUser(id: string) {
    if (!confirm(t("delete_user_confirm"))) return;
    setLoading(true);
    try {
      const json = await apiFetch(
        `/api/users/${id}`,
        {
          method: "DELETE",
          body: JSON.stringify({ actorId: currentUser.id }),
        },
        currentUser.id
      );
      if (!json.success) return alert(json.error || t("delete_error"));
      await load();
    } catch (error) {
      console.error("Ошибка при удалении пользователя:", error);
      alert(t("delete_user_error"));
    } finally {
      setLoading(false);
    }
  }

  const toggleUserRole = (userId: string, roleId: string) => {
    console.log(`🔀 toggleUserRole called: userId=${userId}, roleId=${roleId}`);

    setUsers(prevUsers => {
      const updatedUsers = prevUsers.map(user => {
        if (user.id === userId) {
          const currentRoles = user.roles || [];
          const hasRole = currentRoles.some(r => r.role.id === roleId);

          let newRoles;
          if (hasRole) {
            newRoles = currentRoles.filter(r => r.role.id !== roleId);
          } else {
            const roleToAdd = roles.find(r => r.id === roleId);
            if (roleToAdd) {
              newRoles = [
                ...currentRoles,
                { id: `${userId}-${roleId}`, role: roleToAdd },
              ];
            } else {
              newRoles = currentRoles;
            }
          }

          // Создаем полностью новый объект для триггера ререндера
          return { ...user, roles: newRoles };
        }
        return user;
      });

      // Обновляем editing состояние если редактируется этот пользователь
      if (editing && editing.id === userId) {
        const updatedUser = updatedUsers.find(u => u.id === userId);
        if (updatedUser) {
          // Используем setTimeout чтобы избежать конфликтов с setState
          setTimeout(() => {
            setEditing({ ...updatedUser });
          }, 0);
        }
      }

      return updatedUsers;
    });
  };

  const getUserRoleIds = (user: UserItem): string[] => {
    return (user.roles || []).map(r => r.role.id);
  };

  const handlePasswordChange = async () => {
    if (!editing || !newPassword) return;

    try {
      const json = await apiFetch(
        `/api/users/${editing.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            name: editing.name,
            email: editing.email,
            password: newPassword,
            actorId: currentUser.id,
          }),
        },
        currentUser.id
      );

      if (json.success) {
        setNewPassword("");
        setIsChangingPassword(false);
        alert(t("password_changed_success"));
      } else {
        alert(json.error || t("password_change_error"));
      }
    } catch (error) {
      console.error("Ошибка при смене пароля:", error);
      alert(t("password_change_general_error"));
    }
  };

  const activeRoleAssignments = users.reduce(
    (total, user) => total + (user.roles?.length || 0),
    0
  );

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Заголовок */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <svg
              className="w-8 h-8 text-blue-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M15 19.128a9.38 9.38 0 0 0 2.625.372a9.337 9.337 0 0 0 4.121-.952a4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0a3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0a2.625 2.625 0 0 1 5.25 0Z"
              />
            </svg>
            <h1 className="text-2xl font-bold text-gray-900">
              {t("page_title")}
            </h1>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={load}
              disabled={loading}
              className="flex items-center space-x-1 px-3 py-1.5 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors disabled:opacity-50"
            >
              <svg
                className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              <span className="text-sm">{t("reload_button")}</span>
            </button>

            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="flex items-center space-x-1 px-3 py-1.5 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
            >
              {isCollapsed ? (
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              ) : (
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 15l7-7 7 7"
                  />
                </svg>
              )}
              <span className="text-sm">
                {isCollapsed ? t("expand_button") : t("collapse_button")}
              </span>
            </button>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {hasChanges && (
            <>
              <button
                onClick={discardChanges}
                className="flex items-center space-x-1 px-3 py-1.5 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
                <span className="text-sm">{t("discard_button")}</span>
              </button>

              <button
                onClick={saveChanges}
                disabled={saving}
                className="flex items-center space-x-1 px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {saving ? (
                  <svg
                    className="w-4 h-4 animate-spin"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                ) : (
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                )}
                <span className="text-sm">
                  {saving ? t("saving_button") : t("save_button")}
                </span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Статистика */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center space-x-2">
            <UserGroupIcon className="w-5 h-5 text-blue-600" />
            <span className="text-sm text-gray-600">{t("total_users")}</span>
          </div>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {users.length}
          </p>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center space-x-2">
            <svg
              className="w-5 h-5 text-purple-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
              />
            </svg>
            <span className="text-sm text-gray-600">{t("active_roles")}</span>
          </div>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {roles.length}
          </p>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center space-x-2">
            <svg
              className="w-5 h-5 text-green-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 10V3L4 14h7v7l9-11h-7z"
              />
            </svg>
            <span className="text-sm text-gray-600">
              {t("role_assignments")}
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {activeRoleAssignments}
          </p>
        </div>
      </div>

      {/* Форма создания пользователя */}
      {creating && (
        <div className="mb-6 bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-4 bg-gray-50 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">
              {t("create_user_title")}
            </h3>
          </div>

          <div className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t("email_label")} *
                </label>
                <input
                  type="email"
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder={t("email_placeholder")}
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t("name_label")}
                </label>
                <input
                  type="text"
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder={t("name_placeholder")}
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                />
              </div>

              {/* НОВОЕ ПОЛЕ ПАРОЛЯ */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t("password_label")}
                </label>
                <input
                  type="password"
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder={t("password_placeholder")}
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                />
                <p className="text-xs text-gray-500 mt-1">
                  {t("default_password_hint")}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t("initial_role_label")}
                </label>
                <select
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  value={form.initialRoleId}
                  onChange={e =>
                    setForm({ ...form, initialRoleId: e.target.value })
                  }
                >
                  <option value="">{t("no_role_option")}</option>
                  {roles.map(r => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4 flex space-x-3">
              <button
                onClick={createUser}
                disabled={loading}
                className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
                <span>{t("create_button")}</span>
              </button>

              <button
                onClick={() => setCreating(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                {t("cancel_button")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Основной контент */}
      {!isCollapsed && (
        <div className="grid grid-cols-12 gap-6">
          {/* Левая панель - список пользователей */}
          <div className="col-span-12 lg:col-span-4">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="flex justify-between items-center p-4 bg-gray-50 border-b border-gray-200">
                <h3 className="inline text-lg font-semibold text-gray-900">
                  {t("users_list_title")}
                </h3>
                <button
                  onClick={() => {
                    setCreating(!creating);
                    setEditing(null);
                  }}
                  className="flex items-center space-x-1 px-2.5 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                    />
                  </svg>
                  <span>{t("create_button")}</span>
                </button>
              </div>

              <div className="max-h-96 min-w-[335px] overflow-y-auto">
                {loading && users.length === 0 ? (
                  <div className="p-4 text-center text-gray-500">
                    {t("loading")}
                  </div>
                ) : (
                  <div className="divide-y divide-gray-200">
                    {users.map(user => {
                      const originalUser = originalUsers.find(
                        u => u.id === user.id
                      );
                      const isChanged =
                        originalUser &&
                        (JSON.stringify(
                          (user.roles || []).map(r => r.role.id).sort()
                        ) !==
                          JSON.stringify(
                            (originalUser.roles || [])
                              .map(r => r.role.id)
                              .sort()
                          ) ||
                          user.name !== originalUser.name ||
                          user.email !== originalUser.email);

                      return (
                        <div
                          key={user.id}
                          className={`p-4 transition-colors ${
                            editing?.id === user.id
                              ? "bg-blue-50 border-r-4 border-blue-500"
                              : "hover:bg-gray-50"
                          } ${isChanged ? "bg-orange-50" : ""}`}
                        >
                          <div className="flex items-center justify-between">
                            <button
                              onClick={() => {
                                setEditing(user);
                                setCreating(false);
                              }}
                              className="flex-1 text-left"
                            >
                              <div className="flex items-center space-x-3">
                                <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                                  <svg
                                    className="w-4 h-4 text-gray-600"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                                    />
                                  </svg>
                                </div>

                                <div>
                                  <div className="flex items-center space-x-2">
                                    <h4 className="font-medium text-gray-900">
                                      {user.name || user.email}
                                    </h4>
                                    {isChanged && (
                                      <span className="px-2 py-0.5 bg-orange-100 text-orange-800 text-xs font-medium rounded-full">
                                        {t("changed_badge")}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-sm text-gray-600">
                                    {user.email}
                                  </p>
                                  {user.roles && user.roles.length > 0 && (
                                    <div className="flex flex-wrap gap-1 mt-1">
                                      {user.roles.slice(0, 2).map(role => (
                                        <span
                                          key={role.id}
                                          className="px-2 py-0.5 bg-blue-100 text-blue-800 text-xs rounded-full"
                                        >
                                          {role.role.name}
                                        </span>
                                      ))}
                                      {user.roles.length > 2 && (
                                        <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full">
                                          +{user.roles.length - 2}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </button>

                            <button
                              onClick={() => deleteUser(user.id)}
                              className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                              title={t("delete_user_title")}
                            >
                              <svg
                                className="w-4 h-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                />
                              </svg>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Правая панель - редактирование пользователя */}
          <div
            className="col-span-12 lg:col-span-8"
            key={`edit-panel-${editing?.id || "none"}-${forceUpdate}`}
          >
            {editing ? (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-4 bg-gray-50 border-b border-gray-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">
                        {t("edit_user_title")}
                      </h3>
                      <p className="text-sm text-gray-600 mt-1">
                        {t("edit_user_description")}
                      </p>
                    </div>

                    {hasChanges && (
                      <div className="flex items-center space-x-2 px-3 py-1.5 bg-orange-100 text-orange-800 rounded-lg">
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.664-.833-2.464 0L4.35 16.5c-.77.833.192 2.5 1.732 2.5z"
                          />
                        </svg>
                        <span className="text-sm font-medium">
                          {t("has_changes_badge")}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-4 space-y-6">
                  {/* Основная информация */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        {t("name_label")}
                      </label>
                      <input
                        type="text"
                        className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        value={editing.name || ""}
                        onChange={e => {
                          const updatedUsers = users.map(u =>
                            u.id === editing.id
                              ? { ...u, name: e.target.value }
                              : u
                          );
                          setUsers(updatedUsers);
                          setEditing({ ...editing, name: e.target.value });
                        }}
                        placeholder={t("name_placeholder")}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        {t("email_label")}
                      </label>
                      <input
                        type="email"
                        className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        value={editing.email || ""}
                        onChange={e => {
                          const updatedUsers = users.map(u =>
                            u.id === editing.id
                              ? { ...u, email: e.target.value }
                              : u
                          );
                          setUsers(updatedUsers);
                          setEditing({ ...editing, email: e.target.value });
                        }}
                        placeholder={t("email_placeholder")}
                      />
                    </div>
                  </div>

                  {/* Пароль */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-sm font-medium text-gray-700">
                        {t("password_label")}
                      </label>
                      <button
                        onClick={() =>
                          setIsChangingPassword(!isChangingPassword)
                        }
                        className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                      >
                        {isChangingPassword
                          ? t("cancel_password_button")
                          : t("change_password_button")}
                      </button>
                    </div>

                    {!isChangingPassword ? (
                      <div className="relative">
                        <input
                          type={showPassword ? "text" : "password"}
                          className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent pr-10 bg-gray-50"
                          value="••••••••"
                          readOnly
                        />
                        <button
                          type="button"
                          className="absolute inset-y-0 right-0 pr-3 flex items-center"
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? (
                            <EyeSlashIcon className="h-4 w-4 text-gray-400" />
                          ) : (
                            <EyeIcon className="h-4 w-4 text-gray-400" />
                          )}
                        </button>
                      </div>
                    ) : null}

                    <p className="text-xs text-gray-500 mt-1">
                      {t("password_hidden_hint")}
                    </p>

                    {/* Форма смены пароля */}
                    {isChangingPassword && (
                      <div className="border-t pt-4 mt-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {t("new_password_label")}
                        </label>
                        <div className="flex space-x-2">
                          <input
                            type="password"
                            className="flex-1 border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            value={newPassword}
                            onChange={e => setNewPassword(e.target.value)}
                            placeholder={t("new_password_placeholder")}
                          />
                          <button
                            onClick={handlePasswordChange}
                            disabled={!newPassword}
                            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {t("save_password_button")}
                          </button>
                          <button
                            onClick={() => {
                              setIsChangingPassword(false);
                              setNewPassword("");
                            }}
                            className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
                          >
                            {t("cancel_button")}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Роли */}
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h4 className="text-sm font-semibold text-gray-900">
                          {t("assigned_roles_title")}
                        </h4>
                        <p className="text-xs text-gray-500 mt-1">
                          {t("active_roles_count", {
                            active: editing.roles?.length || 0,
                            total: roles.length,
                          })}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {roles.map(role => {
                        const userRoleIds = getUserRoleIds(editing);
                        const isAssigned = userRoleIds.includes(role.id);

                        console.log(
                          `Role ${role.name} (${role.id}): assigned=${isAssigned}, userRoleIds=`,
                          userRoleIds
                        );

                        return (
                          <label
                            key={`role-${role.id}-update-${forceUpdate}`}
                            className={`flex items-center space-x-3 p-3 border rounded-lg cursor-pointer transition-colors ${
                              isAssigned
                                ? "bg-blue-50 border-blue-200 hover:bg-blue-100"
                                : "bg-white border-gray-200 hover:bg-gray-50"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isAssigned}
                              onChange={() =>
                                toggleUserRole(editing.id, role.id)
                              }
                              className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                            />
                            <span
                              className={`text-sm font-medium ${
                                isAssigned ? "text-blue-900" : "text-gray-700"
                              }`}
                            >
                              {role.name}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Действия */}
                  <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                    <div className="flex items-center space-x-3">
                      <button
                        onClick={saveChanges}
                        disabled={saving || !hasChanges}
                        className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <svg
                          className={`w-4 h-4 ${saving ? "animate-spin" : ""}`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                        <span>
                          {saving
                            ? t("saving_button")
                            : t("save_changes_button")}
                        </span>
                      </button>

                      <button
                        onClick={discardChanges}
                        disabled={!hasChanges}
                        className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {t("discard_button")}
                      </button>
                    </div>

                    <div className="text-xs text-gray-500">
                      {t("last_update")}:{" "}
                      {new Date(editing.createdAt).toLocaleDateString("ru-RU")}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-8 text-center">
                  <svg
                    className="w-12 h-12 text-gray-400 mx-auto mb-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                    />
                  </svg>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    {t("select_user_title")}
                  </h3>
                  <p className="text-gray-500 max-w-sm mx-auto">
                    {t("select_user_description")}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
