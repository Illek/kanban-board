// src/components/admin/AdminRolePanel.tsx
"use client";

import { useEffect, useState } from "react";
import { PERMISSIONS, AVAILABLE_PERMISSIONS } from "@/lib/permissions";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  ArrowPathIcon,
  PlusIcon,
  ShieldCheckIcon,
  UserGroupIcon,
  CheckIcon,
  ExclamationTriangleIcon,
  TrashIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { toast } from "react-hot-toast";
import { useTranslation } from "react-i18next";

type PermissionKey = string;

type RoleItem = {
  id: string;
  name: string;
  description?: string | null;
  permissions: Record<PermissionKey, boolean>;
};

// Централизованные человекочитаемые описания
const PERMISSION_LABELS: Record<string, string> = {
  [PERMISSIONS.BOARD_VIEW]: "permissions.board_view",
  [PERMISSIONS.BOARD_CREATE]: "permissions.board_create",
  [PERMISSIONS.BOARD_DELETE]: "permissions.board_delete",
  [PERMISSIONS.BOARD_EDIT]: "permissions.board_edit",

  [PERMISSIONS.COLUMN_CREATE]: "permissions.column_create",
  [PERMISSIONS.COLUMN_DELETE]: "permissions.column_delete",
  [PERMISSIONS.COLUMN_RENAME]: "permissions.column_rename",

  [PERMISSIONS.TASK_CREATE]: "permissions.task_create",
  [PERMISSIONS.TASK_FULL]: "permissions.task_full",
  [PERMISSIONS.TASK_EDIT]: "permissions.task_edit",
  [PERMISSIONS.TASK_EDIT_TITLE]: "permissions.task_edit_title",
  [PERMISSIONS.TASK_EDIT_DESCRIPTION]: "permissions.task_edit_description",
  [PERMISSIONS.TASK_EDIT_PRIORITY]: "permissions.task_edit_priority",
  [PERMISSIONS.TASK_ASSIGN_DESIGNER]: "permissions.task_assign_designer",
  [PERMISSIONS.TASK_ASSIGN]: "permissions.task_assign",
  [PERMISSIONS.TASK_EDIT_ASSIGNEE]: "permissions.task_edit_assignee",
  [PERMISSIONS.TASK_EDIT_DUEDATE]: "permissions.task_edit_duedate",
  [PERMISSIONS.TASK_EDIT_HOURS]: "permissions.task_edit_hours",
  [PERMISSIONS.TASK_EDIT_TAGS]: "permissions.task_edit_tags",
  [PERMISSIONS.TASK_EDIT_PROGRESS]: "permissions.task_edit_progress",
  [PERMISSIONS.TASK_UPLOAD_RESULT]: "permissions.task_upload_result",
  [PERMISSIONS.TASK_DOWNLOAD_RESULT]: "permissions.task_download_result",
  [PERMISSIONS.TASK_DELETE]: "permissions.task_delete",
  [PERMISSIONS.TASK_DELETE_OWN]: "permissions.task_delete_own",

  [PERMISSIONS.USER_MANAGE]: "permissions.user_manage",
  [PERMISSIONS.ROLE_MANAGE]: "permissions.role_manage",
};

// Группы прав — просто визуальная организация UI
const PERMISSION_GROUPS = {
  boards: {
    label: "permission_groups.boards",
    color: "text-blue-800 bg-blue-100 border-blue-100",
    permissions: [
      PERMISSIONS.BOARD_VIEW,
      PERMISSIONS.BOARD_CREATE,
      PERMISSIONS.BOARD_EDIT,
      PERMISSIONS.BOARD_DELETE,
    ],
  },
  columns: {
    label: "permission_groups.columns",
    color: "text-purple-800 bg-purple-100 border-purple-100",
    permissions: [
      PERMISSIONS.COLUMN_CREATE,
      PERMISSIONS.COLUMN_DELETE,
      PERMISSIONS.COLUMN_RENAME,
    ],
  },
  tasks: {
    label: "permission_groups.tasks",
    color: "text-green-800 bg-green-100 border-green-100",
    permissions: Object.values(PERMISSIONS).filter(p => p.startsWith("task.")),
  },
  users: {
    label: "permission_groups.users",
    color: "text-yellow-800 bg-yellow-100 border-yellow-100",
    permissions: [PERMISSIONS.USER_MANAGE],
  },
  roles: {
    label: "permission_groups.roles",
    color: "text-red-800 bg-red-100 border-red-100",
    permissions: [PERMISSIONS.ROLE_MANAGE],
  },
};

