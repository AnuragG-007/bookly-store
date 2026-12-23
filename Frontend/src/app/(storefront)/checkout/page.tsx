"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Loader2,
  Package,
  TriangleAlert,
} from "lucide-react";
import apiClient from "@/lib/api/client";
import { useCartStore } from "@/lib/store/useCartStore";
import type { Cart, CheckoutPayload, Order } from "@/lib/types";

// All fields are optional on the backend — validated only when provided, so
// someone can check out with just a subset filled in (e.g. digital-only
// orders, or pickup rather than shipping).
const checkoutSchema = z.object({
  shipping_address: z.string().optional().or(z.literal("")),
  city: z.string().optional().or(z.literal("")),
  postal_code: z.string().optional().or(z.literal("")),
});
type CheckoutFormValues = z.infer<typeof checkoutSchema>;

function useCart() {
  return useQuery({
    queryKey: ["cart"],
    queryFn: async () => {
      const { data } = await apiClient.get<Cart>("/cart/");
      return data;
    },
  });
}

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
        Thanks for your order — a confirmation has been sent to your email.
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
          <span>Total paid</span>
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
          href="/rentals"
          className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700"
        >
          View my rentals
        </Link>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  const { data: cart, isLoading: cartLoading } = useCart();
  const queryClient = useQueryClient();
  const setCartCount = useCartStore((s) => s.setCartCount);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  const {
    register,
    handleSubmit,
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { shipping_address: "", city: "", postal_code: "" },
  });

  const checkout = useMutation({
    mutationFn: (payload: CheckoutPayload) =>
      apiClient.post<Order>("/orders/checkout/", payload),
    onSuccess: ({ data }) => {
      setCompletedOrder(data);
      setCartCount(0);
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });

  function onSubmit(values: CheckoutFormValues) {
    // Send only fields that were actually filled in, rather than empty
    // strings, so the backend's own optional-field defaults apply.
    const payload: CheckoutPayload = {};
    if (values.shipping_address) payload.shipping_address = values.shipping_address;
    if (values.city) payload.city = values.city;
    if (values.postal_code) payload.postal_code = values.postal_code;
    checkout.mutate(payload);
  }

  if (completedOrder) {
    return <OrderSuccessView order={completedOrder} />;
  }

  const subtotal = cart ? Number(cart.total_price) : 0;
  const shipping = subtotal > 0 ? 4.99 : 0;
  const total = subtotal + shipping;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-slate-900">Checkout</h1>
      <p className="mt-1 text-sm text-slate-500">
        Confirm your delivery details to complete your order.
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
              <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="shipping_address"
              placeholder="123 Main Street"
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
                City <span className="font-normal text-slate-400">(optional)</span>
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

          {checkout.isError && (
            <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">
              <TriangleAlert className="h-4 w-4 shrink-0" />
              Couldn't place your order. Please check your details and try
              again.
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
                      ${Number(item.subtotal).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="my-4 h-px bg-slate-100" />

              <dl className="space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Subtotal</dt>
                  <dd className="font-medium text-slate-800">
                    ${subtotal.toFixed(2)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Estimated shipping</dt>
                  <dd className="font-medium text-slate-800">
                    ${shipping.toFixed(2)}
                  </dd>
                </div>
              </dl>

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
