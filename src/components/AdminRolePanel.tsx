// src/components/admin/AdminRolePanel.tsx
"use client";

import { useEffect, useState } from "react";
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

type PermissionKey = string;

type RoleItem = {
  id: string;
  name: string;
  description?: string | null;
  permissions: Record<PermissionKey, boolean>;
};

// Человекочитаемые описания разрешений
const PERMISSION_LABELS: Record<string, string> = {
  // User permissions
  "user.manage": "Управление всеми пользователями",
  "user.add.designer": "Добавление новых дизайнеров",

  // Role permissions
  "role.manage": "Управление ролями и правами",

  // Task permissions
  "task.full": "Полный доступ к задачам",
  "task.create": "Создание новых задач",
  "task.view.own": "Просмотр собственных задач",
  "task.chat": "Участие в чатах задач",
  "task.download.result": "Скачивание результатов",
  "task.view.team": "Просмотр задач команды",
  "task.assign.designer": "Назначение дизайнеров",
  "task.reassign": "Переназначение задач",
  "task.take": "Взятие задач в работу",
  "task.view.assigned": "Просмотр назначенных задач",
  "task.edit.progress": "Редактирование прогресса",
  "task.set.deadline": "Установка дедлайнов",
  "task.upload.result": "Загрузка результатов",
  "task.edit.own": "Редактирование своих задач",

  // Gallery permissions
  "gallery.full": "Полный доступ к галерее",
  "gallery.view.team": "Просмотр галереи команды",
  "gallery.view.own": "Просмотр личной галереи",
  "gallery.view.shared": "Просмотр общей галереи",

  // Settings permissions
  "settings.manage": "Управление настройками системы",
};

// Группировка разрешений по категориям
const PERMISSION_GROUPS: Record<
  string,
  { label: string; color: string; permissions: string[] }
> = {
  user: {
    label: "Пользователи",
    color: "text-green-800 bg-green-100 border-green-100",
    permissions: ["user.manage", "user.add.designer"],
  },
  role: {
    label: "Роли",
    color: "text-green-800 bg-green-100 border-green-100",
    permissions: ["role.manage"],
  },
  task: {
    label: "Задачи",
    color: "text-green-800 bg-green-100 border-green-100",
    permissions: [
      "task.full",
      "task.create",
      "task.view.own",
      "task.chat",
      "task.download.result",
      "task.view.team",
      "task.assign.designer",
      "task.reassign",
      "task.take",
      "task.view.assigned",
      "task.edit.progress",
      "task.set.deadline",
      "task.upload.result",
      "task.edit.own",
    ],
  },
  gallery: {
    label: "Галерея",
    color: "text-green-800 bg-green-100 border-green-100",
    permissions: [
      "gallery.full",
      "gallery.view.team",
      "gallery.view.own",
      "gallery.view.shared",
    ],
  },
  settings: {
    label: "Настройки",
    color: "text-green-800 bg-green-100 border-green-100",
    permissions: ["settings.manage"],
  },
};

// -----------------------------------------------------------
// Генерируем полный список ключей разрешений локально,
// так как компонент сам знает о всех разрешениях.
const ALL_PERMISSION_KEYS: PermissionKey[] = Object.values(
  PERMISSION_GROUPS
).flatMap(group => group.permissions);
// -----------------------------------------------------------

