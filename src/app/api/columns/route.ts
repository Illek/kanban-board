import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ApiResponse } from '@/types';
import { Column as PrismaColumn, TaskStatus } from '@prisma/client';

type Column = PrismaColumn;

// GET /api/columns - получить колонки
export async function GET(request: NextRequest): Promise<NextResponse<ApiResponse<Column[]>>> {
  try {
    const { searchParams } = new URL(request.url);
    const boardId = searchParams.get('boardId');

    let columns;

    if (boardId) {
      columns = await prisma.column.findMany({
        where: { boardId },
        orderBy: { position: 'asc' }
      });
    } else {
      columns = await prisma.column.findMany({
        orderBy: [
          { boardId: 'asc' },
          { position: 'asc' }
        ]
      });
    }

    return NextResponse.json({
      success: true,
      data: columns,
      message: 'Колонки получены успешно'
    });
  } catch (error) {
    console.error('Ошибка при получении колонок:', error);
    return NextResponse.json({
      success: false,
      error: 'Ошибка при получении колонок'
    }, { status: 500 });
  }
}

// POST /api/columns - создать новую колонку
export async function POST(request: NextRequest): Promise<NextResponse<ApiResponse<Column>>> {
  try {
    const body = await request.json();
    const { name, boardId, status, color } = body;

    if (!name || !boardId || !status) {
      return NextResponse.json({
        success: false,
        error: 'Обязательные поля: name, boardId, status'
      }, { status: 400 });
    }

    // Проверяем, что доска существует
    const board = await prisma.board.findUnique({
      where: { id: boardId }
    });

    if (!board) {
      return NextResponse.json({
        success: false,
        error: 'Доска не найдена'
      }, { status: 404 });
    }

    // Проверяем валидность статуса
    if (!Object.values(TaskStatus).includes(status)) {
      return NextResponse.json({
        success: false,
        error: 'Недопустимый статус колонки'
      }, { status: 400 });
    }

    // Получаем следующую позицию для новой колонки
    const lastColumn = await prisma.column.findFirst({
      where: { boardId },
      orderBy: { position: 'desc' }
    });

    const position = lastColumn ? lastColumn.position + 1 : 0;

    const newColumn = await prisma.column.create({
      data: {
        name,
        boardId,
        status,
        color: color || null,
        position
      }
    });

    return NextResponse.json({
      success: true,
      data: newColumn,
      message: 'Колонка создана успешно'
    }, { status: 201 });
  } catch (error) {
    console.error('Ошибка при создании колонки:', error);
    return NextResponse.json({
      success: false,
      error: 'Ошибка при создании колонки'
    }, { status: 500 });
  }
}

// PUT /api/columns - обновить позиции колонок
export async function PUT(request: NextRequest): Promise<NextResponse<ApiResponse<Column[]>>> {
  try {
    const body = await request.json();
    const { updates } = body; // массив { id, position }

    if (!Array.isArray(updates)) {
      return NextResponse.json({
        success: false,
        error: 'Ожидается массив обновлений'
      }, { status: 400 });
    }

    const updatedColumns: Column[] = [];

    for (const update of updates) {
      try {
        const updatedColumn = await prisma.column.update({
          where: { id: update.id },
          data: { position: update.position }
        });
        updatedColumns.push(updatedColumn);
      } catch (error) {
        console.error(`Ошибка при обновлении колонки ${update.id}:`, error);
      }
    }

    return NextResponse.json({
      success: true,
      data: updatedColumns,
      message: 'Позиции колонок обновлены успешно'
    });
  } catch (error) {
    console.error('Ошибка при обновлении позиций колонок:', error);
    return NextResponse.json({
      success: false,
      error: 'Ошибка при обновлении позиций колонок'
    }, { status: 500 });
  }
}