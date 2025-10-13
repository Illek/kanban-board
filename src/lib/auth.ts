// src/lib/auth.ts
import type { NextRequest } from "next/server";

/**
 * Надёжно извлекает userId/actorId из запроса:
 * 1) header 'x-user-id' / 'x-userid' / 'x-user'
 * 2) query param 'actorId' или 'userId'
 * 3) тело запроса: actorId | userId | editorId | createdBy | ownerId
 *
 * Поддерживает как NextRequest (next/server), так и стандартный Request.
 * Возвращает string | null
 */
export async function extractUserIdFromReq(
  request: Request | NextRequest,
  bodyMaybe?: any
): Promise<string | null> {
  try {
    // 1) headers — поддерживаем NextRequest.headers и стандартный Request.headers
    const headers: any = (request as any).headers;
    if (headers && typeof headers.get === "function") {
      const header =
        headers.get("x-user-id") ||
        headers.get("x-userid") ||
        headers.get("x-user") ||
        headers.get("X-User-Id") ||
        headers.get("X-UserId");
      if (header) return header;
    } else if (
      (request as any).headers &&
      typeof (request as any).headers === "object"
    ) {
      // иногда headers может быть plain object (редко) — попытаться прочитать свойства
      const h = (request as any).headers;
      if (h["x-user-id"]) return h["x-user-id"];
      if (h["x-userid"]) return h["x-userid"];
      if (h["x-user"]) return h["x-user"];
    }

    // 2) query params — у Request и NextRequest обычно есть .url
    if ((request as any).url) {
      try {
        const u = new URL((request as any).url);
        const actorQ =
          u.searchParams.get("actorId") || u.searchParams.get("userId");
        if (actorQ) return actorQ;
      } catch (e) {
        // ignore
      }
    }

    // 3) тело запроса: если bodyMaybe передали — используем его,
    // иначе пробуем прочитать тело (если это обычный Request) — но осторожно: чтение body может быть одноразовым.
    let body = bodyMaybe;
    if (!body) {
      try {
        // Попробуем распарсить JSON — но это может вызывать ошибку, если тело уже прочитано.
        if (
          "json" in (request as any) &&
          typeof (request as any).json === "function"
        ) {
          body = await (request as any).json().catch(() => null);
        }
      } catch (e) {
        body = null;
      }
    }

    if (body && typeof body === "object") {
      const candidate =
        body.actorId ||
        body.userId ||
        body.editorId ||
        body.createdBy ||
        body.ownerId ||
        null;
      if (typeof candidate === "string" && candidate.trim() !== "")
        return candidate;
      if (typeof candidate === "number") return String(candidate);
    }
  } catch (e) {
    // безопасно возвращаем null
    // console.error("extractUserIdFromReq error:", e);
  }
  return null;
}
