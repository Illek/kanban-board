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
  const { id } = await params;

  try {
    const body = await request.json().catch(() => ({}));
    const userId = body.userId || request.headers.get("x-user-id");

    console.log("DELETE board request:", { id, userId }); // For debugging

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "userId is required" },
        { status: 400 }
      );
    }

    // Find the board first
    const board = await prisma.board.findUnique({ where: { id } });
    if (!board) {
      return NextResponse.json(
        { success: false, error: "Board not found" },
        { status: 404 }
      );
    }

    // Check permissions
    const canDelete = await hasPermission(userId, id, "board.delete");
    if (!canDelete) {
      return NextResponse.json(
        { success: false, error: "No permission to delete board" },
        { status: 403 }
      );
    }

    // Delete the board
    await prisma.board.delete({ where: { id } });

    return NextResponse.json({
      success: true,
      message: "Board deleted successfully",
      data: { id },
    });
  } catch (error) {
    console.error("DELETE board error:", error);
    return NextResponse.json(
      { success: false, error: "Error deleting board" },
      { status: 500 }
    );
  }
}
