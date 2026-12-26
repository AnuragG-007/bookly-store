"use client";

import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Loader2, Minus, Plus, Trash2 } from "lucide-react";
import { apiErrorMessage } from "@/lib/api/errors";
import apiClient from "@/lib/api/client";
import type { CartItem } from "@/lib/types";

function nameOf(entity: CartItem["book"]["author"]): string {
  return typeof entity === "string" ? entity : entity.name;
}

export function CartItemRow({ item }: { item: CartItem }) {
  const queryClient = useQueryClient();

  const updateQuantity = useMutation({
    mutationFn: (quantity: number) =>
      apiClient.patch(`/cart/items/${item.id}/`, { quantity }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });

  const removeItem = useMutation({
    mutationFn: () => apiClient.delete(`/cart/items/${item.id}/`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });

  const isBusy = updateQuantity.isPending || removeItem.isPending;
  const unitPrice = Number(item.book.price);

  return (
    <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 py-4 last:border-b-0">
      <Link
        href={`/books/${item.book.id}`}
        className="flex h-20 w-16 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600"
      >
        <BookOpen className="h-6 w-6 text-white/40" />
      </Link>

      <div className="min-w-0 flex-1">
        <Link
          href={`/books/${item.book.id}`}
          className="line-clamp-1 text-sm font-semibold text-slate-900 hover:text-indigo-600"
        >
          {item.book.title}
        </Link>
        <p className="line-clamp-1 text-xs text-slate-500">
          {nameOf(item.book.author)}
        </p>
        <p className="mt-1 text-sm text-slate-600">
          ${unitPrice.toFixed(2)} <span className="text-slate-400">each</span>
        </p>
      </div>

      <div className="flex items-center rounded-lg border border-slate-200">
        <button
          type="button"
          onClick={() => updateQuantity.mutate(Math.max(1, item.quantity - 1))}
          disabled={isBusy || item.quantity <= 1}
          className="flex h-8 w-8 items-center justify-center text-slate-500 transition-colors hover:bg-slate-50 disabled:opacity-40"
          aria-label="Decrease quantity"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="w-8 text-center text-sm font-medium text-slate-900">
          {updateQuantity.isPending ? (
            <Loader2 className="mx-auto h-3.5 w-3.5 animate-spin text-slate-400" />
          ) : (
            item.quantity
          )}
        </span>
        <button
          type="button"
          onClick={() => updateQuantity.mutate(item.quantity + 1)}
          disabled={isBusy}
          className="flex h-8 w-8 items-center justify-center text-slate-500 transition-colors hover:bg-slate-50 disabled:opacity-40"
          aria-label="Increase quantity"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      <p className="w-20 shrink-0 text-right text-sm font-semibold text-slate-900">
        ${(Number(item.book.price) * item.quantity).toFixed(2)}
      </p>

      <button
        onClick={() => removeItem.mutate()}
        disabled={isBusy}
        className="shrink-0 rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
        aria-label="Remove item"
      >
        {removeItem.isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Trash2 className="h-4 w-4" />
        )}
      </button>
      {(updateQuantity.isError || removeItem.isError) && (
        <p className="basis-full text-sm text-rose-700" role="alert">
          {apiErrorMessage(updateQuantity.error ?? removeItem.error, "Could not update this item. Try again.")}
        </p>
      )}
    </div>
  );
}

export default CartItemRow;
