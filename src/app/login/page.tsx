"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Flame, KeyRound, Lock, LogIn, QrCode, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectToParam = searchParams.get("redirectTo");

  const [identifier, setIdentifier] = useState("");
  const [secret, setSecret] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const submitLogin = async (idValue: string, secretValue: string) => {
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: idValue, secret: secretValue }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Login gagal.");
      }

      const role: "ADMIN" | "CASHIER" = data.user.role;
      let target = data.redirectTo as string;

      // Pastikan redirectTo hanya dipakai jika sesuai hak akses role
      if (redirectToParam) {
        if (role === "ADMIN") {
          target = redirectToParam;
        } else if (
          role === "CASHIER" &&
          redirectToParam.startsWith("/kasir")
        ) {
          target = redirectToParam;
        }
      }

      router.replace(target);
      router.refresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal login.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitLogin(identifier, secret);
  };

  return (
    <div className="min-h-screen bg-stone-950 flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-md w-full rounded-3xl border border-stone-800 bg-white p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-2xl bg-amber-500 text-stone-950 flex items-center justify-center shadow-sm">
            <Flame className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-black text-stone-900">
              BPK Gundaling Medan
            </h1>
            <p className="text-xs font-medium text-stone-500">
              Portal Staf Kasir &amp; Admin Restoran
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="staff-identifier"
              className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5"
            >
              Email Staf atau PIN ID
            </label>
            <div className="relative">
              <UserCheck className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
              <Input
                id="staff-identifier"
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="admin@bpkgundaling.id / kasir1@bpkgundaling.id"
                className="pl-9"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="staff-secret"
              className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5"
            >
              Password atau PIN
            </label>
            <div className="relative">
              <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
              <Input
                id="staff-secret"
                type="password"
                required
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                placeholder="Masukkan password atau PIN"
                className="pl-9"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700">
              {errorMsg}
            </div>
          )}

          <Button
            type="submit"
            size="lg"
            disabled={isLoading}
            className="w-full"
          >
            <LogIn className="h-4 w-4" />
            {isLoading ? "Memverifikasi..." : "Masuk Sistem POS"}
          </Button>
        </form>

        {/* Quick Demo Access */}
        <div className="rounded-2xl bg-stone-50 border border-stone-200 p-4 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-stone-700">
            <Lock className="h-3.5 w-3.5 text-amber-600" />
            Akun Demo Cepat (Klik untuk Login)
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => {
                setIdentifier("admin@bpkgundaling.id");
                setSecret("admin123");
                submitLogin("admin@bpkgundaling.id", "admin123");
              }}
              className="rounded-xl border border-stone-200 bg-white p-2.5 text-left hover:border-amber-500 hover:bg-amber-50/40 transition cursor-pointer"
            >
              <p className="text-xs font-extrabold text-stone-900">
                Pemilik (ADMIN)
              </p>
              <p className="text-[11px] text-stone-500 mt-0.5">
                PIN: 9999 / admin123
              </p>
            </button>
            <button
              type="button"
              disabled={isLoading}
              onClick={() => {
                setIdentifier("kasir1@bpkgundaling.id");
                setSecret("kasir123");
                submitLogin("kasir1@bpkgundaling.id", "kasir123");
              }}
              className="rounded-xl border border-stone-200 bg-white p-2.5 text-left hover:border-emerald-500 hover:bg-emerald-50/40 transition cursor-pointer"
            >
              <p className="text-xs font-extrabold text-stone-900">
                Kasir (CASHIER)
              </p>
              <p className="text-[11px] text-stone-500 mt-0.5">
                PIN: 1234 / kasir123
              </p>
            </button>
          </div>
        </div>

        <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500">
          <span>Pelanggan Dine-In?</span>
          <Link
            href="/meja/05"
            className="inline-flex items-center gap-1 font-bold text-amber-700 hover:underline"
          >
            <QrCode className="h-3.5 w-3.5" />
            Buka QR Menu Meja 05
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function StaffLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-stone-950 flex items-center justify-center text-white text-sm">
          Memuat halaman login...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
