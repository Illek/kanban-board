// src\app\api\users\route.ts

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissionController";
import bcrypt from "bcryptjs";
import { extractUserIdFromReq } from "@/lib/auth";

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

    const actorId = extractUserIdFromReq(req, body);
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
      await prisma.userRoleAssignment.createMany({
        data: [{ userId: newUser.id, roleId: initialRoleId }],
        skipDuplicates: true,
      });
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
