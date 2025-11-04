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

  // if (!res.ok) {
  //   console.error("API error:", res.status, json);
  //   throw new Error(json?.error || `Request failed (${res.status})`);
  // }

  if (!res.ok) {
    console.error("API error:", {
      url,
      status: res.status,
      statusText: res.statusText,
      body: json,
    });
    // попытка достать понятную ошибку
    const errMsg =
      json?.error || json?.message || `Request failed (${res.status})`;
    throw new Error(errMsg);
  }

  return json;
}
