// src/components/chat/ChatMessage.tsx
"use client";
import React from "react";

export const ChatMessage: React.FC<{ m: any; mine?: boolean }> = ({
  m,
  mine,
}) => {
  return (
    <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[80%] p-2 rounded ${
          mine ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-900"
        }`}
      >
        <div className="text-xs text-gray-500 mb-1">
          {/* If you have user names available, render here */}
          {m.userId}
        </div>
        <div>{m.content}</div>
        <div className="text-[10px] text-gray-400 mt-1 text-right">
          {new Date(m.createdAt).toLocaleString()}
        </div>
      </div>
    </div>
  );
};
