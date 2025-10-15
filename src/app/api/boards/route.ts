// src/app/api/boards/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiResponse } from "@/types";
import { Board as PrismaBoard, Column as PrismaColumn } from "@prisma/client";
import { hasPermission } from "@/lib/permissionController";

type BoardWithColumns = PrismaBoard & {
  columns: PrismaColumn[];
};

// GET /api/boards - получить все доски
export async function GET(
  request: NextRequest
): Promise<NextResponse<ApiResponse<BoardWithColumns[]>>> {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    let boards;

    if (userId) {
      // Фильтр по пользователю (доски, где пользователь является участником или владельцем)
      boards = await prisma.board.findMany({
        where: {
          OR: [
            { ownerId: userId },
            {
              members: {
                some: { userId: userId },
              },
            },
          ],
        },
        include: {
          columns: {
            orderBy: {
              position: "asc",
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      });
    } else {
      boards = await prisma.board.findMany({
        include: {
          columns: {
            orderBy: {
              position: "asc",
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      });
    }

    return NextResponse.json({
      success: true,
      data: boards,
      message: "Доски получены успешно",
    });
  } catch (error) {
    console.error("Ошибка при получении досок:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Ошибка при получении досок",
      },
      { status: 500 }
    );
  }
}

// POST /api/boards - создать новую доску
export async function POST(
  request: NextRequest
): Promise<NextResponse<ApiResponse<BoardWithColumns>>> {
  try {
    // Пользователь, который делает запрос (caller)
    const callerId = request.headers.get("x-user-id") || undefined;

    // Проверяем, есть ли у *вызывающего* пользователя право на создание доски
    if (!callerId || !(await hasPermission(callerId, null, "board.create"))) {
      return NextResponse.json(
        { success: false, error: "Недостаточно прав: board.create" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { name, description, ownerId, members } = body;

    // Владелец доски должен быть указан
    if (!name || !ownerId) {
      return NextResponse.json(
        {
          success: false,
          error: "Обязательные поля: name, ownerId",
        },
        { status: 400 }
      );
    }

    // Проверяем, что владелец существует
    const owner = await prisma.user.findUnique({
      where: { id: ownerId },
    });

    if (!owner) {
      return NextResponse.json(
        {
          success: false,
          error: "Пользователь-владелец не найден",
        },
        { status: 404 }
      );
    }

    // Если callerId и ownerId не совпадают, можно добавить проверку:
    // if (callerId !== ownerId && !(await hasPermission(callerId, null, "board.create.for_other"))) { ... }

    const newBoard = await prisma.board.create({
      data: {
        name,
        description: description || null,
        ownerId,
        // Добавляем владельца как участника
        members: {
          create: {
            userId: ownerId,
          },
        },
      },
      include: {
        columns: {
          orderBy: {
            position: "asc",
          },
        },
      },
    });

    // Если есть дополнительные участники, добавляем их
    if (members && Array.isArray(members) && members.length > 0) {
      const additionalMembers = members.filter(
        memberId => memberId !== ownerId
      );

      if (additionalMembers.length > 0) {
        // Используем createMany для оптимизации, если поддерживается и нет нужды
        // в обработке ошибок для каждого участника, кроме владельца.
        // Оставим цикл try/catch для совместимости и обработки дубликатов.
        for (const memberId of additionalMembers) {
          try {
            await prisma.boardMember.create({
              data: {
                boardId: newBoard.id,
                userId: memberId,
              },
            });
          } catch (error) {
            // Игнорируем ошибки дублирования
            console.log(
              `Участник ${memberId} уже добавлен в доску ${newBoard.id}`
            );
          }
        }
      }
    }

    return NextResponse.json(
      {
        success: true,
        data: newBoard,
        message: "Доска создана успешно",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Ошибка при создании доски:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Ошибка при создании доски",
      },
      { status: 500 }
    );
  }
}
