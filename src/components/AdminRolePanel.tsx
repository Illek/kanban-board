"use client";

import { useEffect, useState } from "react";
import { PlusIcon } from "@heroicons/react/24/outline";

type PermissionKey = string;

type RoleItem = {
  id: string;
  name: string;
  description?: string | null;
  permissions: Record<PermissionKey, boolean>;
};

export default function AdminRolePanel() {
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [allPermissions, setAllPermissions] = useState<PermissionKey[]>([]);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [rRes, pRes] = await Promise.all([
        fetch("/api/roles"),
        fetch("/api/permissions"),
      ]);

      const rJson = await rRes.json();
      const pJson = await pRes.json();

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
      }
      if (pJson.success) {
        setAllPermissions(pJson.data);
      }
    } catch (e) {
      console.error("Error loading data:", e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const togglePermission = async (
    roleId: string,
    permissionKey: PermissionKey
  ) => {
    const role = roles.find(r => r.id === roleId);
    if (!role) {
      await load();
      return;
    }

    // Оптимистичное обновление UI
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

    const enabled = !role.permissions[permissionKey];

    try {
      const res = await fetch(`/api/roles/${roleId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permissionKey: permissionKey, enabled }),
      });

      if (!res.ok) {
        await load(); // Откат UI на случай ошибки
        alert(`Ошибка сервера: ${res.status}`);
      }
    } catch (err) {
      console.error("togglePermission error:", err);
      await load(); // Откат UI на случай ошибки
      alert("Ошибка при обновлении роли");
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
      setRoles(prev => [{ ...json.data, permissions: {} }, ...prev]);
    } else {
      alert("Не удалось создать роль");
    }
  };

  const activePermissionsCount = roles.reduce((total, role) => {
    const enabledPermissions = Object.values(role.permissions).filter(
      value => value
    ).length;
    return total + enabledPermissions;
  }, 0);

  return (
    <div className="p-6 bg-[var(--bg-primary)] min-h-screen">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          Админ: Роли и права
        </h1>
        <div>
          <button
            onClick={createRole}
            className="px-3 py-1 rounded bg-[var(--btn-primary)] text-white"
          >
            <PlusIcon className="w-5 h-5 inline-block -mt-0.5" /> Создать роль
          </button>
          <button
            onClick={load}
            className=" space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Обновить
          </button>
        </div>
      </div>

      {/* Блок статистики */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-[var(--bg-secondary)] p-4 rounded-lg shadow">
          <p className="text-sm text-[var(--text-muted)]">Всего ролей</p>
          <p className="text-xl font-bold text-[var(--text-primary)]">
            {roles.length}
          </p>
        </div>
        <div className="bg-[var(--bg-secondary)] p-4 rounded-lg shadow">
          <p className="text-sm text-[var(--text-muted)]">Доступных прав</p>
          <p className="text-xl font-bold text-[var(--text-primary)]">
            {allPermissions.length}
          </p>
        </div>
        <div className="bg-[var(--bg-secondary)] p-4 rounded-lg shadow">
          <p className="text-sm text-[var(--text-muted)]">Активных прав</p>
          <p className="text-xl font-bold text-[var(--text-primary)]">
            {activePermissionsCount}
          </p>
        </div>
      </div>
      {/* Конец блока статистики */}

      {loading && (
        <div className="text-sm text-[var(--text-muted)]">Загрузка...</div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {roles.map(role => (
          <div
            key={role.id}
            className="bg-[var(--bg-secondary)] p-4 rounded shadow"
          >
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                  {role.name}
                </h3>
                {role.description && (
                  <div className="text-sm text-[var(--text-muted)]">
                    {role.description}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-3 text-sm text-[var(--text-muted)] max-h-60 overflow-auto pr-2">
              {allPermissions.map(perm => {
                const checked = !!role.permissions[perm];
                return (
                  <label
                    key={perm}
                    className="flex items-center gap-2 mb-2 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePermission(role.id, perm)}
                      className="h-4 w-4"
                    />
                    <span className="permission-label">{perm}</span>
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
