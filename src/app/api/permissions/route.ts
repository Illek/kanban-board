// src/app/api/permissions/route.ts
import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// GET /api/permissions - получить все доступные разрешения
export async function GET() {
  try {
    // Если у вас есть таблица SystemPermission
    const systemPermissions = await prisma.systemPermission.findMany({
      select: {
        key: true,
        description: true,
      },
    });

    const permissionKeys = systemPermissions.map(p => p.key);

    return NextResponse.json({
      success: true,
      data: permissionKeys,
    });
  } catch (error) {
    console.error("Error fetching permissions:", error);

    // Если таблица не существует, возвращаем стандартные разрешения
    const defaultPermissions = [
      "user.manage",
      "role.manage",
      "task.full",
      "gallery.full",
      "settings.manage",
      "task.create",
      "task.view.own",
      "task.chat",
      "task.download.result",
      "task.view.team",
      "task.assign.designer",
      "user.add.designer",
      "task.reassign",
      "gallery.view.team",
      "task.take",
      "task.view.assigned",
      "task.edit.progress",
      "task.set.deadline",
      "task.upload.result",
      "gallery.view.own",
      "task.edit.own",
      "gallery.view.shared",
    ];

    return NextResponse.json({
      success: true,
      data: defaultPermissions,
    });
  } finally {
    await prisma.$disconnect();
  }
}
