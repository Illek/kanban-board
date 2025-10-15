// src/app/api/boards/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissionController";
import { extractUserIdFromReq } from "@/lib/auth";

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
  const { id } = await params;
  try {
    const body = await request.json().catch(() => ({}));
    let userId =
      extractUserIdFromReq(request as any, body) ||
      request.headers.get("x-user-id") ||
      body.userId ||
      new URL(request.url).searchParams.get("userId") ||
      null;

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "userId required" },
        { status: 400 }
      );
    }

    const board = await prisma.board.findUnique({ where: { id } });
    if (!board) {
      return NextResponse.json(
        { success: false, error: "Board not found" },
        { status: 404 }
      );
    }

    const canEdit = await hasPermission(userId, board.id, "board.edit");
    if (!canEdit) {
      return NextResponse.json(
        { success: false, error: "Нет прав на редактирование доски" },
        { status: 403 }
      );
    }

    const updated = await prisma.board.update({
      where: { id },
      data: {
        name: body.name,
        description: body.description,
      },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("PATCH /api/boards/[id] error:", error);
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

    if (!(await hasPermission(userId, id, "board.delete"))) {
      return NextResponse.json(
        { success: false, error: "Insufficient permissions" },
        { status: 403 }
      );
    }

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
