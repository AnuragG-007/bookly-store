"use client";

import { useQuery } from "@tanstack/react-query";
import apiClient from "@/lib/api/client";
import type { Cart } from "@/lib/types";
import { useAuth } from "@/providers/AuthProvider";

export function useCart() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["cart", user?.id],
    enabled: Boolean(user),
    queryFn: async ({ signal }) => (await apiClient.get<Cart>("/cart/", { signal })).data,
  });
}
