"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  LayoutGrid,
  PackageCheck,
  Store,
  TriangleAlert,
} from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";

const NAV_ITEMS = [
  { href: "/seller/books", label: "Inventory", icon: LayoutGrid },
  { href: "/seller/returns", label: "Rental returns", icon: PackageCheck },
];

export default function SellerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { user } = useAuth();

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white md:flex">
        <div className="flex h-16 items-center gap-2 border-b border-slate-100 px-5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <BookOpen className="h-4.5 w-4.5" />
          </span>
          <span className="font-serif text-lg font-bold text-slate-900">
            BookHub
          </span>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href.split("?")[0];
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3">
          <Link
            href="/"
            className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            ← Back to storefront
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-2">
            <Store className="h-4.5 w-4.5 text-indigo-600" />
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {user?.seller_profile?.store_name ?? "Your store"}
              </p>
              <p className="text-xs text-slate-400">Seller dashboard</p>
            </div>
          </div>

          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-sm font-semibold text-white">
            {user?.first_name?.[0]?.toUpperCase() ?? "?"}
          </span>
        </header>
        <nav aria-label="Dashboard navigation" className="flex flex-wrap gap-4 border-b bg-white px-4 py-3 text-sm md:hidden">
          {NAV_ITEMS.map(item => <Link key={item.href} href={item.href} aria-current={pathname === item.href ? "page" : undefined} className="underline">{item.label}</Link>)}
          <Link href="/" className="underline">Storefront</Link>
        </nav>

        {user && user.seller_profile?.verified === false && (
          <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800 sm:px-6">
            <TriangleAlert className="h-4 w-4 shrink-0" />
            Your store is awaiting verification. You can manage your inventory here.
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
