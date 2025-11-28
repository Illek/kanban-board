// src/app/api/chat/socket/route.ts
import { NextRequest } from "next/server";

// Глобальная карта для хранения подключений
const rooms = new Map<string, Set<WebSocket>>();

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const taskId = searchParams.get("taskId");

  if (!taskId) {
    return new Response("Task ID required", { status: 400 });
  }

  if (request.headers.get("upgrade") !== "websocket") {
    return new Response("Expected websocket", { status: 426 });
  }

  // Для Next.js App Router нужно использовать глобальный WebSocket сервер
  const { socket, response } = (global as any).Deno
    ? await (global as any).Deno.upgradeWebSocket(request)
    : { socket: null, response: null };

  if (!socket) {
    return new Response("WebSocket not supported", { status: 500 });
  }

  // Добавляем WebSocket в комнату
  if (!rooms.has(taskId)) {
    rooms.set(taskId, new Set());
  }
  const room = rooms.get(taskId)!;
  room.add(socket);

  socket.onopen = () => {
    console.log(`WebSocket connected for task ${taskId}`);
  };

  socket.onmessage = (event: any) => {
    try {
      const data = JSON.parse(event.data);
      if (data.type === "ping") {
        socket.send(JSON.stringify({ type: "pong" }));
      }
    } catch (e) {
      console.error("WebSocket message error:", e);
    }
  };

  socket.onclose = () => {
    room.delete(socket);
    if (room.size === 0) {
      rooms.delete(taskId);
    }
    console.log(`WebSocket disconnected for task ${taskId}`);
  };

  socket.onerror = (error: any) => {
    console.error("WebSocket error:", error);
  };

  // Сохраняем rooms в глобальной области для доступа из API роутов
  (global as any).__wsRooms = rooms;

  return response;
}
