// src/app/api/roles/[id]/route.ts (ПРИМЕР)
import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: roleId } = await params;
  const { permissionKey, enabled } = await req.json();

  if (!permissionKey || typeof enabled !== "boolean") {
    return NextResponse.json(
      { success: false, error: "Invalid request body" },
      { status: 400 }
    );
  }

  try {
    if (enabled) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionKey: {
            roleId: roleId,
            permissionKey: permissionKey,
          },
        },
        update: {},
        create: {
          roleId: roleId,
          permissionKey: permissionKey,
        },
      });
    } else {
      await prisma.rolePermission.delete({
        where: {
          roleId_permissionKey: {
            roleId: roleId,
            permissionKey: permissionKey,
          },
        },
      });
    }
    return NextResponse.json({
      success: true,
      message: "Permission toggled successfully",
    });
  } catch (error) {
    console.error("Failed to toggle permission:", error);
    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
