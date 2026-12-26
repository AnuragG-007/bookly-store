"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarClock,
  Check,
  ChevronLeft,
  Loader2,
  Minus,
  Plus,
  ShoppingCart,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";
import apiClient from "@/lib/api/client";
import { AccountPrompt } from "@/components/auth/AccountPrompt";
import { apiErrorMessage } from "@/lib/api/errors";
import { useAuth } from "@/providers/AuthProvider";
import { BookCover } from "@/components/books/BookCover";
import { RentalModal } from "@/components/books/RentalModal";
import type { Author, Book, Category, Publisher } from "@/lib/types";

function nameOf(
  entity: Category | Author | Publisher | string | undefined
): string | undefined {
  if (!entity) return undefined;
  return typeof entity === "string" ? entity : entity.name;
}

// -----------------------------------------------------------------------
// Purchase card
// -----------------------------------------------------------------------

function PurchaseCard({ book }: { book: Book }) {
  const [quantity, setQuantity] = useState(1);
  const { isLoading, isAuthenticated } = useAuth();
  const cache = useQueryClient();

  const inStock = book.stock_quantity > 0;
  const canPurchase = book.sale_available && inStock;

  const addToCart = useMutation({
    mutationFn: () =>
      apiClient.post("/cart/items/", { book_id: book.id, quantity }),
    onSuccess: () => {
      cache.invalidateQueries({ queryKey: ["cart"] });
    },
  });

  const justAdded = addToCart.isSuccess;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
        <ShoppingCart className="h-4 w-4 text-indigo-600" />
        Purchase
      </div>

      {book.sale_available ? (
        <>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            ${Number(book.price).toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {inStock
              ? `${book.stock_quantity} in stock`
              : "Currently out of stock"}
          </p>

          {canPurchase && !isLoading && !isAuthenticated && <AccountPrompt action="buy this book" />}
          {canPurchase && isAuthenticated && <div className="mt-4 flex items-center gap-3">
            <div className="flex items-center rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={!canPurchase}
                className="flex h-9 w-9 items-center justify-center text-slate-500 transition-colors hover:bg-slate-50 disabled:opacity-40"
                aria-label="Decrease quantity"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-10 text-center text-sm font-medium text-slate-900">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() =>
                  setQuantity((q) => Math.min(book.stock_quantity, q + 1))
                }
                disabled={!canPurchase || quantity >= book.stock_quantity}
                className="flex h-9 w-9 items-center justify-center text-slate-500 transition-colors hover:bg-slate-50 disabled:opacity-40"
                aria-label="Increase quantity"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              onClick={() => addToCart.mutate()}
              disabled={!canPurchase || addToCart.isPending}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                justAdded
                  ? "bg-emerald-500"
                  : "bg-indigo-600 hover:bg-indigo-700"
              }`}
            >
              {addToCart.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : justAdded ? (
                <Check className="h-4 w-4" />
              ) : (
                <ShoppingCart className="h-4 w-4" />
              )}
              {justAdded ? "Added to cart" : "Add to Cart"}
            </button>
          </div>}

          {justAdded && <Link className="mt-3 inline-block text-sm font-semibold text-emerald-900 underline" href="/cart">View cart</Link>}
          {addToCart.isError && (
            <p className="mt-2 text-xs text-rose-600" role="alert">
              {apiErrorMessage(addToCart.error, "Couldn’t add this book to your cart. Try again.")}
            </p>
          )}
        </>
      ) : (
        <p className="mt-3 text-sm text-slate-500">
          This book isn't available for purchase.
        </p>
      )}
    </div>
  );
}

// -----------------------------------------------------------------------
// Rental card
// -----------------------------------------------------------------------

function RentalCard({ book }: { book: Book }) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { isLoading, isAuthenticated } = useAuth();

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
        <CalendarClock className="h-4 w-4 text-violet-600" />
        Rental
      </div>

      {book.rent_available ? (
        <>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            ${Number(book.rental_price).toFixed(2)}
            <span className="text-base font-medium text-slate-400"> / day</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {book.stock_quantity > 0 ? "Rent for 1 to 180 days." : "Currently out of stock"}
          </p>

          {book.stock_quantity > 0 && !isLoading && !isAuthenticated && <AccountPrompt action="rent this book" />}
          {book.stock_quantity > 0 && isAuthenticated && <button
            onClick={() => setIsModalOpen(true)}
            disabled={book.stock_quantity === 0}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CalendarClock className="h-4 w-4" />
            Rent This Book
          </button>}
        </>
      ) : (
        <p className="mt-3 text-sm text-slate-500">
          This book isn't available for rent.
        </p>
      )}

      {isModalOpen && isAuthenticated && (
        <RentalModal book={book} onClose={() => setIsModalOpen(false)} />
      )}
    </div>
  );
}

// -----------------------------------------------------------------------
// Page
// -----------------------------------------------------------------------

export default function BookDetailPage() {
  const params = useParams<{ id: string }>();
  const bookId = params.id;

  const {
    data: book,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["book", bookId],
    queryFn: async () => {
      const { data } = await apiClient.get<Book>(`/books/${bookId}/`);
      return data;
    },
    enabled: !!bookId,
  });

  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-7xl items-center justify-center px-4 py-24">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );
  }

  if (isError || !book) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-24 text-center">
        <TriangleAlert className="mx-auto h-8 w-8 text-rose-400" />
        <p className="mt-3 font-semibold text-slate-900">
          Couldn't find that book
        </p>
        <Link
          href="/books"
          className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to catalog
        </Link>
      </div>
    );
  }

  const categoryName = nameOf(book.category);
  const publisherName = nameOf(book.publisher);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/books"
        className="mb-6 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-900"
      >
        <ChevronLeft className="h-4 w-4" />
        Back to catalog
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
        {/* Meta panel */}
        <div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-[220px_1fr]">
            <div className="shop-detail-cover"><BookCover book={book} /></div>

            <div>
              {categoryName && (
                <span className="inline-flex rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-100">
                  {categoryName}
                </span>
              )}
              <h1 className="mt-3 font-serif text-3xl font-bold text-slate-900">
                {book.title}
              </h1>
              <p className="mt-1.5 text-slate-500">
                by {nameOf(book.author) ?? "Unknown author"}
              </p>

              <p className="mt-4 whitespace-pre-line text-slate-700">{book.description}</p>
              <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                <div>
                  <dt className="text-slate-400">ISBN</dt>
                  <dd className="font-medium text-slate-800">{book.isbn}</dd>
                </div>
                <div>
                  <dt className="text-slate-400">Publisher</dt>
                  <dd className="font-medium text-slate-800">
                    {publisherName ?? "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Stock</dt>
                  <dd className="font-medium text-slate-800">
                    {book.stock_quantity} unit
                    {book.stock_quantity === 1 ? "" : "s"}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-400">Availability</dt>
                  <dd className="flex gap-1.5">
                    {book.sale_available && (
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                        For Sale
                      </span>
                    )}
                    {book.rent_available && (
                      <span className="rounded-full bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-700">
                        For Rent
                      </span>
                    )}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>

        {/* Action panel */}
        <div className="space-y-4">
          <PurchaseCard book={book} />
          <RentalCard book={book} />
        </div>
      </div>
    </div>
  );
}
