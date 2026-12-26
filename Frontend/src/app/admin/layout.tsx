"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, LayoutDashboard, PackageCheck, ShieldCheck, Users } from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";

const NAV_ITEMS = [
  { href: "/admin/sellers", label: "Seller Approvals", icon: Users },
  { href: "/admin/returns", label: "Rental returns", icon: PackageCheck },
];

// Not yet built — shown disabled so the sidebar reads as a real admin
// console rather than a single-page dashboard, without linking to 404s.
const COMING_SOON_ITEMS = [
  { label: "Overview", icon: LayoutDashboard },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { user } = useAuth();

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Dark sidebar — visually distinct from the seller portal so it's
          unmistakable which console you're in. */}
      <aside className="hidden w-60 shrink-0 flex-col bg-slate-900 md:flex">
        <div className="flex h-16 items-center gap-2 border-b border-white/10 px-5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500 text-white">
            <BookOpen className="h-4.5 w-4.5" />
          </span>
          <span className="font-serif text-lg font-bold text-white">
            BookHub
          </span>
        </div>

        <div className="flex items-center gap-1.5 px-5 pt-4 text-xs font-medium uppercase tracking-wide text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5" />
          Admin console
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-white/10 text-white"
                    : "text-slate-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}

          {COMING_SOON_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <span
                key={item.label}
                className="flex cursor-not-allowed items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-slate-500"
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                <span className="rounded-full bg-white/5 px-1.5 py-0.5 text-[10px] text-slate-500">
                  Soon
                </span>
              </span>
            );
          })}
        </nav>

        <div className="p-3">
          <Link
            href="/"
            className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
          >
            ← Back to storefront
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
          <div>
            <p className="text-sm font-semibold text-slate-900">
              Admin dashboard
            </p>
            <p className="text-xs text-slate-400">
              Signed in as {user?.first_name ?? "admin"}
            </p>
          </div>

          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-sm font-semibold text-white">
            {user?.first_name?.[0]?.toUpperCase() ?? "A"}
          </span>
        </header>
        <nav aria-label="Dashboard navigation" className="flex flex-wrap gap-4 border-b bg-white px-4 py-3 text-sm md:hidden">
          {NAV_ITEMS.map(item => <Link key={item.href} href={item.href} aria-current={pathname === item.href ? "page" : undefined} className="underline">{item.label}</Link>)}
          <Link href="/" className="underline">Storefront</Link>
        </nav>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
