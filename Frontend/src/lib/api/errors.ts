import { isAxiosError } from "axios";

export function apiErrorMessage(error: unknown, fallback: string): string {
  if (!isAxiosError(error)) return fallback;
  if (!error.response) return "Could not reach BookHub. Check your connection and try again.";
  const { status, data } = error.response;
  if (status === 401) return "Please log in to continue.";
  if (status === 403) return "Your account does not have permission to do this.";
  if (status === 429) return "Too many requests. Please wait a moment and try again.";
  if (status !== 400 && status !== 409) return fallback;
  if (typeof data?.detail === "string") return data.detail;
  const messages = Array.isArray(data) ? data : data && typeof data === "object" ? Object.values(data).flat() : [];
  return messages.find((message): message is string => typeof message === "string") ?? fallback;
}
