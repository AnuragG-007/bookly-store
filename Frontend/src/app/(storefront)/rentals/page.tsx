"use client";

import { RequireAccount } from "@/components/auth/AccountPrompt";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Loader2,
  TriangleAlert,
  Undo2,
} from "lucide-react";
import Link from "next/link";
import apiClient from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api/errors";
import { extractResults } from "@/lib/utils/extractResults";
import type { Author, Rental } from "@/lib/types";

function nameOf(entity: Author | string | undefined): string {
  if (!entity) return "Unknown author";
  return typeof entity === "string" ? entity : entity.name;
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

const STATUS_STYLES: Record<
  string,
  { label: string; className: string }
> = {
  ACTIVE: {
    label: "Active",
    className: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  },
  OVERDUE: {
    label: "Overdue",
    className: "bg-rose-50 text-rose-700 ring-rose-200",
  },
  RETURNED: {
    label: "Returned",
    className: "bg-slate-100 text-slate-600 ring-slate-200",
  },
};

function StatusBadge({ status }: { status: string }) {
  const style = STATUS_STYLES[status] ?? {
    label: status,
    className: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${style.className}`}
    >
      {style.label}
    </span>
  );
}

function useRentals() {
  return useQuery({
    queryKey: ["rentals"],
    queryFn: async () => {
      const { data } = await apiClient.get("/rentals/");
      return extractResults<Rental>(data);
    },
  });
}

function RentalCard({ rental }: { rental: Rental }) {
  const queryClient = useQueryClient();

  const pendingReturn = Boolean(rental.return_requested_at && !rental.returned_at);
  const canReturn = !pendingReturn && (rental.status === "ACTIVE" || rental.status === "OVERDUE");

  const returnBook = useMutation({
    mutationFn: () => apiClient.post(`/rentals/${rental.id}/return/`),
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
      <Link
        href={`/books/${rental.book.id}`}
        className="flex h-20 w-16 shrink-0 items-center justify-center self-start rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600"
      >
        <BookOpen className="h-6 w-6 text-white/40" />
      </Link>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/books/${rental.book.id}`}
            className="text-sm font-semibold text-slate-900 hover:text-indigo-600"
          >
            {rental.book.title}
          </Link>
          <StatusBadge status={pendingReturn ? "Return requested" : rental.status} />
        </div>
        <p className="mt-0.5 text-xs text-slate-500">
          {nameOf(rental.book.author)}
        </p>

        <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1.5 text-xs sm:grid-cols-4">
          <div>
            <p className="text-slate-400">Rented on</p>
            <p className="font-medium text-slate-700">
              {formatDate(rental.rental_date)}
            </p>
          </div>
          <div>
            <p className="text-slate-400">Due back</p>
            <p className="font-medium text-slate-700">
              {formatDate(rental.return_due_date)}
            </p>
          </div>
          <div>
            <p className="text-slate-400">Total fee</p>
            <p className="font-medium text-slate-700">
              ${Number(rental.rental_fee).toFixed(2)}
            </p>
          </div>
        </div>

        {rental.status === "RETURNED" && rental.returned_at && (
          <p className="mt-2 flex items-center gap-1 text-xs text-slate-500">
            <CheckCircle2 className="h-3.5 w-3.5 text-slate-400" />
            Returned {formatDate(rental.returned_at)}
          </p>
        )}
        {pendingReturn && <p className="mt-2 text-sm text-slate-600">Waiting for the seller to confirm they received the book.</p>}
      </div>

      {canReturn && (
        <button
          onClick={() => returnBook.mutate()}
          disabled={returnBook.isPending}
          className="flex shrink-0 items-center justify-center gap-2 self-start rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 sm:self-center"
        >
          {returnBook.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Undo2 className="h-4 w-4" />
          )}
          {returnBook.isPending ? "Requesting…" : "Request return"}
        </button>
      )}

      {returnBook.isError && (
        <p className="text-xs text-rose-600" role="alert">
          {apiErrorMessage(returnBook.error, "Couldn’t request this return. Try again.")}
        </p>
      )}
    </div>
  );
}

export default function RentalsPage() {
  return <RequireAccount action="view your rentals"><RentalsContent /></RequireAccount>;
}

function RentalsContent() {
  const { data: rentals, isLoading, isError } = useRentals();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center gap-2">
        <CalendarClock className="h-5 w-5 text-violet-600" />
        <h1 className="text-2xl font-bold text-slate-900">My rentals</h1>
      </div>

      {isLoading && (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl bg-slate-200"
            />
          ))}
        </div>
      )}

      {isError && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <TriangleAlert className="h-4 w-4" />
          Couldn't load your rentals right now.
        </div>
      )}

      {!isLoading && !isError && rentals?.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <CalendarClock className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-3 font-semibold text-slate-900">
            You don't have any rentals yet
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Rent a book from the catalog to see it tracked here.
          </p>
          <Link
            href="/books"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
          >
            Browse the catalog
          </Link>
        </div>
      )}

      {!isLoading && !isError && rentals && rentals.length > 0 && (
        <div className="space-y-4">
          {rentals.map((rental) => (
            <RentalCard key={rental.id} rental={rental} />
          ))}
        </div>
      )}
    </div>
  );
}
