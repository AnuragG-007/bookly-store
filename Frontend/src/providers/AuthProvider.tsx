"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useCartStore } from "@/lib/store/useCartStore";
import { useRouter } from "next/navigation";
import { AxiosError } from "axios";
import apiClient, {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setTokens,
} from "@/lib/api/client";
import type {
  LoginPayload,
  RegisterPayload,
  TokenResponse,
  UserProfile,
} from "@/lib/types";

interface AuthContextValue {
  user: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<UserProfile>;
  register: (payload: RegisterPayload) => Promise<UserProfile>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const cache = useQueryClient();
  const router = useRouter();

  const fetchProfile = useCallback(async (): Promise<UserProfile> => {
    const { data } = await apiClient.get<UserProfile>("/auth/me/");
    setUser(data);
    return data;
  }, []);

  // On first mount, if a token is already sitting in storage (returning
  // visitor), hydrate the session by asking the API who that token belongs
  // to, rather than trusting anything cached client-side.
  useEffect(() => {
    let isMounted = true;

    async function hydrate() {
      if (!getAccessToken()) {
        setIsLoading(false);
        return;
      }
      try {
        await fetchProfile();
      } catch {
        // Token invalid/expired and refresh (handled in the axios
        // interceptor) also failed — treat as logged out.
        clearTokens();
        if (isMounted) setUser(null);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    hydrate();
    return () => {
      isMounted = false;
    };
  }, [fetchProfile]);

  const login = useCallback(
    async (payload: LoginPayload) => {
      const { data } = await apiClient.post<TokenResponse>(
        "/auth/login/",
        payload
      );
      cache.clear();
      setTokens(data);
      return fetchProfile();
    },
    [fetchProfile, cache]
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      await apiClient.post("/auth/register/", payload);
      // Registration succeeded but doesn't itself return a session — sign
      // the person in immediately so they land on the storefront authenticated
      // rather than being bounced back to a login form they just filled out.
      return login({ email: payload.email, password: payload.password });
    },
    [login]
  );

  const logout = useCallback(() => {
    const refresh = getRefreshToken();
    if (refresh) void apiClient.post("/auth/logout/", { refresh }).catch(() => undefined);
    clearTokens();
    cache.clear();
    useCartStore.getState().setCartCount(0);
    setUser(null);
    router.push("/login");
  }, [router, cache]);

  const value: AuthContextValue = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an <AuthProvider>");
  }
  return ctx;
}

/** Narrow a caught error down to a friendly message for auth forms. */
export function getAuthErrorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    if (error.response?.status === 401) {
      return "Invalid email or password.";
    }
    const detail =
      error.response?.data?.detail ??
      error.response?.data?.non_field_errors?.[0];
    if (typeof detail === "string") return detail;
  }
  return "Something went wrong. Please try again.";
}
