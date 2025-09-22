// src/app/api/roles/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const roles = await prisma.role.findMany({ orderBy: { name: "asc" } });
  return NextResponse.json({ success: true, data: roles });
}

export async function POST(req: Request) {
  const body = await req.json();
  const { name, description, permissions, canAssign } = body;

  if (!name)
    return NextResponse.json(
      { success: false, error: "Name required" },
      { status: 400 }
    );

  const role = await prisma.role.create({
    data: {
      name,
      description: description ?? null,
      permissions: permissions ?? {},
      canAssign: canAssign ?? null,
    },
  });

  return NextResponse.json({ success: true, data: role });
}
