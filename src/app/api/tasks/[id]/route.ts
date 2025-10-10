// src/app/api/tasks/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiResponse } from "@/types";
import { hasPermission } from "@/lib/permissionController";

/*
  GET  /api/tasks/:id   -> возвращает задачу (creator, assignee, lastEditor)
  PATCH /api/tasks/:id  -> обновляет задачу, записывает lastEditedBy (editorId)
  DELETE /api/tasks/:id -> удаляет задачу
*/

function extractUserIdFromReq(request: NextRequest, body?: any) {
  // Ищем в заголовке, в query ?userId= или в теле (editorId/userId)
  const header = request.headers.get("x-user-id");
  if (header) return header;
  try {
    const url = new URL(request.url);
    const q = url.searchParams.get("userId");
    if (q) return q;
  } catch {}
  if (body) return body.editorId || body.userId || body.createdBy || null;
  return null;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse<ApiResponse<any>>> {
  const { id } = await params; // ВАЖНО: await для params!

  try {
    const task = await prisma.task.findUnique({
      where: { id },
      include: {
        creator: { select: { id: true, name: true, role: true } },
        assignee: { select: { id: true, name: true, role: true } },
        lastEditor: { select: { id: true, name: true, role: true } },
      },
    });

    if (!task) {
      return NextResponse.json(
        { success: false, message: "Задача не найдена" },
        { status: 404 }
      );
    }

    // Если клиент передал userId (в заголовке x-user-id или ?userId=) — применяем проверку просмотра доски
    const userId = extractUserIdFromReq(request);
    if (userId && task.boardId) {
      const ok = await hasPermission(userId, task.boardId, "board.view");
      if (!ok) {
        return NextResponse.json(
          { success: false, message: "Нет прав на просмотр задачи" },
          { status: 403 }
        );
      }
    }

    return NextResponse.json({ success: true, data: task });
  } catch (error) {
    console.error("GET /api/tasks/[id] error:", error);
    return NextResponse.json(
      { success: false, message: "Ошибка сервера" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse<ApiResponse<any>>> {
  const { id } = await params; // await обязателен

  try {
    const body = await request.json();

    const editorId = extractUserIdFromReq(request, body);
    if (!editorId) {
      return NextResponse.json(
        { success: false, message: "Не указан editorId" },
        { status: 400 }
      );
    }

    // --- Проверяем, существует ли задача ---
    const task = await prisma.task.findUnique({ where: { id } });
    if (!task) {
      return NextResponse.json(
        { success: false, message: "Задача не найдена" },
        { status: 404 }
      );
    }

    // --- Проверяем общие права редактирования ---
    const canEditAny = await hasPermission(editorId, task.boardId, "task.edit");
    const canEditOwn = await hasPermission(
      editorId,
      task.boardId,
      "task.edit.own"
    );

    const isCreator = task.createdBy === editorId;

    if (!canEditAny && !(canEditOwn && isCreator)) {
      return NextResponse.json(
        { success: false, message: "Нет прав для редактирования задачи" },
        { status: 403 }
      );
    }

    // --- Проверки по каждому полю ---
    const {
      title,
      description,
      tags,
      assigneeId,
      priority,
      dueDate,
      estimatedHours,
      position,
      columnId,
      boardId,
    } = body;

    const updates: any = {};

    if (typeof title !== "undefined") {
      if (await hasPermission(editorId, task.boardId, "task.edit.title")) {
        updates.title = title;
      }
    }

    if (typeof description !== "undefined") {
      if (
        await hasPermission(editorId, task.boardId, "task.edit.description")
      ) {
        updates.description = description;
      }
    }

    if (typeof assigneeId !== "undefined") {
      if (await hasPermission(editorId, task.boardId, "task.edit.assignee")) {
        updates.assigneeId = assigneeId || null;
      }
    }

    if (typeof priority !== "undefined") {
      if (await hasPermission(editorId, task.boardId, "task.edit.priority")) {
        updates.priority = priority;
      }
    }

    if (typeof dueDate !== "undefined") {
      if (await hasPermission(editorId, task.boardId, "task.edit.dueDate")) {
        updates.dueDate = dueDate ? new Date(dueDate) : null;
      }
    }

    if (typeof estimatedHours !== "undefined") {
      if (
        await hasPermission(editorId, task.boardId, "task.edit.estimatedHours")
      ) {
        updates.estimatedHours = estimatedHours || null;
      }
    }

    if (typeof tags !== "undefined") {
      if (await hasPermission(editorId, task.boardId, "task.edit.tags")) {
        if (Array.isArray(tags)) {
          updates.tags = JSON.stringify(tags);
        } else if (typeof tags === "string") {
          try {
            const parsed = JSON.parse(tags);
            updates.tags = JSON.stringify(
              Array.isArray(parsed) ? parsed : [parsed]
            );
          } catch {
            const arr = tags
              .split(",")
              .map((t: string) => t.trim())
              .filter(Boolean);
            updates.tags = JSON.stringify(arr);
          }
        } else {
          updates.tags = JSON.stringify([]);
        }
      }
    }

    if (typeof columnId !== "undefined" || typeof position !== "undefined") {
      if (await hasPermission(editorId, task.boardId, "task.move")) {
        if (typeof columnId !== "undefined") updates.columnId = columnId;
        if (typeof position !== "undefined") updates.position = position;
      }
    }

    if (typeof boardId !== "undefined") {
      if (await hasPermission(editorId, task.boardId, "task.move.board")) {
        updates.boardId = boardId;
      }
    }

    // --- Запоминаем, кто редактировал ---
    updates.lastEditedBy = editorId;

    // --- Если нечего обновлять ---
    if (Object.keys(updates).length === 1 && updates.lastEditedBy) {
      return NextResponse.json({
        success: false,
        message: "Нет доступных для изменения полей или недостаточно прав",
      });
    }

    // --- Обновляем задачу ---
    const updated = await prisma.task.update({
      where: { id },
      data: updates,
      include: {
        creator: { select: { id: true, name: true, role: true } },
        assignee: { select: { id: true, name: true, role: true } },
        lastEditor: { select: { id: true, name: true, role: true } },
      },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("PATCH /api/tasks/[id] error:", error);
    return NextResponse.json(
      { success: false, message: "Ошибка обновления задачи" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse<ApiResponse<any>>> {
  const { id } = await params;

  try {
    // --- Попробуем извлечь userId из разных источников ---
    let body: any = {};
    try {
      body = await request.json();
    } catch {
      /* тело пустое — нормально для DELETE */
    }

    // 1. Извлекаем из токена или сессии (если реализовано)
    let userId =
      (await extractUserIdFromReq(request, body)) ||
      request.headers.get("x-user-id") || // поддержка кастомного хедера
      new URL(request.url).searchParams.get("userId") || // поддержка query ?userId=
      body.userId ||
      null;

    console.log("DELETE task request:", { id, userId });

    if (!userId) {
      return NextResponse.json(
        { success: false, message: "Не указан userId" },
        { status: 400 }
      );
    }

    const task = await prisma.task.findUnique({ where: { id } });
    if (!task) {
      return NextResponse.json(
        { success: false, message: "Задача не найдена" },
        { status: 404 }
      );
    }

    const canDeleteAny = await hasPermission(
      userId,
      task.boardId,
      "task.delete"
    );
    const canDeleteOwn = await hasPermission(
      userId,
      task.boardId,
      "task.delete.own"
    );

    console.log("Permission check:", {
      userId,
      boardId: task.boardId,
      canDeleteAny,
      canDeleteOwn,
      isOwner: task.createdBy === userId,
    });

    if (!canDeleteAny && !(canDeleteOwn && task.createdBy === userId)) {
      return NextResponse.json(
        { success: false, message: "Нет прав на удаление" },
        { status: 403 }
      );
    }

    await prisma.task.delete({ where: { id } });

    console.log("Task deleted successfully:", id);

    return NextResponse.json({
      success: true,
      message: "Задача удалена",
      data: { id },
    });
  } catch (error) {
    console.error("DELETE /api/tasks/[id] error:", error);
    return NextResponse.json(
      { success: false, message: "Ошибка удаления" },
      { status: 500 }
    );
  }
}
