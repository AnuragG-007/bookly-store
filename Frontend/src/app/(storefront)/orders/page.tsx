"use client";

import { RequireAccount } from "@/components/auth/AccountPrompt";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/providers/AuthProvider";
import apiClient from "@/lib/api/client";
import type { Order } from "@/lib/types";

export default function OrdersPage() {
  return <RequireAccount action="view your orders"><OrdersContent /></RequireAccount>;
}

function OrdersContent() {
  const { user } = useAuth();
  const orders = useQuery({
    queryKey: ["orders", user?.id],
    enabled: Boolean(user),
    queryFn: async () => (await apiClient.get<Order[]>("/orders/")).data,
  });
  return (
    <section className="shop-shelves">
      <h1 className="mb-6 font-serif text-4xl">Order history</h1>
      {orders.isLoading ? <p>Loading orders…</p> :
        orders.isError ? <button onClick={() => orders.refetch()}>Could not load orders. Try again</button> :
        orders.data?.length === 0 ? <Link href="/books" className="underline">Browse books to place your first order</Link> :
        orders.data?.map(order => (
          <article key={order.id} className="mb-4 rounded-lg border border-stone-200 bg-white p-5">
            <header className="flex flex-wrap justify-between gap-2">
              <h2 className="font-semibold">Order {order.id.slice(0, 8)}</h2>
              <time dateTime={order.created_at}>{new Date(order.created_at).toLocaleDateString()}</time>
            </header>
            <ul className="my-4 divide-y">{order.items.map(item => <li key={item.id} className="flex justify-between gap-4 py-2">
              <span>{item.book ? <Link href={`/books/${item.book.id}`}>{item.book.title}</Link> : "Archived listing"} × {item.quantity}</span>
              <span>${item.subtotal}</span>
            </li>)}</ul>
            <p className="flex flex-wrap justify-between gap-3 text-sm"><span>{order.status} · {order.payment_status}</span><strong>Total ${order.total_amount}</strong></p>
          </article>
        ))}
    </section>
  );
}
