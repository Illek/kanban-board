// src/app/api/users/[id]/roles/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdmin, hasPermission } from "@/lib/permissionController";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const body = await req.json().catch(() => ({}));

  const actor =
    body.actorId ||
    (req.headers && (req.headers as any).get("x-user-id")) ||
    null;

  if (!actor) {
    return NextResponse.json(
      { success: false, error: "actorId required" },
      { status: 400 }
    );
  }

  // Проверка, является ли пользователь админом ИЛИ имеет глобальное право user.manage
  const allowed =
    (await isAdmin(actor)) || (await hasPermission(actor, null, "user.manage"));

  if (!allowed) {
    return NextResponse.json(
      { success: false, error: "Нет прав" },
      { status: 403 }
    );
  }

  const { id: userId } = await params; // Используем уже полученное тело, если оно есть, иначе снова вызываем req.json() // (хотя в реальном коде лучше избежать повторного вызова req.json()) // Здесь мы полагаемся на body, полученный выше.
  const roleIds: string[] = Array.isArray(body.roleIds) ? body.roleIds : []; // Удаляем старые назначения

  await prisma.userRoleAssignment.deleteMany({ where: { userId } });

  if (roleIds.length > 0) {
    const data = roleIds.map(roleId => ({ userId, roleId })); // createMany (итого: несколько записей)
    await prisma.userRoleAssignment.createMany({ data });
  }

  const userRoles = await prisma.userRoleAssignment.findMany({
    where: { userId },
    include: { role: true },
  });

  return NextResponse.json({ success: true, data: userRoles });
}
