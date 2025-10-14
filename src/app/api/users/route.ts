// src\app\api\users\route.ts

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

    const actorId = await extractUserIdFromReq(req, body);
    if (!actorId) {
      return NextResponse.json(
        { success: false, error: "actorId required" },
        { status: 400 }
      );
    }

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

    const hashedPassword = await bcrypt.hash(password || "123456", 12);

    const newUser = await prisma.user.create({
      data: {
        email,
        name: name ?? "",
        password: hashedPassword,
        role: "EXECUTOR",
      },
    });

    if (initialRoleId) {
      try {
        await prisma.userRoleAssignment.create({
          data: { userId: newUser.id, roleId: initialRoleId },
        });
      } catch (e) {
        // Игнорируем ошибки уникальности, если она есть (на всякий случай)
        console.warn(
          "Не удалось создать начальную роль для нового пользователя:",
          e
        );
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
  } catch (error) {
    console.error("POST /api/users error:", error);
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
