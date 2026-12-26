"use client";

import { RequireAccount } from "@/components/auth/AccountPrompt";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Loader2,
  ShoppingCart,
  TriangleAlert,
} from "lucide-react";
import { useCart } from "@/lib/cart/useCart";
import { CartItemRow } from "@/components/cart/CartItemRow";
import type { Cart } from "@/lib/types";

function OrderSummary({ cart }: { cart: Cart }) {
  const router = useRouter();
  const total = Number(cart.total_price);

  return (
    <div className="sticky top-20 h-fit rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-900">Order summary</h2>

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
  return <RequireAccount action="view your cart"><CartContent /></RequireAccount>;
}

function CartContent() {
  const { data: cart, isLoading, isError, refetch } = useCart();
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
        <button className="mt-3 text-sm text-emerald-900 underline" onClick={() => refetch()}>Try again</button>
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
