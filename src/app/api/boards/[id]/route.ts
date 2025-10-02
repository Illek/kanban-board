// src/app/api/boards/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;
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
  { params }: { params: { id: string } }
) {
  const { id } = params;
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
  { params }: { params: { id: string } }
) {
  const { id } = params;
  try {
    await prisma.board.delete({ where: { id } }); // cascade удалит колонки/задачи
    return NextResponse.json({ success: true, message: "Доска удалена" });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { success: false, error: "Ошибка при удалении доски" },
      { status: 500 }
    );
  }
}
