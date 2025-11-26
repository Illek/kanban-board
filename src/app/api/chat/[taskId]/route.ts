// src/app/api/chat/[taskId]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET  -> history
// POST -> create message (body: { userId, content })
export async function GET(request: Request, context: { params: any }) {
  try {
    const { taskId } = await context.params;

    if (!taskId || typeof taskId !== "string") {
      return NextResponse.json(
        { success: false, error: "Invalid taskId parameter" },
        { status: 400 }
      );
    }

    if (
      !prisma ||
      !(prisma as any).message ||
      typeof (prisma as any).message.findMany !== "function"
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            'Prisma model "Message" not found. Add the Message model to prisma/schema.prisma and run migrations (npx prisma migrate dev).',
        },
        { status: 500 }
      );
    }

    const messages = await (prisma as any).message.findMany({
      where: { taskId },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({ success: true, data: messages });
  } catch (e: any) {
    console.error("GET /api/chat/[taskId] error:", e);
    return NextResponse.json(
      { success: false, error: e?.message || "Failed to load messages" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request, context: { params: any }) {
  try {
    const { taskId } = await context.params;

    if (!taskId || typeof taskId !== "string") {
      return NextResponse.json(
        { success: false, error: "Invalid taskId parameter" },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { userId, content } = body || {};

    if (!content || typeof content !== "string") {
      return NextResponse.json(
        { success: false, error: "Field 'content' is required" },
        { status: 400 }
      );
    }

    if (
      !prisma ||
      !(prisma as any).message ||
      typeof (prisma as any).message.create !== "function"
    ) {
      return NextResponse.json(
        {
          success: false,
          error:
            'Prisma model "Message" not found. Add the Message model to prisma/schema.prisma and run migrations (npx prisma migrate dev).',
        },
        { status: 500 }
      );
    }

    const message = await (prisma as any).message.create({
      data: {
        taskId,
        userId: userId || null,
        content,
      },
    });

    try {
      const rooms = (global as any).__wsRooms as
        | Map<string, Set<any>>
        | undefined;
      if (rooms) {
        const clients = rooms.get(taskId) || new Set();
        const payload = JSON.stringify({
          type: "new_message",
          payload: message,
        });
        for (const ws of clients) {
          if (ws.readyState === ws.OPEN) {
            ws.send(payload);
          }
        }
      }
    } catch (e) {
      console.warn("WebSocket broadcast failed", e);
    }

    return NextResponse.json({ success: true, data: message });
  } catch (e: any) {
    console.error("POST /api/chat/[taskId] error:", e);
    return NextResponse.json(
      { success: false, error: e?.message || "Failed to post message" },
      { status: 500 }
    );
  }
}
