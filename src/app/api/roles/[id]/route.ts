// src/app/api/roles/[id]/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  const role = await prisma.role.findUnique({ where: { id: params.id } });
  if (!role)
    return NextResponse.json(
      { success: false, error: "Not found" },
      { status: 404 }
    );
  return NextResponse.json({ success: true, data: role });
}

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const body = await req.json();
  const updates: any = {};
  if (body.name !== undefined) updates.name = body.name;
  if (body.description !== undefined) updates.description = body.description;
  if (body.permissions !== undefined) updates.permissions = body.permissions;
  if (body.canAssign !== undefined) updates.canAssign = body.canAssign;

  const role = await prisma.role.update({
    where: { id: params.id },
    data: updates,
  });

  return NextResponse.json({ success: true, data: role });
}

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  await prisma.role.delete({ where: { id: params.id } });
  return NextResponse.json({ success: true });
}
