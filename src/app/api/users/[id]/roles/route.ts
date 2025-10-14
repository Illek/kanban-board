// src/app/api/users/[id]/roles/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { extractUserIdFromReq } from "@/lib/auth";
import { hasPermission } from "@/lib/permissionController";
import { Prisma } from "@prisma/client";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: userId } = await params;
  let body: any;

  try {
    body = await req.json();
  } catch (e) {
    return NextResponse.json(
      { success: false, error: "Некорректный JSON в теле запроса" },
      { status: 400 }
    );
  }

  const { roleIds } = body ?? {};

  console.log("📝 POST /api/users/[id]/roles called:", { userId, roleIds });

  try {
    const actorId = await extractUserIdFromReq(req, body);
    console.log("👤 Actor ID:", actorId);

    if (!actorId)
      return NextResponse.json(
        { success: false, error: "actorId required" },
        { status: 400 }
      );

    const canManage = await hasPermission(actorId, null, "user.manage");
    if (!canManage)
      return NextResponse.json(
        { success: false, error: "Нет прав для изменения ролей" },
        { status: 403 }
      );

    if (!userId || !Array.isArray(roleIds))
      return NextResponse.json(
        { success: false, error: "Некорректные данные запроса" },
        { status: 400 }
      );

    // Проверка существования ролей (опционально, но полезно)
    if (roleIds.length > 0) {
      const existingRoles = await prisma.role.findMany({
        where: { id: { in: roleIds } },
        select: { id: true },
      });
      if (existingRoles.length !== roleIds.length) {
        const existingIds = new Set(existingRoles.map(r => r.id));
        const invalidIds = roleIds.filter((id: string) => !existingIds.has(id));
        return NextResponse.json(
          {
            success: false,
            error: `Одна или несколько ролей не найдены: ${invalidIds.join(
              ", "
            )}`,
          },
          { status: 404 }
        );
      }
    }

    // Удаляем старые назначения
    await prisma.userRoleAssignment.deleteMany({ where: { userId } });

    // Создаём новые - в цикле, чтобы не использовать skipDuplicates
    for (const roleId of roleIds) {
      await prisma.userRoleAssignment.create({ data: { userId, roleId } });
    }

    // Возвращаем обновлённого пользователя с roles
    const updatedUser = await prisma.user.findUnique({
      where: { id: userId },
      include: { roles: { include: { role: true } } },
    });

    if (!updatedUser)
      return NextResponse.json(
        {
          success: false,
          error: "Не удалось получить обновленного пользователя",
        },
        { status: 500 }
      );

    const { password: _, ...userWithoutPassword } = updatedUser as any;
    return NextResponse.json({
      success: true,
      data: userWithoutPassword,
      message: "Роли успешно обновлены",
    });
  } catch (error: any) {
    console.error("🔥 POST /api/users/[id]/roles error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Ошибка при обновлении ролей (Server Error)",
        details: error?.message,
      },
      { status: 500 }
    );
  }
}
