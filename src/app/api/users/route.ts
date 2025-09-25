// src/app/api/users/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/users  - вернуть список пользователей с их назначенными ролями
 * POST /api/users - создать пользователя { email, name, initialRoleId? }
 */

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
    const { email, name, initialRoleId } = body ?? {};

    if (!email) {
      return NextResponse.json(
        { success: false, error: "Email is required" },
        { status: 400 }
      );
    }

    const newUser = await prisma.user.create({
      data: {
        email,
        name: name ?? "",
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

    return NextResponse.json({ success: true, data: newUser }, { status: 201 });
  } catch (error) {
    console.error("POST /api/users error:", error);
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
