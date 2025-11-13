import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  request: NextRequest
): Promise<NextResponse<ApiResponse<null>>> {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "Необходимо указать ID материала",
        },
        { status: 400 }
      );
    }

    const material = await prisma.material.findUnique({
      where: { id },
      include: { taskMaterials: true },
    });

    if (!material) {
      return NextResponse.json(
        { success: false, error: "Материал не найден" },
        { status: 404 }
      );
    }

    // Удаляем физический файл, если это файл и путь в content указывает на /uploads/
    try {
      if (
        material.type === "FILE" &&
        material.content?.startsWith("/uploads/")
      ) {
        const filePath = path.join(
          process.cwd(),
          "public",
          material.content.replace(/^\//, "")
        );
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }
    } catch (e) {
      console.warn("Failed to remove file from disk:", e);
      // не прерываем основной процесс удаления БД
    }

    // Удаляем связи с задачами
    await prisma.taskMaterial.deleteMany({ where: { materialId: id } });

    // Удаляем сам материал
    await prisma.material.delete({ where: { id } });

    return NextResponse.json({
      success: true,
      data: null,
      message: "Материал удален успешно",
    });
  } catch (error) {
    console.error("Ошибка при удалении материала:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Ошибка при удалении материала",
      },
      { status: 500 }
    );
  }
}
