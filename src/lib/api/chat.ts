// src/lib/api/chat.ts

export async function fetchChatHistory(taskId: string) {
  const res = await fetch(`/api/chat/${encodeURIComponent(taskId)}`);
  if (!res.ok) throw new Error("Failed to fetch chat history");
  const json = await res.json();
  return json.data;
}

export async function postChatMessage(
  taskId: string,
  payload: { userId: string; content: string }
) {
  const res = await fetch(`/api/chat/${encodeURIComponent(taskId)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(err?.error || "Failed to post message");
  }
  const json = await res.json();
  return json.data;
}
