import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ApiResponse } from '@/types';
import { User as PrismaUser, UserRole } from '@prisma/client';

type User = PrismaUser;

interface RouteParams {
  params: Promise<{
    id: string;
  }>;
}

// GET /api/users/[id] - получить пользователя по ID
export async function GET(request: NextRequest, { params }: RouteParams): Promise<NextResponse<ApiResponse<User>>> {
  const { id } = await params;
  
  try {
    const user = await prisma.user.findUnique({
      where: { id }
    });

    if (!user) {
      return NextResponse.json({
        success: false,
        error: 'Пользователь не найден'
      }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: user,
      message: 'Пользователь получен успешно'
    });
  } catch (error) {
    console.error('Ошибка при получении пользователя:', error);
    return NextResponse.json({
      success: false,
      error: 'Ошибка при получении пользователя'
    }, { status: 500 });
  }
}

// PUT /api/users/[id] - обновить пользователя
export async function PUT(request: NextRequest, { params }: RouteParams): Promise<NextResponse<ApiResponse<User>>> {
  const { id } = await params;
  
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

    // Проверка на существующий email (кроме текущего пользователя)
    const existingUser = await prisma.user.findFirst({
      where: {
        email,
        NOT: { id }
      }
    });

    if (existingUser) {
      return NextResponse.json({
        success: false,
        error: 'Пользователь с таким email уже существует'
      }, { status: 409 });
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        email,
        name,
        role,
      }
    });

    return NextResponse.json({
      success: true,
      data: updatedUser,
      message: 'Пользователь обновлён успешно'
    });
  } catch (error) {
    console.error('Ошибка при обновлении пользователя:', error);
    
    // Проверяем, существует ли пользователь
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2025') {
      return NextResponse.json({
        success: false,
        error: 'Пользователь не найден'
      }, { status: 404 });
    }

    return NextResponse.json({
      success: false,
      error: 'Ошибка при обновлении пользователя'
    }, { status: 500 });
  }
}

// DELETE /api/users/[id] - удалить пользователя
export async function DELETE(request: NextRequest, { params }: RouteParams): Promise<NextResponse<ApiResponse<null>>> {
  const { id } = await params;
  
  try {
    await prisma.user.delete({
      where: { id }
    });

    return NextResponse.json({
      success: true,
      data: null,
      message: 'Пользователь удалён успешно'
    });
  } catch (error) {
    console.error('Ошибка при удалении пользователя:', error);

    // Проверяем, существует ли пользователь
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2025') {
      return NextResponse.json({
        success: false,
        error: 'Пользователь не найден'
      }, { status: 404 });
    }

    return NextResponse.json({
      success: false,
      error: 'Ошибка при удалении пользователя'
    }, { status: 500 });
  }
}