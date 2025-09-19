"use client";

import { useState } from "react";

// список всех возможных прав (обычно это придет с бэка)
const allPermissions = [
  "task.create",
  "task.view.own",
  "task.view.team",
  "task.edit.own",
  "task.assign.designer",
  "task.reassign",
  "gallery.view.own",
  "gallery.view.team",
  "gallery.full",
  "user.manage",
  "role.manage",
  "settings.manage",
];

// базовые роли (заглушка для UI)
const initialRoles = [
  {
    id: "1",
    name: "Admin",
    permissions: ["user.manage", "role.manage", "gallery.full"],
  },
  { id: "2", name: "Guest", permissions: ["task.create", "task.view.own"] },
  {
    id: "3",
    name: "Designer",
    permissions: ["task.take", "task.edit.own", "gallery.view.own"],
  },
  { id: "4", name: "Buyer", permissions: ["task.create", "task.view.own"] },
];

export default function AdminRolePanel() {
  const [roles, setRoles] = useState(initialRoles);

  const togglePermission = (roleId: string, permission: string) => {
    setRoles(prev =>
      prev.map(role => {
        if (role.id !== roleId) return role;
        const hasPerm = role.permissions.includes(permission);
        return {
          ...role,
          permissions: hasPerm
            ? role.permissions.filter(p => p !== permission)
            : [...role.permissions, permission],
        };
      })
    );
  };

  return (
    <div className="admin-panel">
      {/* Заголовок и описание */}
      <div className="admin-panel-header">
        <div>
          <h1 className="admin-panel-title">Управление ролями</h1>
          <p className="admin-panel-description">
            Настройка прав доступа и разрешений для пользовательских ролей
          </p>
        </div>
      </div>

      {/* Статистика */}
      <div className="admin-panel-stats">
        <div className="admin-stat-card">
          <div className="admin-stat-header">
            <span className="admin-stat-label">Всего ролей</span>
          </div>
          <p className="admin-stat-value">{roles.length}</p>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-header">
            <span className="admin-stat-label">Доступных прав</span>
          </div>
          <p className="admin-stat-value">{allPermissions.length}</p>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-header">
            <span className="admin-stat-label">Активных прав</span>
          </div>
          <p className="admin-stat-value">
            {roles.reduce((total, role) => total + role.permissions.length, 0)}
          </p>
        </div>
      </div>

      {/* Роли */}
      <div className="roles-section">
        <div className="roles-grid">
          {roles.map(role => (
            <div key={role.id} className="role-card">
              <div className="role-card-header">
                <h2 className="role-card-title">{role.name}</h2>
                <span className="role-permissions-count">
                  {role.permissions.length} из {allPermissions.length}
                </span>
              </div>

              <div className="role-permissions">
                {allPermissions.map(permission => (
                  <label key={permission} className="permission-item">
                    <input
                      type="checkbox"
                      className="permission-checkbox"
                      checked={role.permissions.includes(permission)}
                      onChange={() => togglePermission(role.id, permission)}
                    />
                    <span className="permission-label">{permission}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
