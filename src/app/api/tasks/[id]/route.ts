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
    const editorId = extractUserIdFromReq(request, body);
    if (!editorId)
      return NextResponse.json(
        { success: false, message: "Не указан editorId" },
        { status: 400 }
      );

    const task = await prisma.task.findUnique({ where: { id } });
    if (!task)
      return NextResponse.json(
        { success: false, message: "Задача не найдена" },
        { status: 404 }
      );

    const canEditAny = await hasPermission(editorId, task.boardId, "task.edit");
    const canEditOwn = await hasPermission(
      editorId,
      task.boardId,
      "task.edit.own"
    );

    if (!canEditAny && !(canEditOwn && task.createdBy === editorId))
      return NextResponse.json(
        { success: false, message: "Нет прав на редактирование" },
        { status: 403 }
      );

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
    if (title !== undefined) updates.title = title;
    if (description !== undefined) updates.description = description;
    if (assigneeId !== undefined) updates.assigneeId = assigneeId || null;
    if (priority !== undefined) updates.priority = priority;
    if (dueDate !== undefined)
      updates.dueDate = dueDate ? new Date(dueDate) : null;
    if (estimatedHours !== undefined)
      updates.estimatedHours = estimatedHours || null;
    if (position !== undefined) updates.position = position;
    if (columnId !== undefined) updates.columnId = columnId;
    if (boardId !== undefined) updates.boardId = boardId;

    if (tags !== undefined) {
      if (Array.isArray(tags)) {
        updates.tags = JSON.stringify(tags);
      } else {
        try {
          updates.tags = JSON.stringify(JSON.parse(tags));
        } catch {
          updates.tags = JSON.stringify(
            tags
              .split(",")
              .map((t: string) => t.trim())
              .filter(Boolean)
          );
        }
      }
    }

    updates.lastEditedBy = editorId;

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
    let body: any = {};
    try {
      body = await request.json();
    } catch {}

    const userId = extractUserIdFromReq(request, body);
    if (!userId)
      return NextResponse.json(
        { success: false, message: "Не указан userId" },
        { status: 400 }
      );

    const task = await prisma.task.findUnique({ where: { id } });
    if (!task)
      return NextResponse.json(
        { success: false, message: "Задача не найдена" },
        { status: 404 }
      );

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

    if (!canDeleteAny && !(canDeleteOwn && task.createdBy === userId))
      return NextResponse.json(
        { success: false, message: "Нет прав на удаление" },
        { status: 403 }
      );

    await prisma.task.delete({ where: { id } });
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
