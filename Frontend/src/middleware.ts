import { NextRequest, NextResponse } from "next/server";

/**
 * `src/lib/api/client.ts` mirrors the access token into the
 * `bookhub_access_token` cookie (in addition to localStorage) precisely so
 * this middleware — running on the edge, before any page JS executes — has
 * something to read. If that mirroring is ever removed, this guard silently
 * stops working, so keep the two in sync.
 *
 * Also note: this middleware decodes the JWT payload WITHOUT verifying its
 * signature — edge middleware has no safe way to hold your DRF signing
 * secret. That makes this a UX-layer redirect only (keeps logged-out/wrong
 * -role users from loading a page they can't use). It is NOT a security
 * boundary — every `/seller/*` and `/admin/*` API call must still be
 * authorized by DRF itself, since a forged cookie could otherwise fool this
 * check.
 */

const ACCESS_TOKEN_COOKIE = "bookhub_access_token";

const SELLER_ROLES = new Set(["SELLER", "ADMIN"]);
const ADMIN_ROLES = new Set(["ADMIN"]);

interface DecodedToken {
  role?: string;
  exp?: number;
  [key: string]: unknown;
}

function decodeJwtPayload(token: string): DecodedToken | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    // atob is available in the Edge runtime.
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = atob(normalized);
    return JSON.parse(decoded) as DecodedToken;
  } catch {
    return null;
  }
}

function isExpired(decoded: DecodedToken): boolean {
  if (typeof decoded.exp !== "number") return false;
  return Date.now() >= decoded.exp * 1000;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isSellerRoute = pathname.startsWith("/seller");
  const isAdminRoute = pathname.startsWith("/admin");

  if (!isSellerRoute && !isAdminRoute) {
    return NextResponse.next();
  }

  const token = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  const decoded = token ? decodeJwtPayload(token) : null;
  const isAuthenticated = !!decoded && !isExpired(decoded);

  if (!isAuthenticated) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const role = decoded?.role;
  const allowedRoles = isAdminRoute ? ADMIN_ROLES : SELLER_ROLES;

  if (!role || !allowedRoles.has(role)) {
    // Authenticated, but doesn't hold the required role — send them back to
    // the storefront rather than a login screen they've already passed.
    const homeUrl = new URL("/", request.url);
    homeUrl.searchParams.set("unauthorized", "1");
    return NextResponse.redirect(homeUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/seller/:path*", "/admin/:path*"],
};
