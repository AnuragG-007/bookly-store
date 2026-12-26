"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { apiErrorMessage } from "@/lib/api/errors";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Check, Loader2, TriangleAlert, X } from "lucide-react";
import apiClient from "@/lib/api/client";
import type { Book } from "@/lib/types";

const rentalSchema = z.object({
  rental_days: z
    .number({ invalid_type_error: "Enter a number of days" })
    .int("Enter a whole number")
    .min(1, "Minimum 1 day")
    .max(180, "Maximum 180 days"),
});
type RentalFormValues = z.infer<typeof rentalSchema>;

interface RentalModalProps {
  book: Book;
  onClose: () => void;
}

export function RentalModal({ book, onClose }: RentalModalProps) {
  const cache = useQueryClient();
  const dialog = useRef<HTMLDialogElement>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RentalFormValues>({
    resolver: zodResolver(rentalSchema),
    defaultValues: { rental_days: 7 },
  });

  const rentalDays = watch("rental_days");
  const dailyRate = Number(book.rental_price) || 0;
  const total = Number.isFinite(rentalDays) ? rentalDays * dailyRate : 0;

  const createRental = useMutation({
    mutationFn: (values: RentalFormValues) =>
      apiClient.post("/rentals/", {
        book_id: book.id,
        rental_days: values.rental_days,
      }),
    onSuccess: () => {
      cache.invalidateQueries();

    },
  });

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog ref={dialog} aria-labelledby="rental-dialog-title"
      onCancel={event => { event.preventDefault(); if (!createRental.isPending) onClose(); }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-md backdrop:bg-slate-900/50">
        {createRental.isSuccess ? (
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <Check className="h-6 w-6" />
            </span>
            <h2 id="rental-dialog-title" className="font-semibold text-slate-900">Rental confirmed</h2>
            <Link className="rounded bg-emerald-950 px-4 py-2 text-sm text-white" href="/rentals">View my rentals</Link>
            <button className="text-sm underline" onClick={onClose}>Continue browsing</button>
          </div>
        ) : (
          <>
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 id="rental-dialog-title" className="text-lg font-bold text-slate-900">
                  Rent this book
                </h2>
                <p className="mt-0.5 line-clamp-1 text-sm text-slate-500">
                  {book.title}
                </p>
              </div>
              <button
                onClick={onClose}
                disabled={createRental.isPending}
                className="rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit((values) => createRental.mutate(values))}
              className="space-y-4"
            >
              <div>
                <label
                  htmlFor="rental_days"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Number of days
                </label>
                <input
                  id="rental_days"
                  type="number"
                  min={1}
                  max={180}
                  {...register("rental_days", { valueAsNumber: true })}
                  className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
                    errors.rental_days
                      ? "border-red-300 focus:border-red-400"
                      : "border-slate-200 focus:border-indigo-400"
                  }`}
                />
                {errors.rental_days ? (
                  <p className="mt-1.5 text-xs text-red-600">
                    {errors.rental_days.message}
                  </p>
                ) : (
                  <p className="mt-1.5 text-xs text-slate-500">
                    Between 1 and 180 days.
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3.5 py-3 text-sm">
                <span className="text-slate-500">Estimated total</span>
                <span className="font-semibold text-slate-900">
                  ${total.toFixed(2)}
                </span>
              </div>

              {createRental.isError && (
                <div className="flex items-center gap-2 rounded-lg bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
                  <TriangleAlert className="h-4 w-4 shrink-0" />
                  {apiErrorMessage(createRental.error, "Couldn’t reserve this book. Try again.")}
                </div>
              )}

              <button
                type="submit"
                disabled={createRental.isPending}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {createRental.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                {createRental.isPending ? "Confirming…" : "Confirm rental"}
              </button>
            </form>
          </>
        )}
    </dialog>
  );
}

export default RentalModal;
