// src/hooks/useTaskChat.ts
"use client";
import { useEffect, useRef, useState } from "react";
import { fetchChatHistory, postChatMessage } from "@/lib/chat"; // Обновленный импорт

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
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);

    fetchChatHistory(taskId)
      .then(data => {
        if (!mounted) return;
        setMessages(data || []);
      })
      .catch(e => {
        console.error("Failed to load chat history", e);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    const wsUrl = `${protocol}://${
      window.location.host
    }/api/chat/socket?taskId=${encodeURIComponent(taskId)}`; // Обновленный URL

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.addEventListener("open", () => {
      console.log("WebSocket connected");
      setIsConnected(true);
    });

    ws.addEventListener("message", ev => {
      try {
        const data = JSON.parse(ev.data);
        if (data?.type === "new_message" && data.payload) {
          setMessages(s => [...s, data.payload]);
        }
      } catch (e) {
        console.error("WebSocket message parse error:", e);
      }
    });

    ws.addEventListener("close", () => {
      console.log("WebSocket disconnected");
      setIsConnected(false);
      wsRef.current = null;
    });

    ws.addEventListener("error", error => {
      console.error("WebSocket error:", error);
      setIsConnected(false);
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
      const msg = await postChatMessage(taskId, payload);
      return msg;
    } finally {
      setSending(false);
    }
  };

  return { messages, loading, sending, sendMessage, isConnected };
}
