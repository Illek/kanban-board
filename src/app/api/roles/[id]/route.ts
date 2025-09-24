// src/app/api/roles/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * PATCH /api/roles/:id
 * Тело: { permissionKey: string, enabled: boolean }
 * Включает/отключает разрешение для роли (создаёт/удаляет запись RolePermission).
 *
 * DELETE /api/roles/:id
 * Удаляет роль (и связанные role_permissions / user_roles должны удалиться по каскаду).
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

  if (!permissionKey || typeof enabled !== "boolean") {
    return NextResponse.json(
      { success: false, error: "Invalid request body" },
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

    if (enabled) {
      // create if not exists
      // У нас в схеме @@unique([roleId, permissionKey]) — используем upsert
      try {
        await prisma.rolePermission.upsert({
          where: {
            // prisma автоматически генерирует name вида roleId_permissionKey для compound unique
            roleId_permissionKey: { roleId, permissionKey },
          } as any,
          update: {},
          create: { roleId, permissionKey },
        });
      } catch (e) {
        // на всякий случай, если upsert не поддерживается по каким-то причинам, fallback в create/ignore
        try {
          await prisma.rolePermission.create({
            data: { roleId, permissionKey },
          });
        } catch (_) {
          // скорее всего запись уже была — игнорируем
        }
      }
    } else {
      // удаляем разрешение
      await prisma.rolePermission.deleteMany({
        where: { roleId, permissionKey },
      });
    }

    return NextResponse.json({
      success: true,
      message: "Permission toggled successfully",
    });
  } catch (error) {
    console.error("Failed to toggle permission:", error);
    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: roleId } = await params;
  try {
    const role = await prisma.role.findUnique({ where: { id: roleId } });
    if (!role) {
      return NextResponse.json(
        { success: false, error: "Role not found" },
        { status: 404 }
      );
    }

    // Защита: не даём удалить роль с системным именем Admin
    if (role.name === "Admin" || role.name.toLowerCase() === "admin") {
      return NextResponse.json(
        { success: false, error: "Cannot delete Admin role" },
        { status: 400 }
      );
    }

    await prisma.role.delete({ where: { id: roleId } });

    return NextResponse.json({ success: true, message: "Role deleted" });
  } catch (error) {
    console.error("Failed to delete role:", error);
    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
