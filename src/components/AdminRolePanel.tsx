"use client";

import { useEffect, useState } from "react";

type RoleItem = {
  id: string;
  name: string;
  description?: string | null;
  permissions: Record<string, boolean> | any;
  canAssign?: string[] | null;
};

export default function AdminRolePanel() {
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [allPermissions, setAllPermissions] = useState<string[]>([]);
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
      if (rJson.success) setRoles(rJson.data);
      if (pJson.success) setAllPermissions(pJson.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const togglePermission = async (roleId: string, permission: string) => {
    const role = roles.find(r => r.id === roleId);
    if (!role) return;
    const currentPerms: Record<string, boolean> = role.permissions || {};
    const newPerms = {
      ...currentPerms,
      [permission]: !currentPerms[permission],
    };

    // Optimistic UI
    setRoles(prev =>
      prev.map(r => (r.id === roleId ? { ...r, permissions: newPerms } : r))
    );

    try {
      const res = await fetch(`/api/roles/${roleId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permissions: newPerms }),
      });
      const json = await res.json();
      if (!json.success) {
        // revert on error
        await load();
        alert("Ошибка обновления роли");
      }
    } catch (e) {
      console.error(e);
      await load();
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
      setRoles(prev => [json.data, ...prev]);
    } else {
      alert("Не удалось создать роль");
    }
  };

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
            Создать роль
          </button>
          <button
            onClick={load}
            className="ml-2 px-3 py-1 rounded bg-[var(--btn-secondary)]"
          >
            Обновить
          </button>
        </div>
      </div>

      {loading && (
        <div className="text-sm text-[var(--text-muted)]">Загрузка...</div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                const checked = !!(role.permissions && role.permissions[perm]);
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
                    <span className="text-sm">{perm}</span>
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

//? Этот компонент:
//? получает роли и весь каталог прав,
//? создает роли,
//? обновляет permissions у роли через PATCH /api/roles/:id.
