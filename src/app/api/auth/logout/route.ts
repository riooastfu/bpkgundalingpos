import { NextResponse } from "next/server";
import {
  AUTH_TOKEN_COOKIE,
  USER_NAME_COOKIE,
  USER_ROLE_COOKIE,
} from "@/lib/auth";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(AUTH_TOKEN_COOKIE);
  response.cookies.delete(USER_ROLE_COOKIE);
  response.cookies.delete(USER_NAME_COOKIE);
  return response;
}
