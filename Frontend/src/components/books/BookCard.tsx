"use client";

import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Check, Plus } from "lucide-react";
import { BookCover } from "@/components/books/BookCover";
import apiClient from "@/lib/api/client";
import { useCartStore } from "@/lib/store/useCartStore";
import type { Book } from "@/lib/types";
import { useAuth } from "@/providers/AuthProvider";

export function BookCard({ book }: { book: Book }) {
  const cache = useQueryClient();
  const { isAuthenticated } = useAuth();
  const incrementCartCount = useCartStore(state => state.incrementCartCount);
  const path = `/books/${book.id}`;
  const author = typeof book.author === "string" ? book.author : book.author.name;
  const category = typeof book.category === "string" ? book.category : book.category.name;
  const inStock = book.stock_quantity > 0;
  const add = useMutation({
    mutationFn: () => apiClient.post("/cart/items/", { book_id: book.id, quantity: 1 }),
    onSuccess: () => {
      incrementCartCount(1);
      cache.invalidateQueries({ queryKey: ["cart"] });
    },
  });

  return (
    <article className="shop-book">
      <Link className="shop-book-image" href={path} aria-label={`View ${book.title}`}>
        <BookCover book={book} />
      </Link>
      <div className="shop-book-info">
        <p className="shop-book-category">{category}</p>
        <h3><Link href={path}>{book.title}</Link></h3>
        <p className="shop-book-author">{author}</p>
        <div className="shop-book-bottom">
          <div>
            {book.sale_available && <strong>${Number(book.price).toFixed(2)}</strong>}
            {book.rent_available && <small>${Number(book.rental_price).toFixed(2)}/day to rent</small>}
            {!inStock && <small>Out of stock</small>}
          </div>
          {inStock && book.sale_available && isAuthenticated ? (
            <button type="button" className="shop-book-action" onClick={() => add.mutate()}
              disabled={add.isPending} aria-label={`Add ${book.title} to cart`}>
              {add.isSuccess ? <Check size={17} /> : <Plus size={17} />}
            </button>
          ) : (
            <Link className="shop-book-action" href={path} aria-label={`Details for ${book.title}`}>
              <ArrowUpRight size={17} />
            </Link>
          )}
        </div>
        {add.isError && <p className="shop-book-error" role="alert">Couldn’t add this title. Check your cart or try again.</p>}
        {add.isSuccess && <span className="sr-only" role="status">Added to your cart</span>}
      </div>
    </article>
  );
}

export default BookCard;
