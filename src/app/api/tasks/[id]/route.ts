// src/app/api/tasks/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiResponse } from "@/types";
import { hasPermission } from "@/lib/permissionController";

/*
  GET    /api/tasks/:id   -> возвращает задачу (creator, assignee, lastEditor)
  PATCH  /api/tasks/:id   -> обновляет задачу, записывает lastEditedBy
  DELETE /api/tasks/:id   -> удаляет задачу
*/

// универсальная функция извлечения userId
function extractUserIdFromReq(request: NextRequest, body?: any) {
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
  const { id } = await params;

  try {
    const task = await prisma.task.findUnique({
      where: { id },
      include: {
        creator: { select: { id: true, name: true, role: true } },
        assignee: { select: { id: true, name: true, role: true } },
        lastEditor: { select: { id: true, name: true, role: true } },
      },
    });

    if (!task)
      return NextResponse.json(
        { success: false, message: "Задача не найдена" },
        { status: 404 }
      );

    const userId = extractUserIdFromReq(request);
    if (userId && task.boardId) {
      const ok = await hasPermission(userId, task.boardId, "board.view");
      if (!ok)
        return NextResponse.json(
          { success: false, message: "Нет прав на просмотр задачи" },
          { status: 403 }
        );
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
  const { id } = await params;

  try {
    const body = await request.json();
    const userId = extractUserIdFromReq(request, body);
    if (!userId)
      return NextResponse.json(
        { success: false, error: "Не указан userId" },
        { status: 400 }
      );

    const task = await prisma.task.findUnique({ where: { id } });
    if (!task)
      return NextResponse.json(
        { success: false, error: "Задача не найдена" },
        { status: 404 }
      );

    const boardId = task.boardId;
    const updates: any = {};

    // --- Точная построчная проверка прав ---
    if (body.title !== undefined) {
      const ok = await hasPermission(userId, boardId, "task.edit.title", {
        taskId: id,
      });
      if (!ok)
        return NextResponse.json(
          { success: false, error: "Нет права изменять заголовок" },
          { status: 403 }
        );
      updates.title = body.title;
    }

    if (body.description !== undefined) {
      const ok = await hasPermission(userId, boardId, "task.edit.description", {
        taskId: id,
      });
      if (!ok)
        return NextResponse.json(
          { success: false, error: "Нет права изменять описание" },
          { status: 403 }
        );
      updates.description = body.description;
    }

    if (body.priority !== undefined) {
      const ok = await hasPermission(userId, boardId, "task.edit.priority", {
        taskId: id,
      });
      if (!ok)
        return NextResponse.json(
          { success: false, error: "Нет права изменять приоритет" },
          { status: 403 }
        );
      updates.priority = body.priority;
    }

    if (body.assigneeId !== undefined) {
      const ok = await hasPermission(userId, boardId, "task.edit.assignee", {
        taskId: id,
      });
      if (!ok)
        return NextResponse.json(
          { success: false, error: "Нет права изменять исполнителя" },
          { status: 403 }
        );
      updates.assigneeId = body.assigneeId || null;
    }

    if (body.dueDate !== undefined) {
      const ok = await hasPermission(userId, boardId, "task.edit.dueDate", {
        taskId: id,
      });
      if (!ok)
        return NextResponse.json(
          { success: false, error: "Нет права изменять срок выполнения" },
          { status: 403 }
        );
      updates.dueDate = body.dueDate ? new Date(body.dueDate) : null;
    }

    if (body.estimatedHours !== undefined) {
      const ok = await hasPermission(userId, boardId, "task.edit.hours", {
        taskId: id,
      });
      if (!ok)
        return NextResponse.json(
          { success: false, error: "Нет права изменять оценку времени" },
          { status: 403 }
        );
      updates.estimatedHours = body.estimatedHours || null;
    }

    if (body.progress !== undefined) {
      const ok = await hasPermission(userId, boardId, "task.edit.progress", {
        taskId: id,
      });
      if (!ok)
        return NextResponse.json(
          { success: false, error: "Нет права изменять прогресс" },
          { status: 403 }
        );
      updates.progress = body.progress;
    }

    if (body.complexity !== undefined) {
      const ok = await hasPermission(userId, boardId, "task.edit.complexity", {
        taskId: id,
      });
      if (!ok)
        return NextResponse.json(
          { success: false, error: "Нет права изменять сложность" },
          { status: 403 }
        );
      updates.complexity = body.complexity;
    }

    if (body.tags !== undefined) {
      const ok = await hasPermission(userId, boardId, "task.edit.tags", {
        taskId: id,
      });
      if (!ok)
        return NextResponse.json(
          { success: false, error: "Нет права изменять теги" },
          { status: 403 }
        );

      if (Array.isArray(body.tags)) updates.tags = JSON.stringify(body.tags);
      else {
        try {
          updates.tags = JSON.stringify(JSON.parse(body.tags));
        } catch {
          updates.tags = JSON.stringify(
            body.tags
              .split(",")
              .map((t: string) => t.trim())
              .filter(Boolean)
          );
        }
      }
    }

    // ✅ ДОБАВЛЕНА ПОДДЕРЖКА customFields
    if (body.customFields !== undefined) {
      const ok = await hasPermission(userId, boardId, "task.edit", {
        taskId: id,
      });
      if (!ok)
        return NextResponse.json(
          { success: false, error: "Нет права изменять кастомные поля" },
          { status: 403 }
        );

      if (Array.isArray(body.customFields)) {
        updates.customFields = JSON.stringify(body.customFields);
      } else if (body.customFields === null) {
        updates.customFields = JSON.stringify([]);
      } else {
        try {
          updates.customFields = JSON.stringify(JSON.parse(body.customFields));
        } catch {
          updates.customFields = JSON.stringify([]);
        }
      }
    }

    // --- универсальное обновление служебных полей ---
    updates.lastEditedBy = userId;
    updates.updatedAt = new Date();

    const updated = await prisma.task.update({
      where: { id },
      data: updates,
      include: {
        creator: { select: { id: true, name: true } },
        assignee: { select: { id: true, name: true } },
        lastEditor: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("PATCH /api/tasks/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "Ошибка обновления задачи" },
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
    let body: any = {};
    try {
      body = await request.json();
    } catch {
      // Тело может отсутствовать
    }

    // ✅ ИСПРАВЛЕНО: await для асинхронной функции
    const userId = await extractUserIdFromReq(request, body);

    console.log("🗑️ DELETE /api/tasks/[id] - userId:", userId, "taskId:", id);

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

    const boardId = task.boardId;
    const isOwner = task.createdBy === userId;

    console.log("📋 Task info:", {
      boardId,
      createdBy: task.createdBy,
      isOwner,
    });

    // ✅ ИСПРАВЛЕННАЯ ЛОГИКА ПРОВЕРКИ ПРАВ
    // Проверяем права в следующем порядке:
    // 1. task.full - полный доступ (может всё)
    // 2. task.delete - может удалять любые задачи
    // 3. task.delete.own - может удалять только свои задачи

    const hasFullAccess = await hasPermission(userId, boardId, "task.full");
    if (hasFullAccess) {
      console.log("✅ Deleting task: user has task.full");
      await prisma.task.delete({ where: { id } });
      return NextResponse.json({
        success: true,
        message: "Задача удалена (полный доступ)",
        data: { id },
      });
    }

    const canDeleteAny = await hasPermission(userId, boardId, "task.delete");
    if (canDeleteAny) {
      console.log("✅ Deleting task: user has task.delete");
      await prisma.task.delete({ where: { id } });
      return NextResponse.json({
        success: true,
        message: "Задача удалена",
        data: { id },
      });
    }

    const canDeleteOwn = await hasPermission(
      userId,
      boardId,
      "task.delete.own"
    );
    console.log(
      "🔍 Checking task.delete.own:",
      canDeleteOwn,
      "isOwner:",
      isOwner
    );

    if (canDeleteOwn && isOwner) {
      console.log("✅ Deleting task: user has task.delete.own and is owner");
      await prisma.task.delete({ where: { id } });
      return NextResponse.json({
        success: true,
        message: "Задача удалена (своя задача)",
        data: { id },
      });
    }

    // Нет прав на удаление
    console.log("❌ Delete denied: insufficient permissions");
    return NextResponse.json(
      {
        success: false,
        message: canDeleteOwn
          ? "Можно удалять только свои задачи"
          : "Нет прав на удаление задачи",
      },
      { status: 403 }
    );
  } catch (error) {
    console.error("❌ DELETE /api/tasks/[id] error:", error);
    return NextResponse.json(
      { success: false, message: "Ошибка удаления" },
      { status: 500 }
    );
  }
}
