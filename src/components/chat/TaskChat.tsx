// src/components/chat/TaskChat.tsx
"use client";
import React, { useEffect, useRef, useState } from "react";
import { ChatBubbleLeftEllipsisIcon } from "@heroicons/react/24/outline";

type Message = {
  id: string;
  taskId?: string;
  userId?: string | null;
  content: string;
  createdAt: string;
  role?: string;
  user?: {
    id: string;
    name?: string;
    email?: string;
    avatar?: string;
  } | null;
};

export const TaskChat: React.FC<{ taskId: string }> = ({ taskId }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [value, setValue] = useState("");
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    (async () => {
      try {
        const res = await fetch(`/api/chat/${encodeURIComponent(taskId)}`);
        if (!res.ok) throw new Error("Failed to load chat");
        const json = await res.json();
        if (mounted) setMessages(json?.data || []);
      } catch (e) {
        console.warn("Chat load error", e);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [taskId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const send = async () => {
    if (!value.trim() || sending) return;
    setSending(true);
    try {
      const payload = { userId: null, role: "user", content: value.trim() };
      const res = await fetch(`/api/chat/${encodeURIComponent(taskId)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        console.warn("Send failed", await res.text());
      } else {
        const json = await res.json();
        const msg: Message = json?.data;
        // append message if returned
        if (msg) setMessages(s => [...s, msg]);
      }
      setValue("");
    } catch (e) {
      console.error("Send error", e);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col h-full border rounded p-2 bg-white">
      <div className="text-sm font-semibold mb-2">Чат</div>

      <div className="flex-1 overflow-auto space-y-3 mb-3 px-1">
        {loading && <div className="text-xs text-gray-400">Загрузка...</div>}
        {!loading && messages.length === 0 && (
          <div className="text-xs text-gray-400">Пока нет сообщений</div>
        )}

        {messages.map(m => (
          <div
            key={m.id}
            className={`max-w-[85%] p-2 rounded ${
              m.userId
                ? "bg-gray-100 text-gray-900"
                : "bg-blue-100 text-gray-600"
            } `}
          >
            <div className="text-[12px] text-gray-900 mb-1">
              {m.role === "assistant"
                ? "System"
                : m.user?.name || m.user?.email || "Unknown"}
            </div>

            <div className="text-sm whitespace-pre-wrap">{m.content}</div>
            <div className="text-[10px] text-gray-400 mt-1 text-right">
              {new Date(m.createdAt).toLocaleString()}
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <div className="flex items-center gap-2">
        <input
          className="flex-1 border rounded-lg px-2 py-1 text-sm focus-visible-custom"
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={e => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          placeholder="Написать сообщение..."
          disabled={sending}
        />
        <button
          className="px-3 py-1 bg-blue-600 text-white rounded-lg w-25 h-15 disabled:opacity-50 text-sm"
          onClick={send}
          disabled={sending || !value.trim()}
        >
          {sending ? "..." : <ChatBubbleLeftEllipsisIcon className="w-5 h-5" />}
        </button>
      </div>
    </div>
  );
};
