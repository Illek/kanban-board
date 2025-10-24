// src/app/api/roles/[id]/route.ts

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * PATCH /api/roles/:id
 * Тело: { permissionKey: string, enabled: boolean }
 * Включает/отключает разрешение для роли (создаёт/удаляет запись RolePermission).
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: roleId } = await params;
  let body: any;

  try {
    body = await req.json();
  } catch (e) {
    return NextResponse.json(
      { success: false, error: "Invalid JSON" },
      { status: 400 }
    );
  }

  const { permissionKey, enabled } = body ?? {};

  console.log("🔧 PATCH /api/roles/[id]:", { roleId, permissionKey, enabled });

  if (!permissionKey || typeof enabled !== "boolean") {
    return NextResponse.json(
      {
        success: false,
        error: "Invalid request body: permissionKey and enabled required",
      },
      { status: 400 }
    );
  }

  try {
    const role = await prisma.role.findUnique({ where: { id: roleId } });
    if (!role) {
      return NextResponse.json(
        { success: false, error: "Role not found" },
        { status: 404 }
      );
    }

    console.log("📋 Role found:", role.name);

    // Защита от изменения роли Admin
    if (role.name === "Admin" || role.name.toLowerCase() === "admin") {
      return NextResponse.json(
        { success: false, error: "Cannot modify Admin role permissions" },
        { status: 403 }
      );
    }

    // ✅ Убедимся, что SystemPermission существует
    const systemPerm = await prisma.systemPermission.findUnique({
      where: { key: permissionKey },
    });

    if (!systemPerm) {
      console.warn(`⚠️ SystemPermission not found: ${permissionKey}`);
      return NextResponse.json(
        {
          success: false,
          error: `Permission "${permissionKey}" not found in system`,
        },
        { status: 404 }
      );
    }

    if (enabled) {
      // Включаем permission
      console.log(`✅ Enabling permission: ${permissionKey}`);

      try {
        await prisma.rolePermission.upsert({
          where: {
            roleId_permissionKey: { roleId, permissionKey },
          },
          update: {},
          create: { roleId, permissionKey },
        });
        console.log(`✅ Permission enabled successfully`);
      } catch (e: any) {
        // На случай если upsert не работает - fallback к create
        console.warn("⚠️ Upsert failed, trying create:", e.message);
        try {
          await prisma.rolePermission.create({
            data: { roleId, permissionKey },
          });
          console.log(`✅ Permission created successfully`);
        } catch (createError: any) {
          // Игнорируем ошибку уникальности - значит запись уже есть
          if (createError.code === "P2002") {
            console.log(`ℹ️ Permission already exists`);
          } else {
            throw createError;
          }
        }
      }
    } else {
      // Отключаем permission
      console.log(`❌ Disabling permission: ${permissionKey}`);

      const result = await prisma.rolePermission.deleteMany({
        where: { roleId, permissionKey },
      });

      console.log(`✅ Deleted ${result.count} permission(s)`);
    }

    return NextResponse.json({
      success: true,
      message: `Permission ${enabled ? "enabled" : "disabled"} successfully`,
    });
  } catch (error: any) {
    console.error("❌ Failed to toggle permission:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/roles/:id
 * Удаляет роль (и связанные role_permissions / user_roles должны удалиться по каскаду).
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: roleId } = await params;

  console.log("🗑️ DELETE /api/roles/[id]:", roleId);

  try {
    const role = await prisma.role.findUnique({ where: { id: roleId } });
    if (!role) {
      return NextResponse.json(
        { success: false, error: "Role not found" },
        { status: 404 }
      );
    }

    // Защита: не даём удалить роль Admin
    if (role.name === "Admin" || role.name.toLowerCase() === "admin") {
      return NextResponse.json(
        { success: false, error: "Cannot delete Admin role" },
        { status: 400 }
      );
    }

    console.log(`🗑️ Deleting role: ${role.name}`);

    await prisma.role.delete({ where: { id: roleId } });

    console.log("✅ Role deleted successfully");

    return NextResponse.json({
      success: true,
      message: "Role deleted successfully",
    });
  } catch (error: any) {
    console.error("❌ Failed to delete role:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