const fetchRolesAndPermissions = async () => {
  const res = await fetch("/api/roles");
  const json = await res.json();
  if (!json.success) throw new Error(json.message);
  return json.data;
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
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [originalRoles, setOriginalRoles] = useState<RoleItem[]>([]);
  // Исходно: const [allPermissions, setAllPermissions] = useState<PermissionKey[]>([]);
  const [allPermissions, setAllPermissions] = useState<PermissionKey[]>([]);
  const [selectedRole, setSelectedRole] = useState<RoleItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  async function load() {
    setLoading(true);
    try {
      // -------------------------------------------------------------
      // УДАЛЯЕМ вызов fetch("/api/permissions"), так как он, вероятно, не работает для этой цели
      // const [rRes, pRes] = await Promise.all([
      //   fetch("/api/roles"),
      //   fetch("/api/permissions"),
      // ]);
      const rRes = await fetch("/api/roles");
      // -------------------------------------------------------------

      const rJson = await rRes.json();
      // const pJson = await pRes.json(); // <-- Удалено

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

        // Выбираем первую роль по умолчанию
        if (rolesWithPermsMap.length > 0 && !selectedRole) {
          setSelectedRole(rolesWithPermsMap[0]);
        }

        setHasChanges(false);
      }

      setAllPermissions(ALL_PERMISSION_KEYS);
      // -------------------------------------------------------------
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
        alert("Изменения успешно сохранены!");
      } else {
        alert(
          "Произошла ошибка при сохранении. Некоторые изменения могли не сохраниться."
        );
        // Перезагружаем данные с сервера
        await load();
      }
    } catch (err) {
      console.error("saveChanges error:", err);
      alert("Ошибка при сохранении изменений");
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
    const name = prompt("Название роли (например: 'Project Manager')")?.trim();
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
      alert("Не удалось создать роль");
    }
  };

  const deleteRole = async (roleId: string) => {
    const role = roles.find(r => r.id === roleId);
    if (!role) return;

    if (role.name === "Admin") {
      alert("Нельзя удалить роль администратора");
      return;
    }

    if (!confirm(`Вы уверены, что хотите удалить роль "${role.name}"?`)) {
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/roles/${roleId}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        console.error("Delete role failed:", json);
        alert("Ошибка при удалении роли: " + (json?.error || res.status));
        return;
      }

      // Перезагрузим данные с сервера, чтобы UI синхронизировался с DB
      await load();
    } catch (err) {
      console.error("Failed to delete role:", err);
      alert("Ошибка сети при удалении роли");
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
              Управление ролями и правами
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
              <span className="text-sm">Перезагрузить</span>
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
                {isCollapsed ? "Развернуть" : "Свернуть"}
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
                <span className="text-sm">Отменить</span>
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
                <span className="text-sm">Сохранить</span>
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
            <span className="text-sm text-gray-600">Всего ролей</span>
          </div>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {roles.length}
          </p>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center space-x-2">
            <ShieldCheckIcon className="w-5 h-5 text-purple-600" />
            <span className="text-sm text-gray-600">Доступных прав</span>
          </div>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            {allPermissions.length}
          </p>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center space-x-2">
            <CheckIcon className="w-5 h-5 text-green-600" />
            <span className="text-sm text-gray-600">Активных прав</span>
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
                <h3 className="text-lg font-semibold text-gray-900">Роли</h3>
                <button
                  onClick={createRole}
                  className="flex items-center  space-x-1 px-2.5 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                >
                  <PlusIcon className="w-4 h-4" />
                  <span>Создать</span>
                </button>
              </div>

              <div className="max-h-96 overflow-y-auto">
                {loading ? (
                  <div className="p-4 text-center text-gray-500">
                    Загрузка...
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
                                    Admin
                                  </span>
                                )}
                                {isChanged && (
                                  <span className="px-2 py-0.5 bg-orange-100 text-orange-800 text-xs font-medium rounded-full">
                                    Изменено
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
                                  прав
                                </div>
                              </div>

                              {!isAdmin(role) && (
                                <button
                                  onClick={() => deleteRole(role.id)}
                                  className="p-1 text-red-500 hover:bg-red-50 rounded transition-colors"
                                  title="Удалить роль"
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
                        <span>Разрешения для роли "{selectedRole.name}"</span>
                        {isAdmin(selectedRole) && (
                          <span className="px-2 py-0.5 bg-red-100 text-red-800 text-xs font-medium rounded-full">
                            Заблокировано
                          </span>
                        )}
                      </h3>
                      <p className="text-sm text-gray-600 mt-1">
                        Активно: {getEnabledPermissionsCount(selectedRole)} из{" "}
                        {allPermissions.length} разрешений
                      </p>
                    </div>

                    {/* Уведомление о несохраненных изменениях */}
                    <div className="flex items-center space-x-4">
                      {hasChanges && (
                        <div className="flex items-center space-x-2 px-3 py-1.5 bg-orange-100 text-orange-800 rounded-lg">
                          <ExclamationTriangleIcon className="w-4 h-4" />
                          <span className="text-sm font-medium">
                            Есть изменения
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
                            Выбрать все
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
                              {group.label}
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
                                        {PERMISSION_LABELS[perm] || perm}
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
                  Выберите роль
                </h3>
                <p className="text-gray-600">
                  Выберите роль из списка слева для просмотра и редактирования
                  разрешений
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {isCollapsed && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 text-center">
          <ChevronDownIcon className="w-10 h-10 text-gray-300 mx-auto" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Панель свернута
          </h3>
          <p className="text-gray-600">
            Нажмите "Развернуть" чтобы показать управление ролями
          </p>
        </div>
      )}
    </div>
  );
}
