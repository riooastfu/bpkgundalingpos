import { NextRequest, NextResponse } from "next/server";
import {
  AUTH_TOKEN_COOKIE,
  getDefaultRouteForRole,
  ROLE_COOKIE_MAX_AGE,
  signAuthToken,
  USER_NAME_COOKIE,
  USER_ROLE_COOKIE,
} from "@/lib/auth";
import { authenticateStaff } from "@/lib/pos-service";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { identifier, secret } = body as {
      identifier?: string;
      secret?: string;
    };

    if (!identifier || !secret) {
      return NextResponse.json(
        { error: "Email/PIN dan kata sandi wajib diisi." },
        { status: 400 }
      );
    }

    const user = await authenticateStaff(identifier, secret);
    if (!user) {
      return NextResponse.json(
        { error: "Kredensial tidak valid atau akun nonaktif." },
        { status: 401 }
      );
    }

    const token = await signAuthToken(user);
    const redirectTo = getDefaultRouteForRole(user.role);

    const response = NextResponse.json({ user, redirectTo });

    const cookieOptions = {
      path: "/",
      maxAge: ROLE_COOKIE_MAX_AGE,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production",
    };

    // Token HMAC HTTP-only untuk verifikasi integritas sesi
    response.cookies.set(AUTH_TOKEN_COOKIE, token, {
      ...cookieOptions,
      httpOnly: true,
    });

    // Cookie role & nama untuk RBAC dan tampilan header staf
    response.cookies.set(USER_ROLE_COOKIE, user.role, {
      ...cookieOptions,
      httpOnly: false,
    });
    response.cookies.set(USER_NAME_COOKIE, user.name, {
      ...cookieOptions,
      httpOnly: false,
    });

    return response;
  } catch (error) {
    console.error("POST /api/auth/login error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memproses login." },
      { status: 500 }
    );
  }
}
