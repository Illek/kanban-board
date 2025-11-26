import { NextApiRequest, NextApiResponse } from "next";
import { WebSocketServer } from "ws";

export const config = {
  api: {
    bodyParser: false,
  },
};

// Attach a singleton WebSocket server to the underlying HTTP server.
// It stores a Map<string, Set<WebSocket>> at globalThis.__wsRooms keyed by taskId.

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  // If server already has a ws server, return quickly.
  // The client will just open the connection and the ws server handles upgrades.
  // Ensure we only create the server once.
  const anyRes: any = res;
  if (!anyRes.socket.server.wss) {
    const wss = new WebSocketServer({ noServer: true });

    // Map of taskId -> Set<WebSocket>
    const rooms = new Map<string, Set<any>>();
    // Expose globally so other server code can broadcast
    (global as any).__wsRooms = rooms;

    // Upgrade handling: attach to the HTTP server upgrade event
    anyRes.socket.server.on("upgrade", (request: any, socket: any, head: any) => {
      const url = new URL(request.url, `http://${request.headers.host}`);
      const taskId = url.searchParams.get("taskId") || "global";

      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit("connection", ws, request, taskId);
      });
    });

    wss.on("connection", (ws: any, request: any, taskId: string) => {
      // add to room
      let set = rooms.get(taskId);
      if (!set) {
        set = new Set();
        rooms.set(taskId, set);
      }
      set.add(ws);

      ws.on("message", (raw: any) => {
        // optional: handle client-originated messages sent over WS if desired
        try {
          const message = JSON.parse(raw.toString());
          // simple echo / broadcast within room if client sends {type:"message", payload:...}
          if (message?.type === "message") {
            const payload = message.payload;
            const clients = rooms.get(taskId) || new Set();
            for (const client of clients) {
              if (client.readyState === client.OPEN) {
                client.send(JSON.stringify(payload));
              }
            }
          }
        } catch (e) {
          // ignore parse errors
        }
      });

      ws.on("close", () => {
        set?.delete(ws);
        if (set && set.size === 0) rooms.delete(taskId);
      });
    });

    anyRes.socket.server.wss = wss;
    anyRes.socket.server.wssRooms = rooms;
    // also set global for convenience
    (global as any).__wsRooms = rooms;
    console.log("✅ WebSocket server initialized");
  }

  // We don't send a response body because upgrade happens separately.
  res.status(200).end();
}
