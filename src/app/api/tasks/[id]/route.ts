// Kanban/src/app/api/tasks/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiResponse } from "@/types";
import { Task as PrismaTask } from "@prisma/client";

/*
  Поддерживаем:
  - GET  /api/tasks/{id}  -> возвращает задачу (включая creator и assignee basic info)
  - PATCH /api/tasks/{id} -> обновляет поля (title, description, tags, assigneeId, priority, dueDate, estimatedHours, position и т.д.)
  - DELETE /api/tasks/{id} -> удаляет задачу (опционально)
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

    // Разрешенные для обновления поля (добавьте/уберите по необходимости)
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
      editorId, // <-- id пользователя, который редактирует (опционально)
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

    // tags: ожидаем либо массив, либо строку. Сохраняем как JSON-строку.
    if (typeof tags !== "undefined") {
      if (Array.isArray(tags)) {
        updates.tags = JSON.stringify(tags);
      } else if (typeof tags === "string") {
        // попробуем распарсить; если не JSON — сохраним как csv внутри json
        try {
          const parsed = JSON.parse(tags);
          updates.tags = JSON.stringify(
            Array.isArray(parsed) ? parsed : [parsed]
          );
        } catch {
          const arr = tags
            .split(",")
            .map(t => t.trim())
            .filter(Boolean);
          updates.tags = JSON.stringify(arr);
        }
      } else {
        updates.tags = JSON.stringify([]);
      }
    }

    // lastEditedBy — поле, которое мы предлагаем добавить в Prisma schema.
    if (editorId) updates.lastEditedBy = editorId;

    const updated = await prisma.task.update({
      where: { id },
      data: updates,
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
