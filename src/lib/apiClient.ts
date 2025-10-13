// src/lib/apiClient.ts
export async function apiFetch(
  url: string,
  opts: RequestInit = {},
  currentUserId?: string | null
) {
  const headers = {
    ...(opts.headers || {}),
    ...(currentUserId ? { "x-user-id": currentUserId } : {}),
    "Content-Type": "application/json",
  };

  const res = await fetch(url, { ...opts, headers });
  let json: any = null;

  try {
    json = await res.json();
  } catch {
    json = null;
  }

  if (!res.ok) {
    console.error("API error:", res.status, json);
    throw new Error(json?.error || `Request failed (${res.status})`);
  }

  return json;
}
