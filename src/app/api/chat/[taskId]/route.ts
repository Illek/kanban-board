// src/app/api/chat/[taskId]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET -> get history
export async function GET(request: Request, context: { params: any }) {
  try {
    const { taskId } = await context.params;

    if (!taskId || typeof taskId !== "string") {
      return NextResponse.json(
        { success: false, error: "Invalid taskId parameter" },
        { status: 400 }
      );
    }

    const messages = await prisma.message.findMany({
      where: { taskId },
      orderBy: { createdAt: "asc" },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            // email: true,
          },
        },
      },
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

// POST -> create message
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
    const { userId, content } = body;

    if (!content || typeof content !== "string") {
      return NextResponse.json(
        { success: false, error: "Field 'content' is required" },
        { status: 400 }
      );
    }

    const message = await prisma.message.create({
      data: {
        taskId,
        userId: userId || null,
        content,
        role: body.role || "user",
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    // WebSocket broadcast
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
