"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Check, Loader2, Plus } from "lucide-react";
import { AxiosError } from "axios";
import apiClient from "@/lib/api/client";
import { useCartStore } from "@/lib/store/useCartStore";
import type { Author, Book, Category } from "@/lib/types";

// A small, deterministic set of cover gradients — picked per-book from a hash
// of its id, so the catalog reads as varied rather than every placeholder
// looking identical.
const COVER_GRADIENTS = [
  "from-indigo-500 to-violet-600",
  "from-emerald-500 to-teal-600",
  "from-amber-500 to-orange-600",
  "from-rose-500 to-pink-600",
  "from-sky-500 to-blue-600",
  "from-fuchsia-500 to-purple-600",
];

function gradientFor(id: string): string {
  const sum = id.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return COVER_GRADIENTS[sum % COVER_GRADIENTS.length];
}

function nameOf(entity: Category | Author | string | undefined): string {
  if (!entity) return "Unknown";
  return typeof entity === "string" ? entity : entity.name;
}

interface BookCardProps {
  book: Book;
}

export function BookCard({ book }: BookCardProps) {
  const cache = useQueryClient();
  const [justAdded, setJustAdded] = useState(false);
  const incrementCartCount = useCartStore((s) => s.incrementCartCount);

  const inStock = book.stock_quantity > 0;
  const canQuickAdd = book.sale_available && inStock;

  const quickAdd = useMutation({
    mutationFn: () =>
      apiClient.post("/cart/items/", { book_id: book.id, quantity: 1 }),
    onSuccess: () => {
      cache.invalidateQueries({ queryKey: ["cart"] });
      incrementCartCount(1);
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 1800);
    },
  });

  const errorMessage =
    quickAdd.error instanceof AxiosError && quickAdd.error.response?.status === 401
      ? "Log in to add to cart"
      : quickAdd.isError
      ? "Couldn't add to cart"
      : null;

  return (
    <div className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      <Link href={`/books/${book.id}`} className="block">
        <div
          className={`relative flex aspect-[3/4] items-center justify-center bg-gradient-to-br ${gradientFor(
            book.id
          )}`}
        >
          {book.cover_image ? <img src={book.cover_image} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" /> : <BookOpen className="h-10 w-10 text-white/30" />}
          <span className="absolute inset-x-3 bottom-3 line-clamp-2 text-center font-serif text-sm font-semibold leading-snug text-white drop-shadow">
            {book.title}
          </span>

          {/* Availability badges */}
          <div className="absolute left-2 top-2 flex flex-col gap-1">
            {book.sale_available && (
              <span className="rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 shadow-sm ring-1 ring-inset ring-indigo-100">
                For Sale
              </span>
            )}
            {book.rent_available && (
              <span className="rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-violet-700 shadow-sm ring-1 ring-inset ring-violet-100">
                For Rent
              </span>
            )}
          </div>

          {/* Stock pill */}
          <span
            className={`absolute right-2 top-2 rounded-full px-2 py-0.5 text-[11px] font-semibold shadow-sm ring-1 ring-inset ${
              inStock
                ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                : "bg-rose-50 text-rose-600 ring-rose-200"
            }`}
          >
            {inStock ? "In Stock" : "Out of Stock"}
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-3.5">
        <div>
          <Link href={`/books/${book.id}`}>
            <h3 className="line-clamp-1 text-sm font-semibold text-slate-900 hover:text-indigo-600">
              {book.title}
            </h3>
          </Link>
          <p className="line-clamp-1 text-xs text-slate-500">
            {nameOf(book.author)}
          </p>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2">
          <div>
            {book.sale_available && (
              <p className="text-base font-bold text-slate-900">
                ${Number(book.price).toFixed(2)}
              </p>
            )}
            {book.rent_available && (
              <p className="text-xs text-slate-500">
                ${Number(book.rental_price).toFixed(2)}/day
              </p>
            )}
          </div>

          {canQuickAdd && (
            <button
              onClick={(e) => {
                e.preventDefault();
                quickAdd.mutate();
              }}
              disabled={quickAdd.isPending}
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold shadow-sm transition-colors disabled:cursor-not-allowed disabled:opacity-70 ${
                justAdded
                  ? "bg-emerald-500 text-white"
                  : "bg-indigo-600 text-white hover:bg-indigo-700"
              }`}
            >
              {quickAdd.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : justAdded ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              {justAdded ? "Added" : "Quick Add"}
            </button>
          )}
        </div>

        {errorMessage && (
          <p className="text-[11px] text-rose-600">{errorMessage}</p>
        )}
      </div>
    </div>
  );
}

export default BookCard;
