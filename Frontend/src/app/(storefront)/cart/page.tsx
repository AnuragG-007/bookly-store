"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Loader2,
  ShoppingCart,
  TriangleAlert,
} from "lucide-react";
import apiClient from "@/lib/api/client";
import { useCartStore } from "@/lib/store/useCartStore";
import { CartItemRow } from "@/components/cart/CartItemRow";
import type { Cart } from "@/lib/types";

const ESTIMATED_SHIPPING = 4.99;

function useCart() {
  return useQuery({
    queryKey: ["cart"],
    queryFn: async () => {
      const { data } = await apiClient.get<Cart>("/cart/");
      return data;
    },
  });
}

function OrderSummary({ cart }: { cart: Cart }) {
  const router = useRouter();
  const subtotal = Number(cart.total_price);
  const shipping = subtotal > 0 ? ESTIMATED_SHIPPING : 0;
  const total = subtotal + shipping;

  return (
    <div className="sticky top-20 h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-900">Order summary</h2>

      <dl className="mt-4 space-y-2.5 text-sm">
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
      <p className="mt-1 text-xs text-slate-400">
        Final total is calculated at checkout.
      </p>

      <button
        onClick={() => router.push("/checkout")}
        disabled={cart.items.length === 0}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Proceed to Checkout
      </button>
    </div>
  );
}

export default function CartPage() {
  const { data: cart, isLoading, isError } = useCart();
  const setCartCount = useCartStore((s) => s.setCartCount);

  // Keep the header badge in sync with whatever the server says the cart
  // actually contains, since quantity edits happen on this page.
  useEffect(() => {
    if (cart) {
      const total = cart.items.reduce((sum, item) => sum + item.quantity, 0);
      setCartCount(total);
    }
  }, [cart, setCartCount]);

  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-5xl items-center justify-center px-4 py-24">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );
  }

  if (isError || !cart) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-24 text-center">
        <TriangleAlert className="mx-auto h-8 w-8 text-rose-400" />
        <p className="mt-3 font-semibold text-slate-900">
          Couldn't load your cart
        </p>
        <p className="mt-1 text-sm text-slate-500">Please try again shortly.</p>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-24 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
          <ShoppingCart className="h-6 w-6" />
        </span>
        <p className="mt-4 font-semibold text-slate-900">Your cart is empty</p>
        <p className="mt-1 text-sm text-slate-500">
          Add a few books to get started.
        </p>
        <Link
          href="/books"
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
        >
          Browse the catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-slate-900">Your cart</h1>
      <p className="mt-1 text-sm text-slate-500">
        {cart.items.length} item{cart.items.length === 1 ? "" : "s"} in your
        cart.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
        <div className="rounded-xl border border-slate-200 bg-white px-5 shadow-sm">
          {cart.items.map((item) => (
            <CartItemRow key={item.id} item={item} />
          ))}
        </div>

        <OrderSummary cart={cart} />
      </div>
    </div>
  );
}
