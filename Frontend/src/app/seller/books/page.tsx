"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookOpen,
  Loader2,
  Plus,
  TriangleAlert,
  X,
} from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { EditInventory } from "@/components/books/EditInventory";
import { apiErrorMessage } from "@/lib/api/errors";
import apiClient from "@/lib/api/client";
import { extractResults } from "@/lib/utils/extractResults";
import type { Author, Book, Category, Publisher } from "@/lib/types";

function nameOf(entity: Category | Author | Publisher | string): string {
  return typeof entity === "string" ? entity : entity.name;
}

// ---------------------------------------------------------------------------
// Data hooks
// ---------------------------------------------------------------------------

function useSellerBooks() {
  const { user } = useAuth();
  const seller = user?.seller_profile?.id;
  return useQuery({
    queryKey: ["seller-books", seller],
    enabled: Boolean(seller),
    queryFn: async () => {
      const { data } = await apiClient.get("/books/", { params: { seller } });
      return extractResults<Book>(data);
    },
  });
}

function useOptionLists() {
  const categories = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data } = await apiClient.get("/books/categories/");
      return extractResults<Category>(data);
    },
  });
  const authors = useQuery({
    queryKey: ["authors"],
    queryFn: async () => {
      const { data } = await apiClient.get("/books/authors/");
      return extractResults<Author>(data);
    },
  });
  const publishers = useQuery({
    queryKey: ["publishers"],
    queryFn: async () => {
      const { data } = await apiClient.get("/books/publishers/");
      return extractResults<Publisher>(data);
    },
  });
  return { categories, authors, publishers };
}

// ---------------------------------------------------------------------------
// Add New Book form
// ---------------------------------------------------------------------------

const addBookSchema = z.object({
  description: z.string().trim().min(1, "Description is required"),
  title: z.string().min(1, "Title is required"),
  isbn: z.string().min(1, "ISBN is required"),
  price: z.coerce.number().min(0, "Must be 0 or more"),
  rental_price: z.coerce.number().min(0, "Must be 0 or more"),
  stock_quantity: z.coerce.number().int().min(0, "Must be 0 or more"),
  sale_available: z.boolean(),
  rent_available: z.boolean(),
  category: z.string().min(1, "Category is required"),
  author: z.string().min(1, "Author is required"),
  publisher: z.string().min(1, "Publisher is required"),
});
type AddBookFormValues = z.infer<typeof addBookSchema>;

function CreateReference({ resource, label, onCreate }: {
  resource: "authors" | "categories" | "publishers";
  label: string;
  onCreate: (id: string) => void;
}) {
  const [name, setName] = useState("");
  const cache = useQueryClient();
  const create = useMutation({
    mutationFn: async () => (await apiClient.post<{ id: string }>(`/books/${resource}/`, { name: name.trim() })).data,
    onSuccess: async record => {
      await cache.invalidateQueries({ queryKey: [resource] });
      onCreate(record.id);
      setName("");
    },
  });
  return <details className="mt-2 text-sm">
    <summary className="cursor-pointer text-emerald-800">Add a new {label}</summary>
    <div className="mt-2 flex gap-2">
      <input aria-label={`New ${label} name`} value={name} onChange={event => setName(event.target.value)}
        className="min-w-0 flex-1 rounded border p-2" placeholder="Name" />
      <button type="button" disabled={!name.trim() || create.isPending} onClick={() => create.mutate()}
        className="rounded border px-3 disabled:opacity-50">Add</button>
    </div>
    {create.isError && <p role="alert">Could not add this {label}. Check the name and try again.</p>}
  </details>;
}

