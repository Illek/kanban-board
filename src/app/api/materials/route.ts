// src/app/api/materials/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiResponse } from "@/types";
import { Material as PrismaMaterial, MaterialType } from "@prisma/client";
import fs from "fs";
import path from "path";

type Material = PrismaMaterial;

// GET /api/materials - получить материалы
export async function GET(
  request: NextRequest
): Promise<NextResponse<ApiResponse<Material[]>>> {
  try {
    const { searchParams } = new URL(request.url);
    const isTemplate = searchParams.get("isTemplate");
    const type = searchParams.get("type");
    const tags = searchParams.get("tags");
    const search = searchParams.get("search");
    const taskId = searchParams.get("taskId");

    let where: any = {};

    // Если пришёл taskId — возвращаем материалы, связанные с задачей
    if (taskId) {
      const materials = await prisma.material.findMany({
        where: {
          taskMaterials: {
            some: { taskId },
          },
        },
        include: {
          taskMaterials: {
            include: {
              task: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      const mapped = materials.map(m => ({
        ...m,
        _linkedTasksTitle: m.taskMaterials?.[0]?.task?.title ?? null,
        tags: typeof m.tags === "string" ? JSON.parse(m.tags) : m.tags,
      }));

      return NextResponse.json({ success: true, data: mapped });
    }

    // Фильтр по шаблонам/готовым материалам
    if (isTemplate !== null) {
      where.isTemplate = isTemplate === "true";
    }

    // Фильтр по типу
    if (type && Object.values(MaterialType).includes(type as MaterialType)) {
      where.type = type;
    }

    // Поиск по названию и описанию
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ];
    }

    // Основная выборка — теперь с include taskMaterials->task
    const materials = await prisma.material.findMany({
      where,
      include: {
        taskMaterials: {
          include: {
            task: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // Фильтр по тегам (JSON поле)
    let filteredMaterials = materials;
    if (tags) {
      const searchTags = tags.split(",").map(tag => tag.trim().toLowerCase());
      filteredMaterials = materials.filter(material => {
        try {
          const materialTags =
            typeof material.tags === "string"
              ? JSON.parse(material.tags)
              : material.tags;
          return searchTags.some(searchTag =>
            materialTags.some((tag: string) =>
              tag.toLowerCase().includes(searchTag)
            )
          );
        } catch {
          return false;
        }
      });
    }

    // Добавляем _linkedTasksTitle и парсим теги в итог
    const mapped = filteredMaterials.map(m => ({
      ...m,
      _linkedTasksTitle: m.taskMaterials?.[0]?.task?.title ?? null,
      tags: typeof m.tags === "string" ? JSON.parse(m.tags) : m.tags,
    }));

    return NextResponse.json({
      success: true,
      data: mapped,
      message: "Материалы получены успешно",
    });
  } catch (error) {
    console.error("Ошибка при получении материалов:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Ошибка при получении материалов",
      },
      { status: 500 }
    );
  }
}

// POST /api/materials - создать новый материал
export async function POST(
  request: NextRequest
): Promise<NextResponse<ApiResponse<Material>>> {
  try {
    const body = await request.json();
    const {
      name,
      type,
      content,
      description,
      tags = [],
      isTemplate = false,
      createdBy,
      taskId,
    } = body;

    if (!name || !type || !content || !createdBy) {
      return NextResponse.json(
        {
          success: false,
          error: "Обязательные поля: name, type, content, createdBy",
        },
        { status: 400 }
      );
    }

    // Проверяем валидность типа
    if (!Object.values(MaterialType).includes(type)) {
      return NextResponse.json(
        {
          success: false,
          error: "Недопустимый тип материала",
        },
        { status: 400 }
      );
    }

    // Проверяем, что создатель существует
    const creator = await prisma.user.findUnique({
      where: { id: createdBy },
    });

    if (!creator) {
      return NextResponse.json(
        {
          success: false,
          error: "Создатель материала не найден",
        },
        { status: 404 }
      );
    }

    // 🔄 УЛУЧШЕННОЕ КОПИРОВАНИЕ ТЕГ ИЗ ЗАДАЧИ
    let finalTags = Array.isArray(tags) ? tags : [];

    if (taskId) {
      const task = await prisma.task.findUnique({
        where: { id: taskId },
        select: { tags: true },
      });

      if (task && task.tags) {
        try {
          let taskTags: string[] = [];

          // Парсим теги задачи
          if (typeof task.tags === "string") {
            taskTags = JSON.parse(task.tags);
          } else if (Array.isArray(task.tags)) {
            taskTags = task.tags;
          }

          // Фильтруем только валидные строковые теги
          taskTags = taskTags.filter(
            tag => typeof tag === "string" && tag.trim().length > 0
          );

          // Объединяем теги материала и теги задачи (убираем дубликаты)
          const mergedTags = [...new Set([...finalTags, ...taskTags])];
          finalTags = mergedTags;

          console.log(`Скопированы теги из задачи ${taskId}:`, taskTags);
        } catch (error) {
          console.error("Ошибка при копировании тегов из задачи:", error);
          // В случае ошибки используем исходные теги
          finalTags = tags;
        }
      }
    }

    const newMaterial = await prisma.material.create({
      data: {
        name,
        type,
        content,
        description: description || null,
        tags: JSON.stringify(finalTags),
        isTemplate,
        createdBy,
      },
    });

    // Создаем связь с задачей если указана
    if (taskId) {
      await prisma.taskMaterial.create({
        data: {
          taskId,
          materialId: newMaterial.id,
          createdAt: new Date(),
        },
      });
    }

    return NextResponse.json(
      {
        success: true,
        data: newMaterial,
        message: "Материал создан успешно",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Ошибка при создании материала:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Ошибка при создании материала",
      },
      { status: 500 }
    );
  }
}

// DELETE /api/materials - удалить материал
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
        {
          success: false,
          error: "Материал не найден",
        },
        { status: 404 }
      );
    }

    // 1) удаляем связи task_materials
    await prisma.taskMaterial.deleteMany({ where: { materialId: id } });

    // 2) удаляем физический файл, если это FILE и content указывает на /uploads/
    try {
      if (material.type === MaterialType.FILE || material.type === "FILE") {
        if (material.content && material.content.startsWith("/uploads/")) {
          const fp = path.join(
            process.cwd(),
            "public",
            material.content.replace(/^\//, "")
          );
          if (fs.existsSync(fp)) {
            fs.unlinkSync(fp);
          }
        }
      }
    } catch (err) {
      console.warn("Не удалось удалить файл на диске:", err);
      // не прерываем основной поток — удаляем запись в БД далее
    }

    // 3) удаляем запись материала
    await prisma.material.delete({
      where: { id },
    });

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
