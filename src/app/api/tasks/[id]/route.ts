// src/app/api/tasks/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiResponse } from "@/types";

/*
  GET  /api/tasks/:id   -> возвращает задачу (creator, assignee, lastEditor)
  PATCH /api/tasks/:id  -> обновляет задачу, записывает lastEditedBy (editorId)
  DELETE /api/tasks/:id -> удаляет задачу
*/

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
): Promise<NextResponse<ApiResponse<any>>> {
  const { id } = params;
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
  { params }: { params: { id: string } }
): Promise<NextResponse<ApiResponse<any>>> {
  const { id } = params;
  try {
    const body = await request.json();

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
      editorId,
    } = body;

    const updates: any = {};

    if (typeof title !== "undefined") updates.title = title;
    if (typeof description !== "undefined") updates.description = description;
    if (typeof assigneeId !== "undefined")
      updates.assigneeId = assigneeId || null;
    if (typeof priority !== "undefined") updates.priority = priority;
    if (typeof dueDate !== "undefined")
      updates.dueDate = dueDate ? new Date(dueDate) : null;
    if (typeof estimatedHours !== "undefined")
      updates.estimatedHours = estimatedHours || null;
    if (typeof position !== "undefined") updates.position = position;
    if (typeof columnId !== "undefined") updates.columnId = columnId;
    if (typeof boardId !== "undefined") updates.boardId = boardId;

    // tags: поддерживаем массив или строку
    if (typeof tags !== "undefined") {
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

    // lastEditedBy (сохраняем id редактора)
    if (editorId) updates.lastEditedBy = editorId;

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
  { params }: { params: { id: string } }
): Promise<NextResponse<ApiResponse<any>>> {
  const { id } = params;
  try {
    await prisma.task.delete({ where: { id } });
    return NextResponse.json({ success: true, message: "Задача удалена" });
  } catch (error) {
    console.error("DELETE /api/tasks/[id] error:", error);
    return NextResponse.json(
      { success: false, message: "Ошибка удаления" },
      { status: 500 }
    );
  }
}
