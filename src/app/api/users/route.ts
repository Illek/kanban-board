import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissionController";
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
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, data: users });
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

    const actorId =
      req.headers.get("x-user-id") ||
      body.actorId ||
      new URL(req.url).searchParams.get("actorId") ||
      null;

    if (!actorId) {
      return NextResponse.json(
        { success: false, error: "actorId required" },
        { status: 400 }
      );
    }

    const canCreate = await hasPermission(actorId, null, "user.create");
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

    const defaultPassword = password || "123456";
    const hashedPassword = await bcrypt.hash(defaultPassword, 12);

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
        // ignore duplicate role
      }
    }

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
