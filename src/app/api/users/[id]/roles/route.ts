// src/app/api/users/[id]/roles/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: userId } = await params;
  const body = await req.json();
  const roleIds: string[] = Array.isArray(body.roleIds) ? body.roleIds : [];

  // Удаляем старые назначения
  await prisma.userRoleAssignment.deleteMany({ where: { userId } });

  if (roleIds.length > 0) {
    const data = roleIds.map(roleId => ({ userId, roleId }));
    // createMany (итого: несколько записей)
    await prisma.userRoleAssignment.createMany({ data });
  }

  const userRoles = await prisma.userRoleAssignment.findMany({
    where: { userId },
    include: { role: true },
  });

  return NextResponse.json({ success: true, data: userRoles });
}
