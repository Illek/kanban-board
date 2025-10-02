// src/app/api/columns/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;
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
  { params }: { params: { id: string } }
) {
  const { id } = params;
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
  { params }: { params: { id: string } }
) {
  const { id } = params;
  try {
    await prisma.column.delete({ where: { id } }); // cascade по схеме удалит задачи
    return NextResponse.json({ success: true, message: "Колонка удалена" });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { success: false, error: "Ошибка при удалении колонки" },
      { status: 500 }
    );
  }
}
