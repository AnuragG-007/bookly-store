"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  ChevronDown,
  LogOut,
  Menu,
  Search,
  ShoppingCart,
  User as UserIcon,
  X,
} from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { useCartStore } from "@/lib/store/useCartStore";

const NAV_LINKS = [
  { href: "/books", label: "Catalog" },
  { href: "/rentals", label: "Rentals" },
];

const ROLE_LABELS: Record<string, string> = {
  CUSTOMER: "Customer",
  SELLER: "Seller",
  ADMIN: "Admin",
};

function RoleBadge({ role, isApproved }: { role: string; isApproved?: boolean }) {
  const label = ROLE_LABELS[role] ?? role;
  const pending = role === "SELLER" && isApproved === false;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
        pending
          ? "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200"
          : "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
      }`}
    >
      {label}
      {pending && " · Pending"}
    </span>
  );
}

function UserMenu() {
  const { user, isAuthenticated, logout } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!isAuthenticated || !user) {
    return (
      <div className="flex items-center gap-2">
        <Link
          href="/login"
          className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
        >
          Log in
        </Link>
        <Link
          href="/register"
          className="rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700"
        >
          Sign up
        </Link>
      </div>
    );
  }

  const initial = user.username?.[0]?.toUpperCase() ?? "?";

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen((v) => !v)}
        className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-slate-100"
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-sm font-semibold text-white">
          {initial}
        </span>
        <ChevronDown
          className={`h-4 w-4 text-slate-400 transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      <div
        className={`absolute right-0 mt-2 w-60 origin-top-right rounded-xl border border-slate-200 bg-white p-1.5 shadow-md transition-all duration-150 ${
          isOpen
            ? "scale-100 opacity-100"
            : "pointer-events-none scale-95 opacity-0"
        }`}
      >
        <div className="px-3 py-2.5">
          <p className="truncate text-sm font-semibold text-slate-900">
            {user.username}
          </p>
          <p className="truncate text-xs text-slate-500">{user.email}</p>
          <div className="mt-2">
            <RoleBadge role={user.role} isApproved={user.is_approved} />
          </div>
        </div>
        <div className="my-1 h-px bg-slate-100" />
        {(user.role === "SELLER" || user.role === "ADMIN") && (
          <Link
            href={user.role === "ADMIN" ? "/admin/sellers" : "/seller/books"}
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 transition-colors hover:bg-slate-50"
          >
            <UserIcon className="h-4 w-4 text-slate-400" />
            {user.role === "ADMIN" ? "Admin dashboard" : "Seller dashboard"}
          </Link>
        )}
        <Link
          href="/profile"
          onClick={() => setIsOpen(false)}
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 transition-colors hover:bg-slate-50"
        >
          <UserIcon className="h-4 w-4 text-slate-400" />
          View profile
        </Link>
        <button
          onClick={() => {
            setIsOpen(false);
            logout();
          }}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-600 transition-colors hover:bg-red-50"
        >
          <LogOut className="h-4 w-4" />
          Log out
        </button>
      </div>
    </div>
  );
}

function CartButton() {
  const cartCount = useCartStore((s) => s.cartCount);
  const toggleCart = useCartStore((s) => s.toggleCart);

  return (
    <button
      onClick={toggleCart}
      className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
      aria-label={`Cart, ${cartCount} item${cartCount === 1 ? "" : "s"}`}
    >
      <ShoppingCart className="h-5 w-5" />
      {cartCount > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-emerald-500 px-1 text-[11px] font-semibold leading-none text-white shadow-sm">
          {cartCount > 99 ? "99+" : cartCount}
        </span>
      )}
    </button>
  );
}

export function Navbar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <BookOpen className="h-4.5 w-4.5" />
          </span>
          <span className="font-serif text-xl font-bold tracking-tight text-slate-900">
            BookHub
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <button
          className="hidden flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-400 transition-colors hover:border-slate-300 hover:bg-white md:flex md:max-w-sm"
          aria-label="Search books"
        >
          <Search className="h-4 w-4" />
          Search titles, authors, ISBN…
        </button>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <CartButton />
          <div className="hidden sm:block">
            <UserMenu />
          </div>
          <button
            onClick={() => setIsMobileMenuOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 md:hidden"
            aria-label="Toggle menu"
          >
            {isMobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <div
        className={`overflow-hidden border-t border-slate-100 bg-white transition-all duration-200 md:hidden ${
          isMobileMenuOpen ? "max-h-96" : "max-h-0 border-t-0"
        }`}
      >
        <div className="space-y-1 px-4 py-3">
          <button className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-400">
            <Search className="h-4 w-4" />
            Search titles, authors, ISBN…
          </button>
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setIsMobileMenuOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {link.label}
            </Link>
          ))}
          <div className="my-2 h-px bg-slate-100 sm:hidden" />
          <div className="sm:hidden">
            <UserMenu />
          </div>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
