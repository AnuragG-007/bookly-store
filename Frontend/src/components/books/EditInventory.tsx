"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "@/lib/api/client";
import { apiErrorMessage } from "@/lib/api/errors";
import type { Book } from "@/lib/types";

export function EditInventory({ book }: { book: Book }) {
  const [open, setOpen] = useState(false);
  return open ? <InventoryForm book={book} close={() => setOpen(false)} /> : (
    <button type="button" onClick={() => setOpen(true)} className="text-emerald-950 underline"
      aria-label={`Edit inventory for ${book.title}`}>Edit</button>
  );
}

function InventoryForm({ book, close }: { book: Book; close: () => void }) {
  const cache = useQueryClient();
  const [confirmedStock] = useState(book.stock_quantity);
  const save = useMutation({
    mutationFn: (values: FormData) => {
      const stock = Number(values.get("stock"));
      return apiClient.patch(`/books/${book.id}/`, {
        price: values.get("price"),
        rental_price: values.get("rental_price"),
        sale_available: values.has("sale"),
        rent_available: values.has("rent"),
        ...(stock !== confirmedStock && { stock_quantity: stock, expected_stock_quantity: confirmedStock }),
      });
    },
    onSuccess: async () => {
      await Promise.all([
        cache.invalidateQueries({ queryKey: ["seller-books"] }),
        cache.invalidateQueries({ queryKey: ["books"] }),
        cache.invalidateQueries({ queryKey: ["book", book.id] }),
        cache.invalidateQueries({ queryKey: ["cart"] }),
      ]);
      close();
    },
    onError: () => cache.invalidateQueries({ queryKey: ["seller-books"] }),
  });

  return (
    <form className="min-w-44 space-y-2" onSubmit={event => {
      event.preventDefault();
      save.mutate(new FormData(event.currentTarget));
    }}>
      <label className="block text-xs">Stock
        <input className="block w-full rounded border p-1" name="stock" type="number" min="0" max="2147483647"
          step="1" required defaultValue={confirmedStock} />
      </label>
      <label className="block text-xs">Sale price ($)
        <input className="block w-full rounded border p-1" name="price" type="number" min="0" max="99999999.99"
          step="0.01" required defaultValue={book.price} />
      </label>
      <label className="block text-xs">Rental price per day ($)
        <input className="block w-full rounded border p-1" name="rental_price" type="number" min="0" max="99999999.99"
          step="0.01" required defaultValue={book.rental_price} />
      </label>
      <label className="flex gap-2 text-xs"><input type="checkbox" name="sale" defaultChecked={book.sale_available} /> For sale</label>
      <label className="flex gap-2 text-xs"><input type="checkbox" name="rent" defaultChecked={book.rent_available} /> For rent</label>
      {save.isError && <p role="alert" className="text-xs text-rose-700">
        {apiErrorMessage(save.error, "Could not update this listing. Try again.")}
      </p>}
      <div className="flex gap-2">
        <button type="submit" className="rounded bg-emerald-950 px-2 py-1 text-white" disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Save"}
        </button>
        <button type="button" className="underline" onClick={close} disabled={save.isPending}>Cancel</button>
      </div>
    </form>
  );
}
