// src/components/chat/TaskChat.tsx

"use client";
import React, { useEffect, useRef, useState } from "react";
import { ChatBubbleLeftEllipsisIcon } from "@heroicons/react/24/outline";
import { useTranslation } from "react-i18next";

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
  const { t } = useTranslation("chat");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [value, setValue] = useState("");
  const [currentUser, setCurrentUser] = useState<any>(null);

  // POLLING: Состояние соединения (true = polling активен)
  const [isConnected, setIsConnected] = useState(false);

  const endRef = useRef<HTMLDivElement | null>(null);

  // POLLING: Set для отслеживания анимированных сообщений (явная типизация для TypeScript)
  const [animatedMessages, setAnimatedMessages] = useState<Set<string>>(
    new Set<string>()
  );

  // POLLING: Ref для хранения ID интервала polling
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // POLLING: Ref для хранения ID последнего полученного сообщения (оптимизация проверки новых сообщений)
  const lastMessageIdRef = useRef<string | null>(null);

  // Получаем текущего пользователя из localStorage
  useEffect(() => {
    const userStr = localStorage.getItem("currentUser");
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        setCurrentUser(user);
      } catch (e) {
        console.error("Failed to parse current user", e);
      }
    }
  }, []);

  // POLLING: Функция для загрузки новых сообщений с сервера
  const fetchNewMessages = async () => {
    try {
      const res = await fetch(`/api/chat/${encodeURIComponent(taskId)}`);
      if (!res.ok) return;
      const json = await res.json();
      const newMessages = json?.data || [];

      if (newMessages.length > 0) {
        const lastId = lastMessageIdRef.current;
        const hasNewMessages =
          !lastId || newMessages[newMessages.length - 1].id !== lastId;

        if (hasNewMessages) {
          setMessages(prev => {
            const existingIds = new Set(prev.map(m => m.id));
            const reallyNew = newMessages.filter(
              (m: Message) => !existingIds.has(m.id)
            );

            reallyNew.forEach((m: Message) => {
              setTimeout(() => animateMessage(m.id), 10);
            });

            return newMessages;
          });
          lastMessageIdRef.current = newMessages[newMessages.length - 1].id;
        }
      }

      setIsConnected(true);
    } catch (e) {
      console.warn("Polling error", e);
      setIsConnected(false);
    }
  };

  // POLLING: Запуск периодического опроса сервера каждые 2 секунды
  useEffect(() => {
    if (!taskId) return;

    pollingIntervalRef.current = setInterval(fetchNewMessages, 2000);
    setIsConnected(true);

    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
      setIsConnected(false);
    };
  }, [taskId]);

  // Загрузка истории сообщений
  useEffect(() => {
    let mounted = true;
    setLoading(true);

    (async () => {
      try {
        const res = await fetch(`/api/chat/${encodeURIComponent(taskId)}`);
        if (!res.ok) throw new Error("Failed to load chat");
        const json = await res.json();
        if (mounted) {
          setMessages(json?.data || []);
          setTimeout(() => {
            const initialIds = new Set<string>(
              (json?.data || []).map((m: Message) => m.id)
            );
            setAnimatedMessages(initialIds);
          }, 100);
        }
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

  // Автоскролл к новым сообщениям
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  // Функция для добавления анимации к новому сообщению
  const animateMessage = (messageId: string) => {
    setAnimatedMessages(prev => new Set(prev).add(messageId));
  };

  const send = async () => {
    if (!value.trim() || sending || !currentUser) return;
    setSending(true);

    try {
      const payload = {
        userId: currentUser.id,
        content: value.trim(),
      };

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
        if (msg) {
          setMessages(prev => [...prev, msg]);
          setTimeout(() => animateMessage(msg.id), 10);
          lastMessageIdRef.current = msg.id;
          setTimeout(fetchNewMessages, 100);
        }
      }
      setValue("");
    } catch (e) {
      console.error("Send error", e);
    } finally {
      setSending(false);
    }
  };

  // Определяем, является ли сообщение "своим"
  const isOwnMessage = (message: Message) => {
    return message.userId === currentUser?.id;
  };

  // Функция для получения имени автора
  const getAuthorName = (message: Message) => {
    if (message.role === "assistant") {
      return t("system");
    }
    return message.user?.name || t("unknown");
  };

  return (
    <div className="flex flex-col h-full border rounded-lg p-3 bg-white dark:border-gray-600 dark:bg-[#313947] shadow-sm">
      <div className="text-sm font-semibold mb-3 dark:text-gray-200 text-gray-700 flex items-center gap-2">
        {t("task_chat")}
        {/* POLLING: Индикатор соединения */}
        <div
          className={`w-2 h-2 rounded-full ${
            isConnected ? "bg-green-500" : "bg-red-500"
          }`}
          title={isConnected ? t("connected") : t("disconnected")}
        />
      </div>

      <div className="flex-1 overflow-auto space-y-2 mb-3 px-1 chat-container">
        {loading && (
          <div className="text-xs text-gray-400 text-center py-4">
            {t("loading")}
          </div>
        )}

        {!loading && messages.length === 0 && (
          <div className="text-xs text-gray-400 text-center py-8">
            {t("no_messages")}
          </div>
        )}

        {messages.map(m => {
          const ownMessage = isOwnMessage(m);
          const authorName = getAuthorName(m);

          return (
            <div
              key={m.id}
              className={`flex ${
                ownMessage ? "justify-end" : "justify-start"
              } ${animatedMessages.has(m.id) ? "message-appear" : ""}`}
            >
              <div
                className={`min-w-[235px] max-w-[90%] p-2 rounded-2xl ${
                  ownMessage
                    ? "bg-green-300 text-gray-800 rounded-br-none"
                    : "bg-gray-200 text-gray-800 rounded-bl-none"
                } shadow-sm`}
              >
                <div
                  className={`text-xs font-medium mb-1 ${
                    ownMessage ? "text-gray-600" : "text-gray-500"
                  }`}
                >
                  {authorName}
                  {ownMessage && ` (${t("you")})`}
                </div>

                <div className="text-sm whitespace-pre-wrap leading-relaxed">
                  {m.content}
                </div>

                <div
                  className={`text-xs mt-2 ${
                    ownMessage ? "text-gray-800" : "text-gray-600"
                  } text-right`}
                >
                  {new Date(m.createdAt).toLocaleTimeString("ru-RU", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      <div className="flex items-center gap-2 pt-2 border-t border-gray-100 dark:border-gray-600">
        <input
          className="dark:bg-gray-700 dark:border-gray-500 dark:text-gray-300 flex-1 border border-gray-300 rounded-xl px-3 py-2 text-sm border rounded-lg px-2 py-1 focus-visible-custom"
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={e => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          placeholder={t("message_placeholder")}
          disabled={sending}
        />
        <button
          className="flex items-center justify-center w-10 h-10 bg-blue-500 text-white rounded-xl hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          onClick={send}
          disabled={sending || !value.trim()}
          title={t("send_message")}
        >
          {sending ? (
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <ChatBubbleLeftEllipsisIcon className="w-5 h-5" />
          )}
        </button>
      </div>
    </div>
  );
};
