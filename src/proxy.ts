import { NextResponse, type NextRequest } from "next/server";
import {
  AUTH_TOKEN_COOKIE,
  getDefaultRouteForRole,
  USER_ROLE_COOKIE,
  verifyAuthToken,
} from "@/lib/auth";

/**
 * Next.js 16 Proxy (pengganti middleware.ts).
 * Aturan RBAC & Auto-Redirect:
 * 1. `/` -> ADMIN ke /admin, CASHIER ke /kasir, belum login ke /login.
 * 2. `/login` -> jika sudah login, otomatis arahkan ke dashboard role masing-masing.
 * 3. `/admin/*` & `/api/admin/*` -> HANYA role ADMIN.
 * 4. `/kasir/*` & `/api/kasir/*` -> HANYA role CASHIER atau ADMIN.
 * 5. `/meja/[tableToken]` & API publik pelanggan -> bebas akses tanpa login.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const tokenCookie = request.cookies.get(AUTH_TOKEN_COOKIE)?.value;
  const roleCookie = request.cookies.get(USER_ROLE_COOKIE)?.value;

  const verified = await verifyAuthToken(tokenCookie);
  const activeRole =
    verified && verified.role === roleCookie ? verified.role : null;

  // 1. Root Auto-Redirect ("/")
  if (pathname === "/") {
    if (activeRole) {
      return NextResponse.redirect(
        new URL(getDefaultRouteForRole(activeRole), request.url)
      );
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // 2. Halaman Login: jika sudah login, arahkan ke dashboard role
  if (pathname === "/login") {
    if (activeRole) {
      return NextResponse.redirect(
        new URL(getDefaultRouteForRole(activeRole), request.url)
      );
    }
    return NextResponse.next();
  }

  // 3. Proteksi Admin Routes (/admin/* & /api/admin/*) -> HANYA ADMIN
  const isAdminRoute =
    pathname.startsWith("/admin") || pathname.startsWith("/api/admin");

  if (isAdminRoute) {
    if (!activeRole) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirectTo", pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (activeRole !== "ADMIN") {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json(
          { error: "Forbidden: Khusus Admin" },
          { status: 403 }
        );
      }
      // Kasir atau non-admin mencoba masuk /admin -> paksa keluar ke /kasir
      return NextResponse.redirect(new URL("/kasir", request.url));
    }

    return NextResponse.next();
  }

  // 4. Proteksi Kasir Routes (/kasir/* & /api/kasir/*) -> CASHIER atau ADMIN
  const isKasirRoute =
    pathname.startsWith("/kasir") || pathname.startsWith("/api/kasir");

  if (isKasirRoute) {
    if (!activeRole) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirectTo", pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (activeRole !== "CASHIER" && activeRole !== "ADMIN") {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      return NextResponse.redirect(new URL("/login", request.url));
    }

    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/login",
    "/admin/:path*",
    "/kasir/:path*",
    "/api/admin/:path*",
    "/api/kasir/:path*",
  ],
};
