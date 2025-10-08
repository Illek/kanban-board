// src\app\api\tasks\route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiResponse } from "@/types";
import { Task as PrismaTask, TaskStatus, TaskPriority } from "@prisma/client";
import { hasPermission } from "@/lib/permissionController";

type Task = PrismaTask;

// GET /api/tasks - получить задачи
export async function GET(
  request: NextRequest
): Promise<NextResponse<ApiResponse<Task[]>>> {
  try {
    const { searchParams } = new URL(request.url);
    const boardId = searchParams.get("boardId");
    const status = searchParams.get("status");
    const assigneeId = searchParams.get("assigneeId");

    let where: any = {}; // Фильтр по доске

    if (boardId) {
      where.boardId = boardId;
    } // Фильтр по статусу

    if (status) {
      where.status = status;
    } // Фильтр по исполнителю

    if (assigneeId) {
      where.assigneeId = assigneeId;
    }

    const tasks = await prisma.task.findMany({
      where,
      orderBy: [{ columnId: "asc" }, { position: "asc" }],
    });

    return NextResponse.json({
      success: true,
      data: tasks,
      message: "Задачи получены успешно",
    });
  } catch (error) {
    console.error("Ошибка при получении задач:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Ошибка при получении задач",
      },
      { status: 500 }
    );
  }
}

// POST /api/tasks - создать новую задачу
export async function POST(
  request: NextRequest
): Promise<NextResponse<ApiResponse<Task>>> {
  try {
    const body = await request.json(); // 1. Определяем createdBy один раз

    const createdBy =
      body.createdBy || request.headers.get("x-user-id") || null;

    if (!createdBy) {
      return NextResponse.json(
        { success: false, error: "createdBy required" },
        { status: 400 }
      );
    } // 2. Первая проверка прав

    const allowed = await hasPermission(createdBy, body.boardId, "task.create");
    if (!allowed) {
      return NextResponse.json(
        { success: false, error: "Нет прав на создание задачи" },
        { status: 403 }
      );
    } // 3. Деструктуризация body, исключая создателя, который уже объявлен

    const {
      title,
      description,
      priority = TaskPriority.MEDIUM,
      boardId,
      columnId,
      assigneeId, // createdBy, <-- УДАЛЕНА ПОВТОРНАЯ ДЕКЛАРАЦИЯ
      tags = [],
      dueDate,
      estimatedHours,
    } = body; // 4. УДАЛЕНА ВТОРАЯ ПРОВЕРКА ПРАВ (строки 98-103) // const userId = body.createdBy || request.headers.get("x-user-id"); // const ok = await hasPermission(userId, boardId, "task.create"); // if (!ok) { //   return NextResponse.json( //     { success: false, error: "Нет прав на создание задачи" }, //     { status: 403 } //   ); // }

    if (!title || !boardId || !columnId || !createdBy) {
      return NextResponse.json(
        {
          success: false,
          error: "Обязательные поля: title, boardId, columnId, createdBy",
        },
        { status: 400 }
      );
    } // Проверяем, что доска и колонка существуют

    const board = await prisma.board.findUnique({
      where: { id: boardId },
    });

    if (!board) {
      return NextResponse.json(
        {
          success: false,
          error: "Доска не найдена",
        },
        { status: 404 }
      );
    }

    const column = await prisma.column.findUnique({
      where: { id: columnId },
    });

    if (!column) {
      return NextResponse.json(
        {
          success: false,
          error: "Колонка не найдена",
        },
        { status: 404 }
      );
    } // Проверяем, что создатель существует

    const creator = await prisma.user.findUnique({
      where: { id: createdBy },
    });

    if (!creator) {
      return NextResponse.json(
        {
          success: false,
          error: "Создатель задачи не найден",
        },
        { status: 404 }
      );
    } // Проверяем, что исполнитель существует (если указан)

    if (assigneeId) {
      const assignee = await prisma.user.findUnique({
        where: { id: assigneeId },
      });

      if (!assignee) {
        return NextResponse.json(
          {
            success: false,
            error: "Исполнитель не найден",
          },
          { status: 404 }
        );
      }
    } // Получаем следующую позицию в колонке

    const lastTask = await prisma.task.findFirst({
      where: { columnId },
      orderBy: { position: "desc" },
    });

    const position = lastTask ? lastTask.position + 1 : 0;

    const newTask = await prisma.task.create({
      data: {
        title,
        description: description || null,
        status: column.status, // берем статус из колонки
        priority,
        boardId,
        columnId,
        assigneeId: assigneeId || null,
        createdBy,
        tags: JSON.stringify(tags),
        dueDate: dueDate ? new Date(dueDate) : null,
        estimatedHours: estimatedHours || null,
        position,
      },
    });

    return NextResponse.json(
      {
        success: true,
        data: newTask,
        message: "Задача создана успешно",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Ошибка при создании задачи:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Ошибка при создании задачи",
      },
      { status: 500 }
    );
  }
}

// PUT /api/tasks - обновить позиции задач (для drag & drop)
export async function PUT(
  request: NextRequest
): Promise<NextResponse<ApiResponse<Task[]>>> {
  try {
    const body = await request.json();
    const { updates } = body; // массив { id, columnId, position }

    if (!Array.isArray(updates)) {
      return NextResponse.json(
        {
          success: false,
          error: "Ожидается массив обновлений",
        },
        { status: 400 }
      );
    }

    const updatedTasks: Task[] = [];

    for (const update of updates) {
      try {
        // Получаем статус новой колонки
        const column = await prisma.column.findUnique({
          where: { id: update.columnId },
        });

        if (!column) {
          console.error(`Колонка ${update.columnId} не найдена`);
          continue;
        }

        const updatedTask = await prisma.task.update({
          where: { id: update.id },
          data: {
            columnId: update.columnId,
            position: update.position,
            status: column.status, // обновляем статус согласно колонке
          },
        });
        updatedTasks.push(updatedTask);
      } catch (error) {
        console.error(`Ошибка при обновлении задачи ${update.id}:`, error);
      }
    }

    return NextResponse.json({
      success: true,
      data: updatedTasks,
      message: "Позиции задач обновлены успешно",
    });
  } catch (error) {
    console.error("Ошибка при обновлении позиций задач:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Ошибка при обновлении позиций задач",
      },
      { status: 500 }
    );
  }
}
