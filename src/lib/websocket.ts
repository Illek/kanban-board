// lib/websocket.ts
import { Server } from "socket.io";

let io: Server;

export function initWebSocketServer() {
  if (io) return io;

  io = new Server({
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  const rooms = new Map<string, Set<string>>();

  io.on("connection", socket => {
    console.log("Client connected:", socket.id);

    socket.on("join-room", (taskId: string) => {
      socket.join(taskId);
      if (!rooms.has(taskId)) {
        rooms.set(taskId, new Set());
      }
      rooms.get(taskId)!.add(socket.id);
      console.log(`Socket ${socket.id} joined room ${taskId}`);
    });

    socket.on("send-message", (data: { taskId: string; message: any }) => {
      // Broadcast to all in the room except sender
      socket.to(data.taskId).emit("new-message", data.message);
    });

    socket.on("disconnect", () => {
      console.log("Client disconnected:", socket.id);
      // Remove from all rooms
      rooms.forEach((sockets, taskId) => {
        if (sockets.has(socket.id)) {
          sockets.delete(socket.id);
          if (sockets.size === 0) {
            rooms.delete(taskId);
          }
        }
      });
    });
  });

  (global as any).io = io;
  return io;
}
