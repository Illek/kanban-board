// src/app/api/users/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function GET() {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        avatar: true,
        createdAt: true,
        updatedAt: true,
        // Не включаем password в ответ
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({
      success: true,
      data: users,
    });
  } catch (error) {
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

    if (!email) {
      return NextResponse.json(
        { success: false, error: "Email is required" },
        { status: 400 }
      );
    }

    // ВАЖНО: Создаем временный пароль если не передан
    const defaultPassword = password || "123456"; // Временный пароль
    const hashedPassword = await bcrypt.hash(defaultPassword, 12);

    const newUser = await prisma.user.create({
      data: {
        email,
        name: name ?? "",
        password: hashedPassword, // ДОБАВЛЯЕМ ПАРОЛЬ!
        role: "EXECUTOR", // По умолчанию исполнитель
      },
    });

    // При необходимости добавить начальную роль в таблицу user_roles
    if (initialRoleId) {
      try {
        await prisma.userRoleAssignment.create({
          data: { userId: newUser.id, roleId: initialRoleId },
        });
      } catch (e) {
        // ignore unique constraint if already exists
      }
    }

    // Не возвращаем пароль в ответе
    const { password: _, ...userWithoutPassword } = newUser;

    return NextResponse.json(
      {
        success: true,
        data: userWithoutPassword,
        message: password
          ? "Пользователь создан с заданным паролем"
          : "Пользователь создан с временным паролем '123456'",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/users error:", error);
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
