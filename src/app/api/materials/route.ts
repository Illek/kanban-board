// src/app/api/materials/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiResponse } from "@/types";
import { Material as PrismaMaterial, MaterialType } from "@prisma/client";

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

    // --- Если пришёл taskId: возвращаем материалы, связанные с задачей ---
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

    // --- Фильтр по шаблонам/готовым материалам ---
    if (isTemplate !== null) {
      where.isTemplate = isTemplate === "true";
    }

    // --- Фильтр по типу ---
    if (type && Object.values(MaterialType).includes(type as MaterialType)) {
      where.type = type;
    }

    // --- Поиск по названию и описанию ---
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ];
    }

    // --- Основная выборка материалов ---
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

    // --- Фильтр по тегам (JSON поле) ---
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

    // --- Добавляем название связанной задачи в результирующий объект ---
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

    const newMaterial = await prisma.material.create({
      data: {
        name,
        type,
        content,
        description: description || null,
        tags: JSON.stringify(tags),
        isTemplate,
        createdBy,
      },
    });

    const taskId = body?.taskId;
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
