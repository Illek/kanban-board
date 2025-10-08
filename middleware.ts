// middleware.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  // Получаем текущего пользователя из localStorage (в реальном приложении из токена)
  const userHeader =
    request.headers.get("x-user-id") ||
    request.nextUrl.searchParams.get("userId");

  if (userHeader) {
    const response = NextResponse.next();
    response.headers.set("x-user-id", userHeader);
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: "/api/:path*",
};
