// src/app/api/users/route.ts

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissionController";
import bcrypt from "bcryptjs";
import { extractUserIdFromReq } from "@/lib/auth";

export async function GET() {
  try {
    const users = await prisma.user.findMany({
      include: {
        // возвращаем связки ролей (динамические роли)
        roles: {
          include: { role: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // можно удалить password если он вдруг приходит (в текущей схеме он не выбирается)
    const usersSafe = users.map(u => {
      const { password, ...rest } = u as any;
      return rest;
    });

    return NextResponse.json({ success: true, data: usersSafe });
  } catch (error) {
    console.error("GET /api/users error:", error);
    return NextResponse.json(
      { success: false, error: "Ошибка при загрузке пользователей" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, name, initialRoleId, password } = body ?? {};

    // ✅ ИСПРАВЛЕНО: await для асинхронной функции
    const actorId = await extractUserIdFromReq(req, body);

    console.log("🔍 POST /api/users - actorId:", actorId);
    console.log("📦 Body:", {
      email,
      name,
      initialRoleId,
      hasPassword: !!password,
    });

    if (!actorId) {
      return NextResponse.json(
        { success: false, error: "actorId required" },
        { status: 400 }
      );
    }

    // ✅ Проверка прав - null для boardId при глобальных операциях
    const canCreate = await hasPermission(actorId, null, "user.manage");
    if (!canCreate) {
      return NextResponse.json(
        { success: false, error: "Нет прав на создание пользователей" },
        { status: 403 }
      );
    }

    if (!email) {
      return NextResponse.json(
        { success: false, error: "Email is required" },
        { status: 400 }
      );
    }

    // Проверяем, не существует ли уже пользователь с таким email
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json(
        { success: false, error: "Пользователь с таким email уже существует" },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password || "123456", 12);

    const newUser = await prisma.user.create({
      data: {
        email,
        name: name ?? "",
        password: hashedPassword,
        role: "GUEST", // базовая роль при создании
      },
    });

    console.log("✅ User created:", newUser.id);

    // Назначаем начальную роль, если указана
    if (initialRoleId) {
      try {
        await prisma.userRoleAssignment.create({
          data: { userId: newUser.id, roleId: initialRoleId },
        });
        console.log("✅ Initial role assigned:", initialRoleId);
      } catch (e: any) {
        console.warn("⚠️ Не удалось назначить начальную роль:", e.message);
      }
    }

    const { password: _, ...userWithoutPassword } = newUser;
    return NextResponse.json({
      success: true,
      data: userWithoutPassword,
      message: password
        ? "Пользователь создан с заданным паролем"
        : "Пользователь создан с временным паролем '123456'",
    });
  } catch (error: any) {
    console.error("❌ POST /api/users error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Server error" },
      { status: 500 }
    );
  }
}
