// src/app/api/users/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcryptjs from "bcryptjs";
// ------------------------------------------------------------------
// Добавляем импорт функций для проверки прав
import { hasPermission, isAdmin } from "@/lib/permissionController";
// ------------------------------------------------------------------

/**
 * GET /api/users/:id
 * PATCH /api/users/:id  (body: { name?, email?, password? })
 * DELETE /api/users/:id
 */

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        roles: { include: { role: true } },
      },
    });
    if (!user)
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404 }
      );
    return NextResponse.json({ success: true, data: user });
  } catch (error) {
    console.error("GET /api/users/:id error:", error);
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    // Защита: только админ или user.manage
    const body = await req.json().catch(() => ({}));
    const actor = body.actorId || req.headers.get("x-user-id") || null; // тот, кто делает операцию

    if (!actor) {
      return NextResponse.json(
        { success: false, error: "actorId required" },
        { status: 400 }
      );
    }

    // Проверка, является ли пользователь админом ИЛИ имеет глобальное право user.manage
    const allowed =
      (await isAdmin(actor)) ||
      (await hasPermission(actor, null, "user.manage"));

    if (!allowed) {
      return NextResponse.json(
        { success: false, error: "Нет прав на изменение пользователя" },
        { status: 403 }
      );
    }

    const { name, email, password } = body ?? {};

    const updateData: Record<string, any> = {};

    if (typeof name === "string") updateData.name = name;
    if (typeof email === "string") updateData.email = email; // Обработка пароля

    if (typeof password === "string") {
      if (password.length < 6) {
        return NextResponse.json(
          { success: false, error: "Пароль должен быть не менее 6 символов" },
          { status: 400 }
        );
      } // Хешируем пароль
      updateData.password = await bcryptjs.hash(password, 12);
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { success: false, error: "No fields to update" },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
    }); // Не возвращаем пароль в ответе

    const { password: _, ...userWithoutPassword } = updated;

    return NextResponse.json({
      success: true,
      data: userWithoutPassword,
      message: password
        ? "Пользователь и пароль успешно обновлены"
        : "Пользователь успешно обновлен",
    });
  } catch (error) {
    console.error("PATCH /api/users/:id error:", error); // Unique constraint handling // @ts-ignore
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      (error as any).code === "P2002"
    ) {
      return NextResponse.json(
        { success: false, error: "Email already used" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    // ------------------------------------------------------------------
    // Защита: только админ или user.manage
    // Для DELETE тела запроса может не быть, поэтому используем catch
    const body = await req.json().catch(() => ({}));
    const actor = body.actorId || req.headers.get("x-user-id") || null; // тот, кто делает операцию

    if (!actor) {
      return NextResponse.json(
        { success: false, error: "actorId required" },
        { status: 400 }
      );
    }

    // Проверка, является ли пользователь админом ИЛИ имеет глобальное право user.manage
    const allowed =
      (await isAdmin(actor)) ||
      (await hasPermission(actor, null, "user.manage"));

    if (!allowed) {
      return NextResponse.json(
        { success: false, error: "Нет прав на изменение пользователя" },
        { status: 403 }
      );
    }

    await prisma.user.delete({ where: { id } });
    return NextResponse.json({ success: true, message: "User deleted" });
  } catch (error) {
    console.error("DELETE /api/users/:id error:", error); // @ts-ignore
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      (error as any).code === "P2025"
    ) {
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
