// src/app/api/permissions/route.ts
import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const userId = url.searchParams.get("userId");
    const boardId = url.searchParams.get("boardId");

    if (userId && boardId) {
      // composite unique defined in Prisma: @@unique([userId, boardId])
      // try findUnique via composite key:
      const permission = await prisma.permission.findUnique({
        where: {
          userId_boardId: { userId, boardId } as any, // prisma generated composite key
        },
      });

      if (permission) {
        return NextResponse.json({ success: true, data: permission });
      } else {
        // default — все false
        return NextResponse.json({
          success: true,
          data: {
            userId,
            boardId,
            canView: false,
            canEdit: false,
            canDelete: false,
            canManageUsers: false,
            canCreateTasks: false,
            canEditOwnTasks: false,
            canDeleteTasks: false,
          },
        });
      }
    }

    // Если userId/boardId не переданы — возвращаем список системных прав (существующая логика).
    const systemPermissions = await prisma.systemPermission.findMany({
      select: {
        key: true,
        description: true,
      },
    });

    if (systemPermissions && systemPermissions.length > 0) {
      return NextResponse.json({ success: true, data: systemPermissions });
    }

    const defaultPermissions = [
      "task.create",
      "task.view",
      "task.delete",
      "board.create",
      "board.delete",
      "column.create",
      "column.delete",
      "task.edit",
      "task.assign",
    ];

    return NextResponse.json({
      success: true,
      data: defaultPermissions,
    });
  } finally {
    await prisma.$disconnect();
  }
}