type AdminRolePanelProps = {
  currentUser: {
    id: string;
    email: string;
    name: string;
    role?: string;
  };
};

export function AdminRolePanel({ currentUser }: AdminRolePanelProps) {
  const { t } = useTranslation("adminRolePanel");
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [originalRoles, setOriginalRoles] = useState<RoleItem[]>([]);
  const [allPermissions, setAllPermissions] = useState<PermissionKey[]>([]);
  const [selectedRole, setSelectedRole] = useState<RoleItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const rRes = await fetch("/api/roles");
      const rJson = await rRes.json();

      if (rJson.success) {
        const rolesWithPermsMap = rJson.data.map((r: any) => ({
          ...r,
          permissions: (r.permissions || []).reduce(
            (acc: Record<PermissionKey, boolean>, p: any) => {
              if (p.permissionKey) {
                acc[p.permissionKey] = true;
              }
              return acc;
            },
            {}
          ),
        }));
        setRoles(rolesWithPermsMap);
        setOriginalRoles(JSON.parse(JSON.stringify(rolesWithPermsMap)));

        if (rolesWithPermsMap.length > 0 && !selectedRole) {
          setSelectedRole(rolesWithPermsMap[0]);
        }

        setHasChanges(false);
      }

      setAllPermissions(AVAILABLE_PERMISSIONS);
    } catch (e) {
      console.error("Error loading data:", e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  // Проверка на наличие изменений
  useEffect(() => {
    const hasAnyChanges = roles.some((role, index) => {
      const originalRole = originalRoles[index];
      if (!originalRole) return true;

      return (
        JSON.stringify(role.permissions) !==
        JSON.stringify(originalRole.permissions)
      );
    });

    setHasChanges(hasAnyChanges);
  }, [roles, originalRoles]);

  const togglePermission = (roleId: string, permissionKey: PermissionKey) => {
    const role = roles.find(r => r.id === roleId);
    if (!role) return;

    // Блокируем изменения для роли Admin
    if (role.name === "Admin") {
      return;
    }

    // Локальное обновление без запроса к серверу
    const updatedRoles = roles.map(r => {
      if (r.id === roleId) {
        const isCurrentlyEnabled = !!r.permissions[permissionKey];
        return {
          ...r,
          permissions: {
            ...r.permissions,
            [permissionKey]: !isCurrentlyEnabled,
          },
        };
      }
      return r;
    });

    setRoles(updatedRoles);

    // Обновляем selectedRole если это текущая выбранная роль
    if (selectedRole?.id === roleId) {
      const updatedRole = updatedRoles.find(r => r.id === roleId);
      if (updatedRole) {
        setSelectedRole(updatedRole);
      }
    }
  };

  const toggleAllPermissions = (roleId: string, enable: boolean) => {
    const role = roles.find(r => r.id === roleId);
    if (!role || role.name === "Admin") return;

    const newPermissions: Record<PermissionKey, boolean> = {};
    allPermissions.forEach(perm => {
      newPermissions[perm] = enable;
    });

    // Локальное обновление без запроса к серверу
    const updatedRoles = roles.map(r =>
      r.id === roleId ? { ...r, permissions: newPermissions } : r
    );
    setRoles(updatedRoles);

    if (selectedRole?.id === roleId) {
      setSelectedRole({ ...selectedRole, permissions: newPermissions });
    }
  };

  const saveChanges = async () => {
    if (!hasChanges) return;

    setSaving(true);
    let errorOccurred = false;

    try {
      // Обновляем только измененные роли - используем индивидуальные запросы
      for (const role of roles) {
        const originalRole = originalRoles.find(r => r.id === role.id);
        if (!originalRole) continue;

        // Проверяем, изменились ли разрешения для этой роли
        if (
          JSON.stringify(role.permissions) !==
          JSON.stringify(originalRole.permissions)
        ) {
          // Отправляем каждое изменение отдельным запросом (как в старом коде)
          for (const [permissionKey, enabled] of Object.entries(
            role.permissions
          )) {
            const originalEnabled = !!originalRole.permissions[permissionKey];

            if (enabled !== originalEnabled) {
              const res = await fetch(`/api/roles/${role.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ permissionKey, enabled }),
              });

              if (!res.ok) {
                console.error(
                  `Ошибка при обновлении роли ${role.name}:`,
                  res.status
                );
                errorOccurred = true;
                break;
              }
            }
          }

          if (errorOccurred) break;
        }
      }

      if (!errorOccurred) {
        // Обновляем оригинальное состояние после успешного сохранения
        setOriginalRoles(JSON.parse(JSON.stringify(roles)));
        setHasChanges(false);
        toast.success(t("changes_saved_success"));
      } else {
        toast.error(t("save_error_partial"));
        // Перезагружаем данные с сервера
        await load();
      }
    } catch (err) {
      console.error("saveChanges error:", err);
      toast.error(t("save_error"));
      // Перезагружаем данные с сервера
      await load();
    } finally {
      setSaving(false);
    }
  };

  const discardChanges = () => {
    setRoles(JSON.parse(JSON.stringify(originalRoles)));
    setHasChanges(false);

    // Обновляем selectedRole если она была изменена
    if (selectedRole) {
      const originalSelectedRole = originalRoles.find(
        r => r.id === selectedRole.id
      );
      if (originalSelectedRole) {
        setSelectedRole(originalSelectedRole);
      }
    }
  };

  const createRole = async () => {
    const name = prompt(t("create_role_prompt"))?.trim();
    if (!name) return;

    const res = await fetch("/api/roles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, permissions: {} }),
    });

    const json = await res.json();
    if (json.success) {
      // Перезагружаем данные после создания новой роли
      await load();
    } else {
      toast.error(t("create_role_error"));
    }
  };

  const deleteRole = async (roleId: string) => {
    const role = roles.find(r => r.id === roleId);
    if (!role) return;

    if (role.name === "Admin") {
      toast.error(t("delete_admin_error"));
      return;
    }

    if (!confirm(t("delete_role_confirm", { roleName: role.name }))) {
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/roles/${roleId}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": currentUser?.id ?? "",
        },
        body: JSON.stringify({ actorId: currentUser?.id }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        console.error("Delete role failed:", json);
        toast.error(t("delete_role_error") + (json?.error || res.status));
        return;
      }

      // Перезагрузим данные с сервера, чтобы UI синхронизировался с DB
      await load();
    } catch (err) {
      console.error("Failed to delete role:", err);
      toast.error(t("delete_role_network_error"));
    } finally {
      setLoading(false);
    }
  };

  const isAdmin = (role: RoleItem) => role.name === "Admin";

  const getEnabledPermissionsCount = (role: RoleItem) => {
    // Для администратора считаем все разрешения как активные
    if (isAdmin(role)) {
      return allPermissions.length;
    }

    // Для остальных ролей считаем только включенные разрешения
    return Object.values(role.permissions).filter(Boolean).length;
  };

  const areAllPermissionsEnabled = (role: RoleItem) => {
    return allPermissions.every(perm => role.permissions[perm]);
  };

  const activePermissionsCount = roles.reduce((total, role) => {
    return total + getEnabledPermissionsCount(role);
  }, 0);

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Заголовок */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <ShieldCheckIcon className="w-8 h-8 text-blue-600" />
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
              <ArrowPathIcon
                className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
              />
              <span className="text-sm">{t("reload")}</span>
            </button>

            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="flex items-center space-x-1 px-3 py-1.5 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
            >
              {isCollapsed ? (
                <ChevronDownIcon className="w-4 h-4" />
              ) : (
                <ChevronUpIcon className="w-4 h-4" />
              )}
              <span className="text-sm">
                {isCollapsed ? t("expand") : t("collapse")}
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
                <XMarkIcon className="w-4 h-4" />
                <span className="text-sm">{t("discard_changes")}</span>
              </button>

              <button
                onClick={saveChanges}
                disabled={saving}
                className="flex items-center space-x-1 px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {saving ? (
                  <ArrowPathIcon className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckIcon className="w-4 h-4" />
                )}
                <span className="text-sm">{t("save_changes")}</span>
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
            <span className="text-sm text-gray-600">{t("total_roles")}</span>
          </div>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {roles.length}
          </p>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center space-x-2">
            <ShieldCheckIcon className="w-5 h-5 text-purple-600" />
            <span className="text-sm text-gray-600">
              {t("available_permissions")}
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {allPermissions.length}
          </p>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center space-x-2">
            <CheckIcon className="w-5 h-5 text-green-600" />
            <span className="text-sm text-gray-600">
              {t("active_permissions")}
            </span>
          </div>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {activePermissionsCount}
          </p>
        </div>
      </div>

      {/* Основной контент */}
      {!isCollapsed && (
        <div className="grid grid-cols-12 gap-6">
          {/* Левая панель - список ролей */}
          <div className="col-span-12 lg:col-span-4">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="p-4 bg-gray-50 border-b border-gray-200 flex justify-between items-center">
                <h3 className="text-lg font-semibold text-gray-900">
                  {t("roles")}
                </h3>
                <button
                  onClick={createRole}
                  className="flex items-center space-x-1 px-2.5 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                >
                  <PlusIcon className="w-4 h-4" />
                  <span>{t("create")}</span>
                </button>
              </div>

              <div className="max-h-96 overflow-y-auto">
                {loading ? (
                  <div className="p-4 text-center text-gray-500">
                    {t("loading")}
                  </div>
                ) : (
                  <div className="divide-y divide-gray-200">
                    {roles.map(role => {
                      // Проверяем, изменилась ли роль
                      const originalRole = originalRoles.find(
                        r => r.id === role.id
                      );
                      const isChanged =
                        originalRole &&
                        JSON.stringify(role.permissions) !==
                          JSON.stringify(originalRole.permissions);

                      return (
                        <div
                          key={role.id}
                          className={`p-3 transition-colors ${
                            selectedRole?.id === role.id
                              ? "bg-blue-50 border-r-4 border-blue-500"
                              : ""
                          } ${isChanged ? "bg-orange-50" : ""}`}
                        >
                          <div className="flex items-center justify-between">
                            <button
                              onClick={() => setSelectedRole(role)}
                              className="flex-1 text-left"
                            >
                              <div className="flex items-center space-x-2">
                                <h4 className="font-medium text-gray-900">
                                  {role.name}
                                </h4>
                                {isAdmin(role) && (
                                  <span className="px-2 py-0.5 bg-red-100 text-red-800 text-xs font-medium rounded-full">
                                    {t("admin_badge")}
                                  </span>
                                )}
                                {isChanged && (
                                  <span className="px-2 py-0.5 bg-orange-100 text-orange-800 text-xs font-medium rounded-full">
                                    {t("changed_badge")}
                                  </span>
                                )}
                              </div>
                              {role.description && (
                                <p className="text-sm text-gray-600 mt-1">
                                  {role.description}
                                </p>
                              )}
                            </button>

                            <div className="flex items-center space-x-2">
                              <div className="text-right">
                                <div className="text-sm font-medium text-gray-900">
                                  {getEnabledPermissionsCount(role)}/
                                  {allPermissions.length}
                                </div>
                                <div className="text-xs text-gray-500">
                                  {t("permissions_count")}
                                </div>
                              </div>

                              {!isAdmin(role) && (
                                <button
                                  onClick={() => deleteRole(role.id)}
                                  className="p-1 text-red-500 hover:bg-red-50 rounded transition-colors"
                                  title={t("delete_role_tooltip")}
                                >
                                  <TrashIcon className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Правая панель - разрешения */}
          <div className="col-span-12 lg:col-span-8">
            {selectedRole ? (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-4 bg-gray-50 border-b border-gray-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
                        <span>
                          {t("permissions_for_role", {
                            roleName: selectedRole.name,
                          })}
                        </span>
                        {isAdmin(selectedRole) && (
                          <span className="px-2 py-0.5 bg-red-100 text-red-800 text-xs font-medium rounded-full">
                            {t("locked_badge")}
                          </span>
                        )}
                      </h3>
                      <p className="text-sm text-gray-600 mt-1">
                        {t("active_permissions_count", {
                          active: getEnabledPermissionsCount(selectedRole),
                          total: allPermissions.length,
                        })}
                      </p>
                    </div>

                    {/* Уведомление о несохраненных изменениях */}
                    <div className="flex items-center space-x-4">
                      {hasChanges && (
                        <div className="flex items-center space-x-2 px-3 py-1.5 bg-orange-100 text-orange-800 rounded-lg">
                          <ExclamationTriangleIcon className="w-4 h-4" />
                          <span className="text-sm font-medium">
                            {t("unsaved_changes")}
                          </span>
                        </div>
                      )}

                      {!isAdmin(selectedRole) && (
                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={areAllPermissionsEnabled(selectedRole)}
                            onChange={e =>
                              toggleAllPermissions(
                                selectedRole.id,
                                e.target.checked
                              )
                            }
                            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                          />
                          <span className="text-sm font-medium text-gray-700">
                            {t("select_all")}
                          </span>
                        </label>
                      )}
                    </div>
                  </div>
                </div>

                <div className="p-4 max-h-96 overflow-y-auto">
                  <div className="space-y-2">
                    {Object.entries(PERMISSION_GROUPS).map(
                      ([groupKey, group]) => {
                        const groupPermissions = group.permissions.filter(
                          perm => allPermissions.includes(perm)
                        );

                        if (groupPermissions.length === 0) return null;

                        return (
                          <div key={groupKey} className="space-y-2 ">
                            <div
                              className={`inline-flex items-center px-2 py-1 rounded-full border text-xs font-medium ${group.color}`}
                            >
                              {t(group.label)}
                            </div>

                            <div className="grid grid-cols-1 gap-2">
                              {groupPermissions.map(perm => {
                                const isEnabled =
                                  !!selectedRole.permissions[perm];
                                const isAdminRole = isAdmin(selectedRole);

                                return (
                                  <label
                                    key={perm}
                                    className={`flex items-start space-x-3 py-1 px-3 rounded-lg border transition-colors ${
                                      isAdminRole
                                        ? "bg-gray-50 border-gray-200 cursor-not-allowed"
                                        : isEnabled
                                        ? "bg-blue-50 border-blue-200 cursor-pointer hover:bg-blue-100"
                                        : "bg-white border-gray-200 cursor-pointer hover:bg-gray-50"
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={isAdminRole ? true : isEnabled}
                                      disabled={isAdminRole}
                                      onChange={() =>
                                        togglePermission(selectedRole.id, perm)
                                      }
                                      className={`mt-0.5 w-4 h-4 border-gray-300 rounded focus:ring-blue-500 ${
                                        isAdminRole
                                          ? "text-gray-400 cursor-not-allowed"
                                          : "text-blue-600"
                                      }`}
                                    />
                                    <div className="flex-1">
                                      <span
                                        className={`text-sm font-medium ${
                                          isAdminRole
                                            ? "text-gray-400"
                                            : isEnabled
                                            ? "text-blue-900"
                                            : "text-gray-900"
                                        }`}
                                      >
                                        {t(PERMISSION_LABELS[perm] || perm)}
                                      </span>
                                      <div
                                        className={`text-xs font-mono mt-1 ${
                                          isAdminRole
                                            ? "text-gray-400"
                                            : "text-gray-500"
                                        }`}
                                      >
                                        {perm}
                                      </div>
                                    </div>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        );
                      }
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
                <ShieldCheckIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {t("select_role_title")}
                </h3>
                <p className="text-gray-600">{t("select_role_description")}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {isCollapsed && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 text-center">
          <ChevronDownIcon className="w-10 h-10 text-gray-300 mx-auto" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {t("panel_collapsed_title")}
          </h3>
          <p className="text-gray-600">{t("panel_collapsed_description")}</p>
        </div>
      )}
    </div>
  );
}
