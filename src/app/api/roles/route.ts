import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissionController";

export async function GET() {
  try {
    const roles = await prisma.role.findMany({
      include: {
        permissions: { include: { permission: true } },
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ success: true, data: roles });
  } catch (err) {
    console.error("GET /api/roles error:", err);
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, description } = body ?? {};
    const actorId =
      req.headers.get("x-user-id") ||
      body.actorId ||
      new URL(req.url).searchParams.get("actorId") ||
      null;

    if (!actorId) {
      return NextResponse.json(
        { success: false, error: "actorId required" },
        { status: 400 }
      );
    }

    const canCreate = await hasPermission(actorId, null, "role.create");
    if (!canCreate) {
      return NextResponse.json(
        { success: false, error: "Нет прав на создание ролей" },
        { status: 403 }
      );
    }

    if (!name) {
      return NextResponse.json(
        { success: false, error: "Name required" },
        { status: 400 }
      );
    }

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
