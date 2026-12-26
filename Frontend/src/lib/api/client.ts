import axios, {
  type AxiosError,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from "axios";
import type { TokenResponse } from "@/lib/types";
import { authHref } from "@/lib/auth/returnPath";

export const API_BASE_URL =
  (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000/api/v1/").replace(/\/+$/, "") + "/";

const ACCESS_TOKEN_KEY = "bookhub_access_token";
const REFRESH_TOKEN_KEY = "bookhub_refresh_token";

// middleware.ts runs on the edge and can only read cookies, not
// localStorage — so the access token is mirrored into a cookie any time
// it's written here. This is a UX-routing convenience only; DRF remains the
// real authorization boundary (see the comment atop middleware.ts).
const ACCESS_TOKEN_COOKIE = ACCESS_TOKEN_KEY;

function setAccessTokenCookie(access: string): void {
  if (typeof document === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${ACCESS_TOKEN_COOKIE}=${access}; path=/; samesite=lax${secure}`;
}

function clearAccessTokenCookie(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${ACCESS_TOKEN_COOKIE}=; path=/; max-age=0; samesite=lax`;
}

// ---------------------------------------------------------------------------
// Token storage helpers
//
// Centralized here so the storage mechanism (localStorage vs cookies) can be
// swapped in one place. Guarded for SSR since Next.js App Router may execute
// this module on the server, where `window` / `localStorage` don't exist.
// ---------------------------------------------------------------------------

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setTokens(tokens: TokenResponse): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(ACCESS_TOKEN_KEY, tokens.access);
  window.localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh);
  setAccessTokenCookie(tokens.access);
}

export function clearTokens(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  window.localStorage.removeItem(REFRESH_TOKEN_KEY);
  clearAccessTokenCookie();
}

// ---------------------------------------------------------------------------
// Axios instance
// ---------------------------------------------------------------------------

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 65_000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach Authorization header on every request.
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const isPublicAuth = /^\/?auth\/(login|register|refresh)\//.test(config.url ?? "");
    const token = isPublicAuth ? null : getAccessToken();
    if (token) {
      config.headers.set
        ? config.headers.set("Authorization", `Bearer ${token}`)
        : (config.headers.Authorization = `Bearer ${token}`);
    }
    return config;
  },
  (error: AxiosError) => Promise.reject(error)
);

// ---------------------------------------------------------------------------
// 401 handling: refresh the access token once, then retry the original
// request. Concurrent 401s while a refresh is already in flight are queued
// and resolved with the same new token, to avoid hammering the refresh
// endpoint with parallel requests.
// ---------------------------------------------------------------------------

type QueuedRequest = {
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
};

let isRefreshing = false;
let refreshQueue: QueuedRequest[] = [];

function processQueue(error: unknown, token: string | null = null) {
  refreshQueue.forEach(({ resolve, reject }) => {
    if (error || !token) {
      reject(error);
    } else {
      resolve(token);
    }
  });
  refreshQueue = [];
}

interface RetriableRequestConfig extends AxiosRequestConfig {
  _retry?: boolean;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetriableRequestConfig | undefined;

    const status = error.response?.status;
    const isAuthEndpoint = /^\/?auth\/(login|register|refresh|logout)\//.test(originalRequest?.url ?? "");

    if (status !== 401 || !originalRequest || originalRequest._retry || isAuthEndpoint) {
      return Promise.reject(error);
    }

    const refreshToken = getRefreshToken();
    if (!refreshToken) {
      clearTokens();
      return Promise.reject(error);
    }

    if (isRefreshing) {
      // A refresh is already in flight — queue this request and wait for it.
      return new Promise((resolve, reject) => {
        refreshQueue.push({
          resolve: (newToken: string) => {
            originalRequest._retry = true;
            originalRequest.headers = {
              ...originalRequest.headers,
              Authorization: `Bearer ${newToken}`,
            };
            resolve(apiClient(originalRequest));
          },
          reject,
        });
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const { data } = await axios.post<TokenResponse>(
        `${API_BASE_URL}auth/refresh/`,
        { refresh: refreshToken },
        { timeout: 65_000 },
      );

      if (getRefreshToken() !== refreshToken) {
        throw new Error("The active session changed while refreshing.");
      }
      setTokens(data);
      processQueue(null, data.access);

      originalRequest.headers = {
        ...originalRequest.headers,
        Authorization: `Bearer ${data.access}`,
      };
      return apiClient(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);
      if (getRefreshToken() === refreshToken && axios.isAxiosError(refreshError) &&
          [401, 403].includes(refreshError.response?.status ?? 0)) {
        clearTokens();
        if (typeof window !== "undefined") {
          window.location.assign(authHref("/login", window.location.pathname + window.location.search));
        }
      }
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export default apiClient;
