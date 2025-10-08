// src/app/api/boards/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissionController";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params; // ВАЖНО: await для params!
  try {
    const board = await prisma.board.findUnique({ where: { id } });
    return NextResponse.json({ success: true, data: board });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { success: false, error: "Не удалось получить доску" },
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
    const updated = await prisma.board.update({
      where: { id },
      data: body, // ожидать: { name?: string, description?: string }
    });
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { success: false, error: "Ошибка обновления доски" },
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

    console.log("DELETE board request:", { id, userId }); // Для отладки

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "userId required" },
        { status: 400 }
      );
    }

    // Находим доску
    const board = await prisma.board.findUnique({ where: { id } });

    if (!board) {
      return NextResponse.json(
        { success: false, error: "Board not found" },
        { status: 404 }
      );
    }

    // Проверяем права на удаление доски
    const ok = await hasPermission(userId, id, "board.delete");

    console.log("Permission check:", { userId, boardId: id, ok }); // Для отладки

    if (!ok) {
      return NextResponse.json(
        { success: false, error: "Нет прав" },
        { status: 403 }
      );
    }

    // Удаляем доску (cascade удалит колонки/задачи)
    await prisma.board.delete({ where: { id } });

    console.log("Board deleted successfully:", id); // Для отладки

    return NextResponse.json({
      success: true,
      message: "Доска удалена",
      data: { id }, // Возвращаем ID удаленной доски
    });
  } catch (error) {
    console.error("DELETE board error:", error);
    return NextResponse.json(
      { success: false, error: "Ошибка при удалении доски" },
      { status: 500 }
    );
  }
}
