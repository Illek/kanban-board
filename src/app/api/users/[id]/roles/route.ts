// src/app/api/users/[id]/roles/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { extractUserIdFromReq } from "@/lib/auth";
import { hasPermission } from "@/lib/permissionController";

// Импортируем типы ошибок Prisma для более точной обработки
import { Prisma } from "@prisma/client";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const userId = params.id;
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

  try {
    // 1️⃣ Проверки (права, данные, пользователь)
    const actorId = await extractUserIdFromReq(req, body);
    if (!actorId) {
      return NextResponse.json(
        { success: false, error: "actorId required" },
        { status: 400 }
      );
    }
    const canManage = await hasPermission(actorId, null, "user.manage");
    if (!canManage) {
      return NextResponse.json(
        { success: false, error: "Нет прав для изменения ролей" },
        { status: 403 }
      );
    }

    if (!userId || !Array.isArray(roleIds)) {
      return NextResponse.json(
        { success: false, error: "Некорректные данные запроса" },
        { status: 400 }
      );
    }
    const userExists = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!userExists) {
      return NextResponse.json(
        { success: false, error: "Пользователь не найден" },
        { status: 404 }
      );
    }

    // Проверка существования ролей (это должно было решить проблему 500 с FK)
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

    // 2️⃣ ИСПОЛЬЗУЕМ ТРАНЗАКЦИЮ: удаление старых и создание новых ролей
    const assignmentsToCreate = roleIds.map((roleId: string) => ({
      userId,
      roleId,
    }));

    await prisma.$transaction([
      // Удаляем старые назначения
      prisma.userRoleAssignment.deleteMany({
        where: { userId },
      }),
      // Создаем новые назначения (только если список не пуст, иначе createMany не нужен)
      ...(assignmentsToCreate.length > 0
        ? [
            prisma.userRoleAssignment.createMany({
              data: assignmentsToCreate,
              skipDuplicates: true,
            }),
          ]
        : []),
    ]);

    // 3️⃣ Возвращаем обновленный объект пользователя
    const updatedUser = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        roles: { include: { role: true } },
      },
    });

    if (!updatedUser) {
      return NextResponse.json(
        {
          success: false,
          error: "Не удалось получить обновленного пользователя",
        },
        { status: 500 }
      );
    }

    const { password: _, ...userWithoutPassword } = updatedUser;

    return NextResponse.json({
      success: true,
      data: userWithoutPassword,
      message: "Роли успешно обновлены",
    });
  } catch (error: any) {
    console.error("🔥 POST /api/users/[id]/roles error:", error);

    // Обработка ошибок Prisma
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      // P2025: Not found, хотя мы это уже проверили, но на всякий случай
      if (error.code === "P2025") {
        return NextResponse.json(
          {
            success: false,
            error: "Не удалось обновить роли (Пользователь не найден)",
          },
          { status: 404 }
        );
      }
    }

    // Если ошибка не отловом нашим кодом или не FK/Not Found (который должен был быть предотвращен)
    // это, скорее всего, проблема с DB/Prisma.
    return NextResponse.json(
      { success: false, error: "Ошибка при обновлении ролей (Server Error)" },
      { status: 500 }
    );
  }
}
