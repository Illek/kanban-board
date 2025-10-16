// src/app/api/permissions/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getEffectivePermissions } from "@/lib/permissionController";

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const userId =
      url.searchParams.get("userId") ||
      request.headers.get("x-user-id") ||
      undefined;
    const boardId = url.searchParams.get("boardId");

    if (!userId) {
      return NextResponse.json(
        { success: false, error: "userId required" },
        { status: 400 }
      );
    }

    const perms = await getEffectivePermissions(userId, boardId || undefined);
    return NextResponse.json({ success: true, data: perms });
  } catch (e) {
    console.error("GET /api/permissions error:", e);
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
