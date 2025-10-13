// src/app/api/roles/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const roles = await prisma.role.findMany({
      include: {
        // выдаём связь RolePermission и вложенные SystemPermission
        permissions: { include: { permission: true } },
      },
      orderBy: { name: "asc" },
    });
    return NextResponse.json({ success: true, data: roles });
  } catch (err) {
    console.error("GET /api/roles error", err);
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const { name, description } = await req.json();
    if (!name)
      return NextResponse.json(
        { success: false, error: "Name required" },
        { status: 400 }
      );

    const role = await prisma.role.create({
      data: { name, description: description ?? null },
    });
    return NextResponse.json({ success: true, data: role });
  } catch (err) {
    console.error("POST /api/roles error", err);
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
