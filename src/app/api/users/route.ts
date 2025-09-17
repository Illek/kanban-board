import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ApiResponse } from '@/types';
import { User as PrismaUser, UserRole } from '@prisma/client';

type User = PrismaUser;

// GET /api/users - получить всех пользователей
export async function GET(request: NextRequest): Promise<NextResponse<ApiResponse<User[]>>> {
  try {
    const users = await prisma.user.findMany({
      orderBy: {
        createdAt: 'desc'
      }
    });

    return NextResponse.json({
      success: true,
      data: users,
      message: 'Пользователи получены успешно'
    });
  } catch (error) {
    console.error('Ошибка при получении пользователей:', error);
    return NextResponse.json({
      success: false,
      error: 'Ошибка при получении пользователей'
    }, { status: 500 });
  }
}

// POST /api/users - создать нового пользователя
export async function POST(request: NextRequest): Promise<NextResponse<ApiResponse<User>>> {
  try {
    const body = await request.json();
    const { email, name, role } = body;

    if (!email || !name || !role) {
      return NextResponse.json({
        success: false,
        error: 'Обязательные поля: email, name, role'
      }, { status: 400 });
    }

    // Проверка валидности роли
    if (!Object.values(UserRole).includes(role)) {
      return NextResponse.json({
        success: false,
        error: 'Недопустимая роль пользователя'
      }, { status: 400 });
    }

    // Проверка на существующий email
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      return NextResponse.json({
        success: false,
        error: 'Пользователь с таким email уже существует'
      }, { status: 409 });
    }

    const newUser = await prisma.user.create({
      data: {
        email,
        name,
        role,
      }
    });

    return NextResponse.json({
      success: true,
      data: newUser,
      message: 'Пользователь создан успешно'
    }, { status: 201 });
  } catch (error) {
    console.error('Ошибка при создании пользователя:', error);
    return NextResponse.json({
      success: false,
      error: 'Ошибка при создании пользователя'
    }, { status: 500 });
  }
}