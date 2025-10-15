//src/app/api/columns/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiResponse } from "@/types";
import { Column as PrismaColumn, TaskStatus } from "@prisma/client";
import { hasPermission } from "@/lib/permissionController";

type Column = PrismaColumn;

// GET /api/columns - получить колонки
export async function GET(
  request: NextRequest
): Promise<NextResponse<ApiResponse<Column[]>>> {
  try {
    const { searchParams } = new URL(request.url);
    const boardId = searchParams.get("boardId");

    let columns;

    if (boardId) {
      columns = await prisma.column.findMany({
        where: { boardId },
        orderBy: { position: "asc" },
      });
    } else {
      columns = await prisma.column.findMany({
        orderBy: [{ boardId: "asc" }, { position: "asc" }],
      });
    }

    return NextResponse.json({
      success: true,
      data: columns,
      message: "Колонки получены успешно",
    });
  } catch (error) {
    console.error("Ошибка при получении колонок:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Ошибка при получении колонок",
      },
      { status: 500 }
    );
  }
}

// POST /api/columns - создать новую колонку
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, boardId, status, color } = body;

    // Используем единый способ извлечения userId для проверки прав
    const userId = req.headers.get("x-user-id") || body.userId || undefined;

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Authorization required (userId missing)" },
        { status: 401 }
      );
    }

    if (!name || !boardId) {
      return NextResponse.json(
        { success: false, error: "Название и ID доски обязательны" },
        { status: 400 }
      );
    }

    // Проверяем права на создание колонки ОДИН раз
    const canCreateColumn = await hasPermission(
      userId,
      boardId,
      "column.create"
    );

    if (!canCreateColumn) {
      return NextResponse.json(
        { success: false, error: "Недостаточно прав для создания колонки" },
        { status: 403 }
      );
    }

    // Рассчитываем позицию
    const maxPos = await prisma.column.aggregate({
      where: { boardId },
      _max: { position: true },
    });

    const position = (maxPos._max.position ?? -1) + 1; // Лучше начинать с 0, поэтому (?? -1) + 1 = 0

    // Создаем колонку
    const newColumn = await prisma.column.create({
      data: {
        name: name.trim(),
        boardId,
        // Используем статус или дефолтный "TODO"
        status: status && status in TaskStatus ? status : TaskStatus.TODO,
        color: color || "#f3f4f6",
        position,
      },
    });

    return NextResponse.json(
      {
        success: true,
        data: newColumn,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Ошибка при создании колонки:", error);
    return NextResponse.json(
      { success: false, error: "Ошибка сервера" },
      { status: 500 }
    );
  }
}

// PUT /api/columns - обновить позиции колонок
export async function PUT(
  request: NextRequest
): Promise<NextResponse<ApiResponse<Column[]>>> {
  try {
    const body = await request.json();
    const { updates, boardId, userId } = body; // теперь ждём userId и boardId

    if (!Array.isArray(updates)) {
      return NextResponse.json(
        {
          success: false,
          error: "Ожидается массив обновлений",
        },
        { status: 400 }
      );
    }

    // --- Проверка прав доступа ---
    if (!userId || !boardId) {
      return NextResponse.json(
        {
          success: false,
          error: "Не указан пользователь или доска",
        },
        { status: 400 }
      );
    }

    const canManageColumns = await hasPermission(
      userId,
      boardId,
      "column.manage"
    );

    if (!canManageColumns) {
      return NextResponse.json(
        {
          success: false,
          error: "Недостаточно прав для изменения порядка колонок",
        },
        { status: 403 }
      );
    }

    // --- Обновляем позиции ---
    const updatedColumns: Column[] = [];

    // Используйте транзакции, чтобы убедиться, что все обновления прошли успешно.
    // Если нужно массовое обновление, используйте prisma.$transaction.
    const transaction = updates.map(
      (update: { id: string; position: number }) =>
        prisma.column.update({
          where: { id: update.id },
          data: { position: update.position },
        })
    );
    const result = await prisma.$transaction(transaction);
    updatedColumns.push(...result);

    // В оригинальном коде был цикл, который не использовал транзакции:
    /*
    for (const update of updates) {
      try {
        const updatedColumn = await prisma.column.update({
          where: { id: update.id },
          data: { position: update.position },
        });
        updatedColumns.push(updatedColumn);
      } catch (error) {
        console.error(`Ошибка при обновлении колонки ${update.id}:`, error);
      }
    }
    */

    return NextResponse.json({
      success: true,
      data: updatedColumns,
      message: "Позиции колонок обновлены успешно",
    });
  } catch (error) {
    console.error("Ошибка при обновлении позиций колонок:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Ошибка при обновлении позиций колонок",
      },
      { status: 500 }
    );
  }
}
