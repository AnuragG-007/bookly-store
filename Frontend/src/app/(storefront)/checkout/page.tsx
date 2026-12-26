"use client";

import { RequireAccount } from "@/components/auth/AccountPrompt";

import { useRef, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Loader2,
  Package,
  TriangleAlert,
} from "lucide-react";
import apiClient from "@/lib/api/client";
import { useCart } from "@/lib/cart/useCart";
import { apiErrorMessage } from "@/lib/api/errors";
import type { CheckoutPayload, Order } from "@/lib/types";

// All fields are optional on the backend — validated only when provided, so
// someone can check out with just a subset filled in (e.g. digital-only
// orders, or pickup rather than shipping).
const checkoutSchema = z.object({
  shipping_address: z.string().trim().min(1).max(500),
  city: z.string().trim().min(1).max(100),
  state: z.string().trim().max(100),
  postal_code: z.string().trim().max(20),
  country: z.string().trim().min(1).max(100),
});
type CheckoutFormValues = z.infer<typeof checkoutSchema>;

function OrderSuccessView({ order }: { order: Order }) {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
        <CheckCircle2 className="h-7 w-7" />
      </span>
      <h1 className="mt-5 text-2xl font-bold text-slate-900">
        Order confirmed
      </h1>
      <p className="mt-2 text-sm text-slate-500">
        Your order has been saved. You can find the receipt in your order history.
      </p>

      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5 text-left shadow-sm">
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-500">Order ID</span>
          <span className="font-mono font-medium text-slate-800">
            {order.id}
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between text-sm">
          <span className="text-slate-500">Status</span>
          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
            {order.status}
          </span>
        </div>
        <div className="my-3 h-px bg-slate-100" />
        <div className="flex items-center justify-between text-base font-bold text-slate-900">
          <span>Amount due</span>
          <span>${Number(order.total_amount).toFixed(2)}</span>
        </div>
      </div>

      <div className="mt-6 flex justify-center gap-3">
        <Link
          href="/books"
          className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
        >
          Continue shopping
        </Link>
        <Link
          href="/orders"
          className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700"
        >
          View my orders
        </Link>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return <RequireAccount action="check out"><CheckoutContent /></RequireAccount>;
}

function CheckoutContent() {
  const { data: cart, isLoading: cartLoading, isError: cartError, refetch } = useCart();
  const queryClient = useQueryClient();
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const checkoutKey = useRef<string | null>(null);

  const {
    register,
    handleSubmit,
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { shipping_address: "", city: "", state: "", postal_code: "", country: "" },
  });

  const checkout = useMutation({
    mutationFn: (payload: CheckoutPayload) =>
      apiClient.post<Order>("/orders/checkout/", payload),
    onSuccess: ({ data }) => {
      setCompletedOrder(data);
      queryClient.invalidateQueries();
    },
  });

  function onSubmit(values: CheckoutFormValues) {
    checkoutKey.current ??= crypto.randomUUID();
    checkout.mutate({
      checkout_key: checkoutKey.current,
      shipping_address: values.shipping_address,
      shipping_city: values.city,
      shipping_state: values.state,
      shipping_postal_code: values.postal_code,
      shipping_country: values.country,
    });
  }

  if (completedOrder) {
    return <OrderSuccessView order={completedOrder} />;
  }

  if (cartError) {
    return <section className="mx-auto max-w-xl p-10"><p role="alert">Could not load your cart.</p><button className="underline" onClick={() => refetch()}>Try again</button></section>;
  }
  if (!cartLoading && !cart?.items.length) {
    return <section className="mx-auto max-w-xl p-10"><h1 className="font-serif text-2xl">Your cart is empty</h1><Link className="underline" href="/books">Browse books</Link></section>;
  }
  const total = Number(cart?.total_price ?? 0);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-slate-900">Checkout</h1>
      <p className="mt-1 text-sm text-slate-500">
        Payment is due on delivery. Confirm your delivery details to place your order.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div>
            <label
              htmlFor="shipping_address"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Shipping address{" "}
            </label>
            <input
              required
              id="shipping_address"
              placeholder="123 Main Street" autoComplete="street-address" maxLength={500}
              {...register("shipping_address")}
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="city"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                City
              </label>
              <input
                id="city"
                placeholder="Springfield"
                {...register("city")}
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>
            <div>
              <label
                htmlFor="postal_code"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Postal code{" "}
                <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="postal_code"
                placeholder="94103"
                {...register("postal_code")}
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium">State or province (optional)
              <input className="mt-1 block w-full rounded-lg border border-slate-200 p-2.5"
                autoComplete="address-level1" maxLength={100} {...register("state")} />
            </label>
            <label className="text-sm font-medium">Country
              <input className="mt-1 block w-full rounded-lg border border-slate-200 p-2.5"
                autoComplete="country-name" required maxLength={100} {...register("country")} />
            </label>
          </div>

          {checkout.isError && (
            <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">
              <TriangleAlert className="h-4 w-4 shrink-0" />
              {apiErrorMessage(checkout.error, "Couldn’t place the order. Check your details and try again.")}
            </div>
          )}

          <button
            type="submit"
            disabled={checkout.isPending || cartLoading || !cart?.items.length}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {checkout.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {checkout.isPending ? "Placing your order…" : "Place Order"}
          </button>
        </form>

        {/* Invoice-style summary */}
        <div className="sticky top-20 h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Package className="h-4 w-4 text-indigo-600" />
            Order summary
          </div>

          {cartLoading ? (
            <div className="mt-4 flex items-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading cart…
            </div>
          ) : (
            <>
              <div className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1">
                {cart?.items.map((item) => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span className="line-clamp-1 pr-2 text-slate-600">
                      {item.book.title}{" "}
                      <span className="text-slate-400">× {item.quantity}</span>
                    </span>
                    <span className="shrink-0 font-medium text-slate-800">
                      ${(Number(item.book.price) * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="my-4 h-px bg-slate-100" />



              <div className="my-4 h-px bg-slate-100" />

              <div className="flex justify-between text-base font-bold text-slate-900">
                <span>Total</span>
                <span>${total.toFixed(2)}</span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
