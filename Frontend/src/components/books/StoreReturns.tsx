"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import apiClient from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api/errors";
import type { Rental } from "@/lib/types";
import { RequireAccount } from "@/components/auth/AccountPrompt";

function ReturnRow({ rental }: { rental: Rental }) {
  const cache = useQueryClient();
  const confirmation = useMutation({
    mutationFn: () => apiClient.post(`/rentals/${rental.id}/confirm-return/`),
    onSuccess: () => cache.invalidateQueries(),
  });
  return (
    <li className="rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="font-serif text-xl">{rental.book.title}</h2>
      <p className="mb-3 text-sm text-slate-600">Requested by {rental.user_email}</p>
      <button type="button" onClick={() => confirmation.mutate()} disabled={confirmation.isPending}
        className="rounded-lg bg-emerald-950 px-3 py-2 text-sm text-white disabled:opacity-60">
        {confirmation.isPending ? "Confirming…" : "Confirm book received"}
      </button>
      {confirmation.isError && <p role="alert" className="mt-2 text-sm text-rose-700">
        {apiErrorMessage(confirmation.error, "Could not confirm this return. Try again.")}
      </p>}
    </li>
  );
}

function ReturnQueue() {
  const requests = useQuery({
    queryKey: ["store-rental-returns"],
    queryFn: async ({ signal }) => (await apiClient.get<Rental[]>("/rentals/store/", { signal })).data,
  });
  return (
    <section className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="font-serif text-3xl">Rental returns</h1>
      <p className="mb-6 mt-2 text-slate-600">Confirm a return once you have the book back. This adds one copy to stock.</p>
      {requests.isLoading && <p role="status">Loading return requests…</p>}
      {requests.isError && <p role="alert">{apiErrorMessage(requests.error, "Could not load return requests.")}{" "}
        <button className="underline" onClick={() => requests.refetch()}>Try again</button>
      </p>}
      {requests.data?.length === 0 && <p>No return requests are waiting for confirmation.</p>}
      {requests.data && <ul className="space-y-3">{requests.data.map(rental => <ReturnRow key={rental.id} rental={rental} />)}</ul>}
    </section>
  );
}

export function StoreReturns() {
  return <RequireAccount action="manage rental returns"><ReturnQueue /></RequireAccount>;
}
