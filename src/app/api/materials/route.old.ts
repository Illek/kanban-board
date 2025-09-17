import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ApiResponse } from '@/types';
import { Material as PrismaMaterial, MaterialType } from '@prisma/client';

type Material = PrismaMaterial;

// GET /api/materials - получить материалы
export async function GET(request: NextRequest): Promise<NextResponse<ApiResponse<Material[]>>> {
  try {
    const { searchParams } = new URL(request.url);
    const isTemplate = searchParams.get('isTemplate');
    const type = searchParams.get('type');
    const tags = searchParams.get('tags');
    const search = searchParams.get('search');

    let where: any = {};

    // Фильтр по шаблонам/готовым материалам
    if (isTemplate !== null) {
      where.isTemplate = isTemplate === 'true';
    }

    // Фильтр по типу
    if (type && Object.values(MaterialType).includes(type as MaterialType)) {
      where.type = type;
    }

    // Поиск по названию и описанию
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } }
      ];
    }

    const materials = await prisma.material.findMany({
      where,
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Фильтр по тегам (JSON поле)
    let filteredMaterials = materials;
    if (tags) {
      const searchTags = tags.split(',').map(tag => tag.trim().toLowerCase());
      filteredMaterials = materials.filter(material => {
        try {
          const materialTags = JSON.parse(material.tags);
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

    return NextResponse.json({
      success: true,
      data: filteredMaterials,
      message: 'Материалы получены успешно'
    });
  } catch (error) {
    console.error('Ошибка при получении материалов:', error);
    return NextResponse.json({
      success: false,
      error: 'Ошибка при получении материалов'
    }, { status: 500 });
  }
}

// POST /api/materials - создать новый материал
export async function POST(request: NextRequest): Promise<NextResponse<ApiResponse<Material>>> {
  try {
    const body = await request.json();
    const { 
      name, 
      type, 
      content, 
      description, 
      tags = [],
      isTemplate = false,
      createdBy
    } = body;

    if (!name || !type || !content || !createdBy) {
      return NextResponse.json({
        success: false,
        error: 'Обязательные поля: name, type, content, createdBy'
      }, { status: 400 });
    }

    // Проверяем валидность типа
    if (!Object.values(MaterialType).includes(type)) {
      return NextResponse.json({
        success: false,
        error: 'Недопустимый тип материала'
      }, { status: 400 });
    }

    // Проверяем, что создатель существует
    const creator = await prisma.user.findUnique({
      where: { id: createdBy }
    });

    if (!creator) {
      return NextResponse.json({
        success: false,
        error: 'Создатель материала не найден'
      }, { status: 404 });
    }

    const newMaterial = await prisma.material.create({
      data: {
        name,
        type,
        content,
        description: description || null,
        tags: JSON.stringify(tags),
        isTemplate,
        createdBy
      }
    });

    return NextResponse.json({
      success: true,
      data: newMaterial,
      message: 'Материал создан успешно'
    }, { status: 201 });
  } catch (error) {
    console.error('Ошибка при создании материала:', error);
    return NextResponse.json({
      success: false,
      error: 'Ошибка при создании материала'
    }, { status: 500 });
  }
}

    // Фильтр по типу
    if (type) {
      filteredMaterials = filteredMaterials.filter(material => material.type === type);
    }

    // Фильтр по тегам
    if (tags) {
      const tagArray = tags.split(',');
      filteredMaterials = filteredMaterials.filter(material =>
        tagArray.some(tag => material.tags.includes(tag.trim()))
      );
    }

    // Поиск по названию и описанию
    if (search) {
      const searchLower = search.toLowerCase();
      filteredMaterials = filteredMaterials.filter(material =>
        material.name.toLowerCase().includes(searchLower) ||
        material.description?.toLowerCase().includes(searchLower)
      );
    }

    // Сортировка по дате создания (новые сначала)
    filteredMaterials.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    return NextResponse.json({
      success: true,
      data: filteredMaterials,
      message: 'Материалы получены успешно'
    });
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: 'Ошибка при получении материалов'
    }, { status: 500 });
  }
}

// POST /api/materials - создать новый материал
export async function POST(request: NextRequest): Promise<NextResponse<ApiResponse<Material>>> {
  try {
    const body = await request.json();
    const { 
      name, 
      type, 
      content, 
      description, 
      tags = [], 
      isTemplate = false, 
      createdBy 
    } = body;

    if (!name || !type || !content || !createdBy) {
      return NextResponse.json({
        success: false,
        error: 'Обязательные поля: name, type, content, createdBy'
      }, { status: 400 });
    }

    // Проверка валидности типа
    if (!Object.values(MaterialType).includes(type)) {
      return NextResponse.json({
        success: false,
        error: 'Неверный тип материала'
      }, { status: 400 });
    }

    const newMaterial: Material = {
      id: (materials.length + 1).toString(),
      name,
      type,
      content,
      description,
      tags: Array.isArray(tags) ? tags : [],
      isTemplate,
      createdBy,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    materials.push(newMaterial);

    return NextResponse.json({
      success: true,
      data: newMaterial,
      message: 'Материал создан успешно'
    }, { status: 201 });
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: 'Ошибка при создании материала'
    }, { status: 500 });
  }
}

// DELETE /api/materials - удалить материал
export async function DELETE(request: NextRequest): Promise<NextResponse<ApiResponse<null>>> {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({
        success: false,
        error: 'Необходимо указать ID материала'
      }, { status: 400 });
    }

    const materialIndex = materials.findIndex(m => m.id === id);
    
    if (materialIndex === -1) {
      return NextResponse.json({
        success: false,
        error: 'Материал не найден'
      }, { status: 404 });
    }

    materials.splice(materialIndex, 1);

    return NextResponse.json({
      success: true,
      data: null,
      message: 'Материал удален успешно'
    });
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: 'Ошибка при удалении материала'
    }, { status: 500 });
  }
}