// src/components/chat/ChatInput.tsx
"use client";
import React, { useState } from "react";

export const ChatInput: React.FC<{
  onSend: (content: string) => Promise<void> | void;
  disabled?: boolean;
}> = ({ onSend, disabled }) => {
  const [value, setValue] = useState("");
  const [localSending, setLocalSending] = useState(false);

  const submit = async () => {
    if (!value.trim() || disabled || localSending) return;
    setLocalSending(true);
    try {
      await onSend(value.trim());
      setValue("");
    } catch (e) {
      console.error("Send failed", e);
    } finally {
      setLocalSending(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <input
        className="flex-1 border rounded px-2 py-1"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            submit();
          }
        }}
        placeholder="Написать сообщение..."
        disabled={disabled}
      />
      <button
        className="px-3 py-1 bg-blue-600 text-white rounded disabled:opacity-50"
        onClick={submit}
        disabled={disabled || localSending}
      >
        {localSending ? "..." : "Отправить"}
      </button>
    </div>
  );
};
