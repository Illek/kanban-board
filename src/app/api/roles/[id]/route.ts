// src/app/api/roles/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const role = await prisma.role.findUnique({
      where: { id: params.id },
      include: { permissions: { include: { permission: true } } },
    });
    if (!role)
      return NextResponse.json(
        { success: false, error: "Role not found" },
        { status: 404 }
      );
    return NextResponse.json({ success: true, data: role });
  } catch (err) {
    console.error("GET /api/roles/[id] error", err);
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const roleId = params.id;
    const body = await req.json();
    const { permissionId, enabled } = body as {
      permissionId?: string;
      enabled?: boolean;
    };

    if (!permissionId)
      return NextResponse.json(
        { success: false, error: "permissionId required" },
        { status: 400 }
      );

    if (enabled) {
      // добавить связь (skipDuplicates)
      await prisma.rolePermission.createMany({
        data: [{ roleId, permissionId }],
        skipDuplicates: true,
      });
    } else {
      // удалить связь
      await prisma.rolePermission.deleteMany({
        where: { roleId, permissionId },
      });
    }

    const role = await prisma.role.findUnique({
      where: { id: roleId },
      include: { permissions: { include: { permission: true } } },
    });

    return NextResponse.json({ success: true, data: role });
  } catch (err) {
    console.error("PATCH /api/roles/[id] error", err);
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await prisma.role.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/roles/[id] error", err);
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
