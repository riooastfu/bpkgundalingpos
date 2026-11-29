import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  AUTH_TOKEN_COOKIE,
  getDefaultRouteForRole,
  USER_ROLE_COOKIE,
  verifyAuthToken,
} from "@/lib/auth";

async function RootRedirector() {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_TOKEN_COOKIE)?.value;
  const roleCookie = cookieStore.get(USER_ROLE_COOKIE)?.value;

  const verified = await verifyAuthToken(token);
  if (verified && verified.role === roleCookie) {
    redirect(getDefaultRouteForRole(verified.role));
  }

  redirect("/login");
  return null;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-stone-950 flex items-center justify-center text-stone-300 text-sm">
          Mengarahkan...
        </div>
      }
    >
      <RootRedirector />
    </Suspense>
  );
}
