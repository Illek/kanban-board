// src\app\api\users\[id]\boards\route.ts

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { extractUserIdFromReq } from "@/lib/auth";
import { hasPermission } from "@/lib/permissionController";

/**
 * POST: body { boardId: string, grant: boolean }
 * actorId from header/body required (must have user.manage)
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const body = await req.json().catch(() => ({}));
  const actor =
    extractUserIdFromReq(req, body) ||
    req.headers.get("x-user-id") ||
    body.actorId ||
    null;
  if (!actor)
    return NextResponse.json(
      { success: false, error: "actorId required" },
      { status: 400 }
    );

  const allowed =
    (await hasPermission(actor, null, "user.manage")) || (await isAdmin(actor));
  if (!allowed)
    return NextResponse.json(
      { success: false, error: "Нет прав" },
      { status: 403 }
    );

  const { id: userId } = await params;
  const { boardId, grant } = body;
  if (!boardId)
    return NextResponse.json(
      { success: false, error: "boardId required" },
      { status: 400 }
    );

  // upsert permission row for this user+board
  const existing = await prisma.permission
    .findUnique({ where: { userId_boardId: { userId, boardId } } })
    .catch(() => null);
  if (grant) {
    if (!existing) {
      const p = await prisma.permission.create({
        data: {
          userId,
          boardId,
          // defaults: provide safe defaults (view = true for granted)
          canView: true,
          canEdit: false,
          canDelete: false,
          canCreate: false,
          canCreateTasks: false,
        },
      });
      return NextResponse.json({ success: true, data: p });
    } else {
      // already exists, nothing to do (or adjust defaults)
      return NextResponse.json({ success: true, data: existing });
    }
  } else {
    // revoke: delete permission row
    await prisma.permission
      .deleteMany({ where: { userId, boardId } })
      .catch(() => {});
    return NextResponse.json({ success: true, data: null });
  }
}
