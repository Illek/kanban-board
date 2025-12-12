// src/app/api/columns/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissionController";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const column = await prisma.column.findUnique({ where: { id } });
    return NextResponse.json({ success: true, data: column });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { success: false, error: "Failed to get column" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const userId = request.headers.get("x-user-id") || null;
    if (!userId) {
      return NextResponse.json(
        { success: false, error: "userId required" },
        { status: 400 }
      );
    }

    // 1. Находим колонку, чтобы получить ее boardId для проверки прав
    const column = await prisma.column.findUnique({ where: { id } });

    if (!column) {
      return NextResponse.json(
        { success: false, error: "Column not found" },
        { status: 404 }
      );
    }

    const body = await request.json();

    // 2. Определяем тип операции для проверки прав
    let permissionKey = "column.rename"; // по умолчанию для переименования

    // Если меняется только цвет, проверяем право на редактирование
    // (можно использовать то же право, что и для переименования, или создать отдельное)
    if (
      body.color !== undefined &&
      (body.name === undefined || body.name === column.name)
    ) {
      permissionKey = "column.rename"; // используем то же право для изменения цвета
    }
    // Если меняется только имя или и имя и цвет одновременно
    else if (body.name !== undefined) {
      permissionKey = "column.rename";
    }

    // 3. Проверяем права в контексте доски
    if (!(await hasPermission(userId, column.boardId, permissionKey))) {
      return NextResponse.json(
        { success: false, error: "Insufficient permissions" },
        { status: 403 }
      );
    }

    // 4. Проверяем, что переданы только допустимые поля
    const allowedFields = ["name", "color", "position", "status"];
    const updateData: any = {};

    for (const [key, value] of Object.entries(body)) {
      if (allowedFields.includes(key)) {
        updateData[key] = value;
      }
    }

    // Если не передано ни одного допустимого поля
    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { success: false, error: "No valid fields to update" },
        { status: 400 }
      );
    }

    // 5. Обновляем колонку
    const updated = await prisma.column.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("PATCH column error:", error);
    return NextResponse.json(
      { success: false, error: "Column update error" },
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
    const body = await request.json().catch(() => ({}));
    const userId = body.userId || request.headers.get("x-user-id") || null;

    console.log("DELETE column request:", { id, userId, body });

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
    const canDelete = await hasPermission(
      userId,
      column.boardId,
      "column.delete"
    );

    console.log("Permission check:", {
      userId,
      boardId: column.boardId,
      ok: canDelete,
    });

    if (!canDelete) {
      return NextResponse.json(
        { success: false, error: "No permission to delete column" },
        { status: 403 }
      );
    }

    // Удаляем колонку
    await prisma.column.delete({ where: { id } });

    console.log("Column deleted successfully:", id);

    return NextResponse.json({
      success: true,
      message: "Column deleted",
      data: { id },
    });
  } catch (error) {
    console.error("DELETE column error:", error);
    return NextResponse.json(
      { success: false, error: "Error deleting column" },
      { status: 500 }
    );
  }
}
