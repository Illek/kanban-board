// src/app/api/materials/upload/route.ts
// src/app/api/materials/upload/route.ts
import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { prisma } from "@/lib/prisma";
import { MaterialType } from "@prisma/client";

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("file") as File | null;
    const taskId = form.get("taskId")?.toString() || undefined;
    const formUserId = form.get("userId")?.toString() || undefined;
    const headerUserId = req.headers.get("x-user-id") || undefined;
    const userId = formUserId || headerUserId;

    if (!file) {
      return NextResponse.json(
        { success: false, error: "No file provided" },
        { status: 400 }
      );
    }

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "Missing user id" },
        { status: 400 }
      );
    }

    // Создаем директорию для загрузок
    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const fileName = `${Date.now()}-${file.name || "upload"}`;
    const filePath = path.join(uploadsDir, fileName);
    const buffer = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(filePath, buffer);

    const publicPath = `/uploads/${fileName}`;

    // Проверяем существование пользователя
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404 }
      );
    }

    // Получаем теги из задачи если taskId указан
    let materialTags: string[] = [];

    if (taskId) {
      try {
        const task = await prisma.task.findUnique({
          where: { id: taskId },
          select: { tags: true },
        });

        if (task?.tags) {
          let taskTags: string[] = [];

          // Парсим теги задачи
          if (typeof task.tags === "string") {
            try {
              const parsed = JSON.parse(task.tags);
              if (Array.isArray(parsed)) {
                taskTags = parsed;
              }
            } catch (parseError) {
              console.error("Ошибка парсинга тегов задачи:", parseError);
            }
          } else if (Array.isArray(task.tags)) {
            taskTags = task.tags;
          }

          // Фильтруем только валидные строковые теги
          materialTags = taskTags
            .filter(tag => typeof tag === "string" && tag.trim().length > 0)
            .map(tag => tag.trim());

          console.log(
            `Загружен файл для задачи ${taskId}, теги:`,
            materialTags
          );
        }
      } catch (error) {
        console.error("Ошибка при получении тегов задачи:", error);
      }
    }

    // Создаем запись материала
    const material = await prisma.material.create({
      data: {
        name: file.name || fileName,
        description: null,
        type: MaterialType.FILE,
        content: publicPath,
        tags: JSON.stringify(materialTags), // Сохраняем теги как JSON строку
        isTemplate: false,
        createdBy: userId,
      },
    });

    // Создаем связь с задачей если указан taskId
    if (taskId) {
      await prisma.taskMaterial.create({
        data: {
          taskId,
          materialId: material.id,
          createdAt: new Date(),
        },
      });
    }

    return NextResponse.json(
      {
        success: true,
        material,
      },
      { status: 201 }
    );
  } catch (err: any) {
    console.error("Upload API error:", err);
    return NextResponse.json(
      {
        success: false,
        error: err.message || "Upload failed",
      },
      { status: 500 }
    );
  }
}
