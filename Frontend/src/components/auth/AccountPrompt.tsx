"use client";

import Link from "next/link";
import { Loader2 } from "lucide-react";
import { usePathname } from "next/navigation";
import { authHref } from "@/lib/auth/returnPath";
import { useAuth } from "@/providers/AuthProvider";

export function AccountPrompt({ action }: { action: string }) {
  const path = usePathname();
  return (
    <div className="mt-4 rounded-lg border border-emerald-100 bg-emerald-50 p-4">
      <p className="text-sm font-medium text-emerald-950">Log in to {action}.</p>
      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm font-semibold">
        <Link href={authHref("/login", path)} className="rounded-md bg-emerald-950 px-3 py-2 text-white">
          Log in
        </Link>
        <Link href={authHref("/register", path)} className="text-emerald-950 underline">
          Create an account
        </Link>
      </div>
    </div>
  );
}

export function RequireAccount({ action, children }: { action: string; children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) {
    return <p className="flex items-center justify-center gap-2 p-12" role="status"><Loader2 className="animate-spin" size={17} /> Checking your session…</p>;
  }
  if (isAuthenticated) return <>{children}</>;

  return <section className="mx-auto max-w-md px-5 py-14"><AccountPrompt action={action} /></section>;
}
