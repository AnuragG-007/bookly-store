export function safeReturnPath(value: string | null): string | null {
  if (!value?.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u0020\u007f]/.test(value)) {
    return null;
  }
  const url = new URL(value, "https://bookhub.invalid");
  if (url.origin !== "https://bookhub.invalid" || /^\/(?:\/|login(?:\/|$)|register(?:\/|$))/i.test(url.pathname)) {
    return null;
  }
  return url.pathname + url.search + url.hash;
}

export function authHref(page: "/login" | "/register", returnTo: string | null): string {
  const path = safeReturnPath(returnTo);
  return path ? `${page}?callbackUrl=${encodeURIComponent(path)}` : page;
}
