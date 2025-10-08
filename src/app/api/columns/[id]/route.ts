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
  const { id } = await params; // ВАЖНО: await для params!

  try {
    const body = await request.json().catch(() => ({}));
    const userId = body.userId || request.headers.get("x-user-id") || null;

    console.log("DELETE column request:", { id, userId, body }); // Для отладки

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "userId required" },
        { status: 400 }
      );
    }

    // Находим колонку, чтобы получить ее boardId для проверки прав
    const column = await prisma.column.findUnique({ where: { id } });

    if (!column) {
      return NextResponse.json(
        { success: false, error: "Column not found" },
        { status: 404 }
      );
    }

    // Проверяем права на удаление колонки
    const ok = await hasPermission(userId, column.boardId, "column.delete");

    console.log("Permission check:", { userId, boardId: column.boardId, ok }); // Для отладки

    if (!ok) {
      return NextResponse.json(
        { success: false, error: "Нет прав" },
        { status: 403 }
      );
    }

    // Удаляем колонку (cascade по схеме удалит задачи)
    await prisma.column.delete({ where: { id } });

    console.log("Column deleted successfully:", id); // Для отладки

    return NextResponse.json({
      success: true,
      message: "Колонка удалена",
      data: { id }, // Возвращаем ID удаленной колонки
    });
  } catch (error) {
    console.error("DELETE column error:", error);
    return NextResponse.json(
      { success: false, error: "Ошибка при удалении колонки" },
      { status: 500 }
    );
  }
}
