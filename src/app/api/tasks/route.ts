// src/app/api/tasks/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiResponse } from "@/types";
import { Task as PrismaTask, TaskPriority } from "@prisma/client";
import { hasPermission } from "@/lib/permissionController";

type Task = PrismaTask;

/**
 * GET /api/tasks
 * - query params: boardId, status, assigneeId
 * - optional: if client supplies x-user-id (или ?userId=) и boardId — проверяем board.view
 */
export async function GET(
  request: NextRequest
): Promise<NextResponse<ApiResponse<Task[]>>> {
  try {
    const url = new URL(request.url);
    const boardId = url.searchParams.get("boardId");
    const status = url.searchParams.get("status");
    const assigneeId = url.searchParams.get("assigneeId");
    const queryUserId =
      request.headers.get("x-user-id") ||
      url.searchParams.get("userId") ||
      undefined;

    const where: any = {};
    if (boardId) where.boardId = boardId;
    if (status) where.status = status;
    if (assigneeId) where.assigneeId = assigneeId;

    // Если передан userId и указан boardId — проверяем право на просмотр доски
    if (queryUserId && boardId) {
      const ok = await hasPermission(queryUserId, boardId, "board.view");
      if (!ok) {
        return NextResponse.json(
          { success: false, error: "Нет прав на просмотр задач этой доски" },
          { status: 403 }
        );
      }
    }

    const tasks = await prisma.task.findMany({
      where,
      orderBy: [{ columnId: "asc" }, { position: "asc" }],
      include: {
        creator: { select: { id: true, name: true } },
        assignee: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({
      success: true,
      data: tasks,
      message: "Задачи получены успешно",
    });
  } catch (error) {
    console.error("GET /api/tasks error:", error);
    return NextResponse.json(
      { success: false, error: "Ошибка при получении задач" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/tasks
 * - Создание задачи. Обязательные: title, boardId, columnId, createdBy
 * - Проверка прав: hasPermission(createdBy, boardId, "task.create")
 * ✅ ИСПРАВЛЕНО: Правильная обработка тегов и удалён progress
 */
export async function POST(
  request: NextRequest
): Promise<NextResponse<ApiResponse<Task>>> {
  try {
    const body = await request.json().catch(() => ({}));
    const headerUserId = request.headers.get("x-user-id") || undefined;
    const createdBy = body.createdBy || headerUserId;

    if (!createdBy) {
      return NextResponse.json(
        { success: false, error: "createdBy required" },
        { status: 400 }
      );
    }

    const boardId = body.boardId;
    if (!boardId) {
      return NextResponse.json(
        { success: false, error: "boardId required" },
        { status: 400 }
      );
    }

    // ✅ Проверяем право на создание в контексте доски
    const allowed = await hasPermission(createdBy, boardId, "task.create");
    if (!allowed) {
      return NextResponse.json(
        { success: false, error: "Недостаточно прав: task.create" },
        { status: 403 }
      );
    }

    const {
      title,
      description,
      priority = TaskPriority.MEDIUM,
      columnId,
      assigneeId,
      tags,
      dueDate,
      estimatedHours,
    } = body;

    if (!title || !columnId) {
      return NextResponse.json(
        { success: false, error: "Обязательные поля: title, columnId" },
        { status: 400 }
      );
    }

    // Проверяем существование доски и колонки
    const board = await prisma.board.findUnique({ where: { id: boardId } });
    if (!board) {
      return NextResponse.json(
        { success: false, error: "Доска не найдена" },
        { status: 404 }
      );
    }

    const column = await prisma.column.findUnique({ where: { id: columnId } });
    if (!column) {
      return NextResponse.json(
        { success: false, error: "Колонка не найдена" },
        { status: 404 }
      );
    }

    // Проверяем существование создателя
    const creator = await prisma.user.findUnique({ where: { id: createdBy } });
    if (!creator) {
      return NextResponse.json(
        { success: false, error: "Создатель задачи не найден" },
        { status: 404 }
      );
    }

    // Если указан исполнитель — проверяем его существование и право назначения
    if (assigneeId) {
      const assignee = await prisma.user.findUnique({
        where: { id: assigneeId },
      });
      if (!assignee) {
        return NextResponse.json(
          { success: false, error: "Исполнитель не найден" },
          { status: 404 }
        );
      }
      const canAssign = await hasPermission(createdBy, boardId, "task.assign");
      const canAssignDesigner = await hasPermission(
        createdBy,
        boardId,
        "task.assign.designer"
      );
      if (!canAssign && !canAssignDesigner) {
        return NextResponse.json(
          { success: false, error: "Недостаточно прав назначать исполнителя" },
          { status: 403 }
        );
      }
    }

    // ✅ ИСПРАВЛЕНО: Правильная обработка тегов
    let processedTags: string;

    if (!tags || (Array.isArray(tags) && tags.length === 0)) {
      // Если тегов нет - сохраняем пустой массив
      processedTags = JSON.stringify([]);
    } else if (Array.isArray(tags)) {
      // Если пришёл массив - очищаем и сохраняем
      const cleanTags = tags
        .map(t => String(t).trim())
        .filter(t => t.length > 0);
      processedTags = JSON.stringify(cleanTags);
    } else if (typeof tags === "string") {
      // Если пришла строка - парсим через запятую
      const cleanTags = tags
        .split(",")
        .map(t => t.trim())
        .filter(t => t.length > 0);
      processedTags = JSON.stringify(cleanTags);
    } else {
      processedTags = JSON.stringify([]);
    }

    console.log("📝 Creating task with tags:", processedTags);

    // Позиция в колонке (append)
    const lastTask = await prisma.task.findFirst({
      where: { columnId },
      orderBy: { position: "desc" },
    });
    const position = lastTask ? lastTask.position + 1 : 0;

    const newTask = await prisma.task.create({
      data: {
        title,
        description: description || null,
        status: column.status,
        priority,
        boardId,
        columnId,
        assigneeId: assigneeId || null,
        createdBy,
        tags: processedTags,
        customFields: body.customFields
          ? JSON.stringify(body.customFields)
          : JSON.stringify([]),
        complexity:
          typeof body.complexity !== "undefined" ? body.complexity : null,
        dueDate: dueDate ? new Date(dueDate) : null,
        estimatedHours:
          typeof estimatedHours !== "undefined" ? estimatedHours : null,
        position,
      },
      include: {
        creator: { select: { id: true, name: true } },
        assignee: { select: { id: true, name: true } },
      },
    });

    console.log("✅ Task created with tags:", newTask.tags);

    return NextResponse.json(
      { success: true, data: newTask, message: "Задача создана успешно" },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/tasks error:", error);
    return NextResponse.json(
      { success: false, error: "Ошибка при создании задачи" },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/tasks
 * - Обновление позиций задач (drag & drop)
 * - Ожидается body: { updates: [{ id, columnId, position }, ...] }
 * ✅ ИСПРАВЛЕНО: Убран progress из обновлений
 */
export async function PUT(
  request: NextRequest
): Promise<NextResponse<ApiResponse<Task[]>>> {
  try {
    const body = await request.json().catch(() => ({}));
    const updates = body.updates;
    if (!Array.isArray(updates)) {
      return NextResponse.json(
        { success: false, error: "Ожидается массив обновлений (updates)" },
        { status: 400 }
      );
    }

    const userId = request.headers.get("x-user-id");
    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Требуется x-user-id в заголовках" },
        { status: 400 }
      );
    }

    const updatedTasks: Task[] = [];

    for (const upd of updates) {
      if (
        !upd ||
        !upd.id ||
        !upd.columnId ||
        typeof upd.position === "undefined"
      ) {
        console.warn("Пропускаем некорректное обновление:", upd);
        continue;
      }

      const column = await prisma.column.findUnique({
        where: { id: upd.columnId },
      });
      if (!column) {
        console.warn(
          `Колонка ${upd.columnId} не найдена, пропускаем обновление задачи ${upd.id}`
        );
        continue;
      }

      const boardId = column.boardId;
      const canEdit = await hasPermission(userId, boardId, "task.edit");
      const canEditOwn = await hasPermission(userId, boardId, "task.edit.own");

      if (!canEdit) {
        const existing = await prisma.task.findUnique({
          where: { id: upd.id },
        });
        if (!existing) {
          console.warn(
            `Задача ${upd.id} не найдена при проверке прав, пропускаем`
          );
          continue;
        }
        if (!(canEditOwn && existing.createdBy === userId)) {
          console.warn(
            `Нет прав редактировать задачу ${upd.id} для пользователя ${userId}`
          );
          continue;
        }
      }

      try {
        // ✅ Формируем объект обновлений БЕЗ progress
        const updateData: any = {
          columnId: upd.columnId,
          position: upd.position,
          status: column.status,
        };

        // Кастомные поля и сложность
        if (upd.customFields !== undefined) {
          updateData.customFields = Array.isArray(upd.customFields)
            ? JSON.stringify(upd.customFields)
            : JSON.stringify([]);
        }
        if (upd.complexity !== undefined) {
          updateData.complexity = upd.complexity;
        }

        const updated = await prisma.task.update({
          where: { id: upd.id },
          data: updateData,
          include: {
            creator: { select: { id: true, name: true } },
            assignee: { select: { id: true, name: true } },
          },
        });

        updatedTasks.push(updated);
      } catch (e) {
        console.error(`Ошибка при обновлении задачи ${upd.id}:`, e);
      }
    }

    return NextResponse.json({
      success: true,
      data: updatedTasks,
      message: "Позиции задач обновлены успешно",
    });
  } catch (error) {
    console.error("PUT /api/tasks error:", error);
    return NextResponse.json(
      { success: false, error: "Ошибка при обновлении позиций задач" },
      { status: 500 }
    );
  }
}