function AddBookPanel({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const { categories, authors, publishers } = useOptionLists();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<AddBookFormValues>({
    resolver: zodResolver(addBookSchema),
    defaultValues: {
      title: "",
      description: "",
      isbn: "",
      price: 0,
      rental_price: 0,
      stock_quantity: 0,
      sale_available: true,
      rent_available: false,
      category: "",
      author: "",
      publisher: "",
    },
  });

  const createBook = useMutation({
    mutationFn: (values: AddBookFormValues) =>
      apiClient.post("/books/", {
        title: values.title,
        description: values.description,
        isbn: values.isbn,
        // DRF DecimalFields expect string-formatted decimals on the wire.
        price: values.price.toFixed(2),
        rental_price: values.rental_price.toFixed(2),
        stock_quantity: values.stock_quantity,
        sale_available: values.sale_available,
        rent_available: values.rent_available,
        category_id: values.category,
        author_id: values.author,
        publisher_id: values.publisher,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["seller-books"] });
      queryClient.invalidateQueries({ queryKey: ["books"] });
      onClose();
    },
  });

  const saleAvailable = watch("sale_available");
  const rentAvailable = watch("rent_available");

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-md">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-lg font-bold text-slate-900">Add new book</h2>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit((values) => createBook.mutate(values))}
          className="flex-1 space-y-4 overflow-y-auto px-5 py-5"
        >
          <label className="block text-sm">Description<textarea required {...register("description")} className="mt-1 block w-full rounded border p-2" /></label>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Title
            </label>
            <input
              {...register("title")}
              placeholder="The Great Gatsby"
              className={`w-full rounded-lg border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
                errors.title ? "border-red-300" : "border-slate-200 focus:border-indigo-400"
              }`}
            />
            {errors.title && (
              <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              ISBN
            </label>
            <input
              {...register("isbn")}
              placeholder="9780743273565"
              className={`w-full rounded-lg border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
                errors.isbn ? "border-red-300" : "border-slate-200 focus:border-indigo-400"
              }`}
            />
            {errors.isbn && (
              <p className="mt-1 text-xs text-red-600">{errors.isbn.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Sale price ($)
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                {...register("price")}
                className={`w-full rounded-lg border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
                  errors.price ? "border-red-300" : "border-slate-200 focus:border-indigo-400"
                }`}
              />
              {errors.price && (
                <p className="mt-1 text-xs text-red-600">{errors.price.message}</p>
              )}
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Rent / day ($)
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                {...register("rental_price")}
                className={`w-full rounded-lg border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
                  errors.rental_price ? "border-red-300" : "border-slate-200 focus:border-indigo-400"
                }`}
              />
              {errors.rental_price && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.rental_price.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Stock quantity
            </label>
            <input
              type="number"
              min={0}
              {...register("stock_quantity")}
              className={`w-full rounded-lg border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
                errors.stock_quantity ? "border-red-300" : "border-slate-200 focus:border-indigo-400"
              }`}
            />
            {errors.stock_quantity && (
              <p className="mt-1 text-xs text-red-600">
                {errors.stock_quantity.message}
              </p>
            )}
          </div>

          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                {...register("sale_available")}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500/40"
              />
              Available for sale
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                {...register("rent_available")}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500/40"
              />
              Available for rent
            </label>
          </div>
          {!saleAvailable && !rentAvailable && (
            <p className="text-xs text-amber-600">
              Enable at least one of sale or rent so buyers can find this book.
            </p>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Category
            </label>
            <select
              {...register("category")}
              className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
                errors.category ? "border-red-300" : "border-slate-200 focus:border-indigo-400"
              }`}
            >
              <option value="">Select a category…</option>
              {categories.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <CreateReference resource="categories" label="category" onCreate={id => setValue("category", id, { shouldValidate: true })} />
            {errors.category && (
              <p className="mt-1 text-xs text-red-600">{errors.category.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Author
            </label>
            <select
              {...register("author")}
              className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
                errors.author ? "border-red-300" : "border-slate-200 focus:border-indigo-400"
              }`}
            >
              <option value="">Select an author…</option>
              {authors.data?.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            <CreateReference resource="authors" label="author" onCreate={id => setValue("author", id, { shouldValidate: true })} />
            {errors.author && (
              <p className="mt-1 text-xs text-red-600">{errors.author.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Publisher
            </label>
            <select
              required {...register("publisher")}
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            >
              <option value="">Select a publisher</option>
              {publishers.data?.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <CreateReference resource="publishers" label="publisher" onCreate={id => setValue("publisher", id, { shouldValidate: true })} />
          </div>

          {createBook.isError && (
            <div className="flex items-center gap-2 rounded-lg bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              <TriangleAlert className="h-4 w-4 shrink-0" />
              {apiErrorMessage(createBook.error, "Couldn’t save this book. Check the fields and try again.")}
            </div>
          )}
        </form>

        <div className="border-t border-slate-100 px-5 py-4">
          <button
            onClick={handleSubmit((values) => createBook.mutate(values))}
            disabled={createBook.isPending}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {createBook.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {createBook.isPending ? "Saving…" : "Save book"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Inventory table
// ---------------------------------------------------------------------------

function StatusPills({ book }: { book: Book }) {
  const inStock = book.stock_quantity > 0;
  return (
    <div className="flex flex-wrap gap-1.5">
      <span
        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
          inStock
            ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
            : "bg-rose-50 text-rose-600 ring-rose-200"
        }`}
      >
        {inStock ? "In Stock" : "Out of Stock"}
      </span>
      {book.sale_available && (
        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-100">
          For Sale
        </span>
      )}
      {book.rent_available && (
        <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700 ring-1 ring-inset ring-violet-100">
          For Rent
        </span>
      )}
    </div>
  );
}

export default function SellerInventoryPage() {
  const { data: books, isLoading, isError } = useSellerBooks();
  const [isPanelOpen, setIsPanelOpen] = useState(false);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Inventory</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage the books listed under your store.
          </p>
        </div>
        <button
          onClick={() => setIsPanelOpen(true)}
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add New Book
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        {isLoading && (
          <div className="flex items-center gap-2 p-6 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading your inventory…
          </div>
        )}

        {isError && (
          <div className="flex items-center gap-2 p-6 text-sm text-rose-700">
            <TriangleAlert className="h-4 w-4" />
            Couldn't load your inventory right now.
          </div>
        )}

        {!isLoading && !isError && books?.length === 0 && (
          <div className="p-10 text-center">
            <BookOpen className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-3 font-semibold text-slate-900">
              No books listed yet
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Add your first book to start selling on BookHub.
            </p>
          </div>
        )}

        {!isLoading && !isError && books && books.length > 0 && (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Title</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Price</th>
                <th className="px-4 py-3 font-medium">Stock</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {books.map((book) => (
                <tr key={book.id} className="transition-colors hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <p className="line-clamp-1 font-medium text-slate-900">
                      {book.title}
                    </p>
                    <p className="text-xs text-slate-400">{book.isbn}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {nameOf(book.category)}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    ${Number(book.price).toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {book.stock_quantity}
                  </td>
                  <td className="px-4 py-3">
                    <StatusPills book={book} />
                  </td>
                  <td className="px-4 py-3 align-top"><EditInventory book={book} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {isPanelOpen && (
        <AddBookPanel onClose={() => setIsPanelOpen(false)} />
      )}
    </div>
  );
}
