// src/hooks/useTaskChat.ts
"use client";
import { useEffect, useRef, useState } from "react";
import { fetchChatHistory, postChatMessage } from "@/lib/api/chat";

export type ChatMessageType = {
  id: string;
  taskId: string;
  userId: string;
  content: string;
  createdAt: string;
};

export function useTaskChat(taskId: string) {
  const [messages, setMessages] = useState<ChatMessageType[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    fetchChatHistory(taskId)
      .then((data) => {
        if (!mounted) return;
        setMessages(data || []);
      })
      .catch((e) => {
        console.error("Failed to load chat history", e);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    const wsUrl = `${protocol}://${window.location.host}/api/socket?taskId=${encodeURIComponent(
      taskId
    )}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.addEventListener("open", () => {
      // optionally notify server with a join event
      // ws.send(JSON.stringify({ type: "join", payload: { taskId } }));
    });

    ws.addEventListener("message", (ev) => {
      try {
        const data = JSON.parse(ev.data);
        // server sends { type: 'new_message', payload: message } or raw message payload
        if (data?.type === "new_message" && data.payload) {
          setMessages((s) => [...s, data.payload]);
        } else if (data?.type === "message" && data.payload) {
          setMessages((s) => [...s, data.payload]);
        } else if (data?.id) {
          // maybe server sent raw message
          setMessages((s) => [...s, data]);
        }
      } catch (e) {
        // ignore
      }
    });

    ws.addEventListener("close", () => {
      wsRef.current = null;
    });

    return () => {
      mounted = false;
      ws.close();
      wsRef.current = null;
    };
  }, [taskId]);

  const sendMessage = async (payload: { userId: string; content: string }) => {
    setSending(true);
    try {
      // POST to server (server will persist and broadcast)
      const msg = await postChatMessage(taskId, payload);
      // optimistic UI already will get real message via WS broadcast; to keep UX snappy append once:
      setMessages((s) => [...s, msg]);
      return msg;
    } finally {
      setSending(false);
    }
  };

  return { messages, loading, sending, sendMessage };
}
