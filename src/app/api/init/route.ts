// src/app/api/init/route.ts
// Вызовите один раз: GET /api/init

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AVAILABLE_PERMISSIONS, PERMISSION_LABELS } from "@/lib/permissions";

export async function GET() {
  try {
    console.log("🚀 Initializing system permissions...");

    let created = 0;
    let updated = 0;

    // Создаем или обновляем каждый permission
    for (const permKey of AVAILABLE_PERMISSIONS) {
      const existing = await prisma.systemPermission.findUnique({
        where: { key: permKey },
      });

      if (existing) {
        // Обновляем название если нужно
        await prisma.systemPermission.update({
          where: { key: permKey },
          data: {
            name: PERMISSION_LABELS[permKey] || permKey,
            description: PERMISSION_LABELS[permKey] || null,
          },
        });
        updated++;
      } else {
        // Создаем новый
        await prisma.systemPermission.create({
          data: {
            key: permKey,
            name: PERMISSION_LABELS[permKey] || permKey,
            description: PERMISSION_LABELS[permKey] || null,
          },
        });
        created++;
      }
    }

    console.log(
      `✅ SystemPermissions initialized: ${created} created, ${updated} updated`
    );

    // Инициализация роли Admin
    let adminRole = await prisma.role.findFirst({
      where: { name: "Admin" },
    });

    if (!adminRole) {
      adminRole = await prisma.role.create({
        data: {
          name: "Admin",
          description: "Полный доступ ко всем функциям системы",
        },
      });
      console.log("✅ Admin role created");
    }

    // Назначаем все permissions роли Admin
    let adminPermsCreated = 0;
    for (const permKey of AVAILABLE_PERMISSIONS) {
      try {
        await prisma.rolePermission.upsert({
          where: {
            roleId_permissionKey: {
              roleId: adminRole.id,
              permissionKey: permKey,
            },
          },
          update: {},
          create: {
            roleId: adminRole.id,
            permissionKey: permKey,
          },
        });
        adminPermsCreated++;
      } catch (e) {
        // Игнорируем ошибки дублирования
      }
    }

    console.log(`✅ Admin role permissions: ${adminPermsCreated} assigned`);

    return NextResponse.json({
      success: true,
      message: "System initialized successfully",
      data: {
        permissionsCreated: created,
        permissionsUpdated: updated,
        adminPermissions: adminPermsCreated,
      },
    });
  } catch (error: any) {
    console.error("❌ Initialization error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Initialization failed",
      },
      { status: 500 }
    );
  }
}
