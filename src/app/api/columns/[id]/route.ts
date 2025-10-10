// src/app/api/columns/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissionController";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params; // ВАЖНО: await для params!
  try {
    const column = await prisma.column.findUnique({ where: { id } });
    return NextResponse.json({ success: true, data: column });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { success: false, error: "Не удалось получить колонку" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params; // ВАЖНО: await для params!
  try {
    const body = await request.json();
    // извлечь userId (можно из заголовка x-user-id или из body)
    const body = await request.json();
    const userId =
      request.headers.get("x-user-id") || body.editorId || body.userId;
    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Требуется авторизация" },
        { status: 401 }
      );
    }

    // Проверяем право на редактирование колонки
    const canEditColumn = await hasPermission(
      userId,
      column.boardId,
      "column.edit"
    );
    if (!canEditColumn) {
      return NextResponse.json(
        {
          success: false,
          error: "Недостаточно прав для редактирования колонки",
        },
        { status: 403 }
      );
    }

    const updated = await prisma.column.update({
      where: { id },
      data: body, // ожидаем: { name?: string, color?: string, position?: number, status?: ... }
    });
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { success: false, error: "Ошибка обновления колонки" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    // читаем тело, если оно есть
    const body = await request.json().catch(() => ({}));
    const userId =
      request.headers.get("x-user-id") ||
      body.userId ||
      new URL(request.url).searchParams.get("userId") ||
      null;

    console.log("DELETE column request:", { id, userId });

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "userId required" },
        { status: 400 }
      );
    }

    const column = await prisma.column.findUnique({ where: { id } });
    if (!column) {
      return NextResponse.json(
        { success: false, error: "Column not found" },
        { status: 404 }
      );
    }

    const ok = await hasPermission(userId, column.boardId, "column.delete");

    console.log("Permission check:", { userId, boardId: column.boardId, ok });

    if (!ok) {
      return NextResponse.json(
        { success: false, error: "Нет прав на удаление колонки" },
        { status: 403 }
      );
    }

    await prisma.column.delete({ where: { id } });

    console.log("Column deleted successfully:", id);

    return NextResponse.json({
      success: true,
      message: "Колонка удалена",
      data: { id },
    });
  } catch (error) {
    console.error("DELETE column error:", error);
    return NextResponse.json(
      { success: false, error: "Ошибка при удалении колонки" },
      { status: 500 }
    );
  }
}
