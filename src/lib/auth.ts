import type { AuthUserDTO } from "@/types/pos";

export const AUTH_TOKEN_COOKIE = "auth_token";
export const USER_ROLE_COOKIE = "user_role";
export const USER_NAME_COOKIE = "user_name";
export const ROLE_COOKIE_MAX_AGE = 60 * 60 * 16; // 16 jam

const AUTH_SECRET =
  process.env.AUTH_SECRET || "bpk-gundaling-medan-secret-key-2026";

export interface AuthTokenPayload {
  userId: string;
  name: string;
  email: string;
  role: "ADMIN" | "CASHIER";
  exp: number;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function getHmacKey(): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(AUTH_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function signAuthToken(user: AuthUserDTO): Promise<string> {
  const payload: AuthTokenPayload = {
    userId: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    exp: Date.now() + 1000 * 60 * 60 * 16, // 16 jam (1 hari operasional)
  };
  const encodedPayload = toBase64Url(
    new TextEncoder().encode(JSON.stringify(payload))
  );
  const key = await getHmacKey();
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(encodedPayload)
  );
  return `${encodedPayload}.${toBase64Url(new Uint8Array(sig))}`;
}

export async function verifyAuthToken(
  token: string | undefined | null
): Promise<AuthTokenPayload | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encodedPayload, encodedSig] = parts;
  try {
    const key = await getHmacKey();
    const sigBytes = fromBase64Url(encodedSig);
    // Copy into fresh ArrayBuffer to satisfy strict TypeScript BufferSource
    const sigBuffer = new Uint8Array(sigBytes).buffer;
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBuffer,
      new TextEncoder().encode(encodedPayload)
    );
    if (!valid) return null;

    const jsonStr = new TextDecoder().decode(fromBase64Url(encodedPayload));
    const payload = JSON.parse(jsonStr) as AuthTokenPayload;
    if (!payload.exp || payload.exp < Date.now()) return null;
    if (payload.role !== "ADMIN" && payload.role !== "CASHIER") return null;
    return payload;
  } catch {
    return null;
  }
}

export function getDefaultRouteForRole(role: "ADMIN" | "CASHIER"): string {
  return role === "ADMIN" ? "/admin" : "/kasir";
}
