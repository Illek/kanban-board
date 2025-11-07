// src/app/api/auth/login/route.ts
import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: "Email и пароль обязательны" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Пользователь не найден" },
        { status: 401 }
      );
    }

    // Попытка сравнить как bcrypt-хеш
    let isPasswordValid = false;
    try {
      isPasswordValid = await bcrypt.compare(password, user.password);
    } catch (err) {
      isPasswordValid = false;
    }

    // Если сравнение как bcrypt не прошло, но в БД сидит plain-text (legacy),
    // — сравним напрямую и в случае совпадения сразу захешируем пароль и обновим запись.
    if (!isPasswordValid) {
      if (user.password === password) {
        // legacy plain-text match -> ре-хешируем и сохраняем
        const newHash = await bcrypt.hash(password, 12);
        await prisma.user.update({
          where: { id: user.id },
          data: { password: newHash },
        });
        isPasswordValid = true;
      }
    }

    if (!isPasswordValid) {
      return NextResponse.json(
        { success: false, error: "Неверный логин/пароль" },
        { status: 401 }
      );
    }

    const { password: _pw, ...userWithoutPassword } = user;
    return NextResponse.json({
      success: true,
      user: userWithoutPassword,
      message: "Вход выполнен успешно",
    });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { success: false, error: "Ошибка при входе" },
      { status: 500 }
    );
  }
}
