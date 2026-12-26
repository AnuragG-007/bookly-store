"use client";

import Image from "next/image";
import { ArrowDown, Search, SlidersHorizontal } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { BookCard } from "@/components/books/BookCard";
import apiClient from "@/lib/api/client";
import { extractResults } from "@/lib/utils/extractResults";
import type { Book, Category } from "@/lib/types";

const availabilityOptions = [
  { name: "All books", key: "" },
  { name: "Buy", key: "sale_available" },
  { name: "Rent", key: "rent_available" },
];

export function Storefront({ home = false }: { home?: boolean }) {
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [availability, setAvailability] = useState("");
  const [ordering, setOrdering] = useState("-created_at");
  const [category, setCategory] = useState("");
  const categories = useQuery({
    queryKey: ["categories"],
    queryFn: async ({ signal }) => extractResults<Category>(
      (await apiClient.get("/books/categories/", { signal })).data
    ).sort((a, b) => a.name.localeCompare(b.name)),
  });
  const books = useQuery({
    queryKey: ["books", term, availability, category, ordering],
    queryFn: async ({ signal }) => {
      const params = { search: term, ordering, ...(category && { category }), ...(availability && { [availability]: true }) };
      const response = await apiClient.get("/books/", { params, signal });
      return extractResults<Book>(response.data).filter(book => book.sale_available || book.rent_available);
    },
  });

  function resetFilters() {
    setSearch("");
    setTerm("");
    setAvailability("");
    setCategory("");
    setOrdering("-created_at");
  }

  return (
    <div className="bookshop">
      {home && (
        <section className="shop-hero" aria-labelledby="shop-heading">
          <div className="shop-hero-content">
            <h1 id="shop-heading">Find your next<br /><em>good read.</em></h1>
            <p>Discover books from independent sellers. Buy a copy to keep, or rent one for your next read.</p>
            <a href="#catalog" className="shop-hero-link">Browse the shelves <ArrowDown size={17} /></a>
          </div>
          <div className="shop-hero-image">
            <Image src="/bookshop-hero.webp" alt="Open book resting on a stack of clothbound books in a warm bookshop" fill
              priority sizes="(max-width: 720px) 100vw, 56vw" />
          </div>
        </section>
      )}
      <section id="catalog" aria-labelledby="catalog-heading" className="shop-shelves">
        <div className="shop-catalog-heading">
          {home ? <h2 id="catalog-heading">Browse books</h2> : <h1 id="catalog-heading">Browse books</h1>}
          {books.data && <p aria-live="polite">{books.data.length} {books.data.length === 1 ? "title" : "titles"}</p>}
        </div>
        <form className="catalog-controls" onSubmit={event => { event.preventDefault(); setTerm(search.trim()); }}>
          <div className="search-box">
            <Search size={19} aria-hidden="true" />
            <input aria-label="Search books" placeholder="Search by title, author or ISBN" value={search}
              onChange={event => setSearch(event.target.value)} />
            <button type="submit">Search</button>
          </div>
          <div className="catalog-selects">
            {Boolean(categories.data?.length) && (
              <select aria-label="Category" value={category} onChange={event => setCategory(event.target.value)}>
                <option value="">All categories</option>
                {categories.data?.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            )}
            <label className="catalog-sort">
              <SlidersHorizontal size={16} aria-hidden="true" />
              <select aria-label="Sort books" value={ordering} onChange={event => setOrdering(event.target.value)}>
                <option value="-created_at">Newest first</option>
                <option value="price">Price: low to high</option>
                <option value="-price">Price: high to low</option>
                <option value="title">Title A to Z</option>
              </select>
            </label>
          </div>
        </form>
        <div className="catalog-options" aria-label="Availability">
          {availabilityOptions.map(option => (
            <button key={option.name} type="button" aria-pressed={option.key === availability}
              onClick={() => setAvailability(option.key)}>{option.name}</button>
          ))}
          {(term || availability || category || ordering !== "-created_at") &&
            <button type="button" className="catalog-reset" onClick={resetFilters}>Clear filters</button>}
        </div>
        {books.isLoading && (
          <div className="shelf-grid" role="status">
            <span className="sr-only">Loading books</span>
            {["one", "two", "three", "four"].map(key => <div key={key} className="shelf-skeleton" aria-hidden="true" />)}
          </div>
        )}
        {books.isError && (
          <div className="shop-empty" role="alert">
            <p>Couldn’t load the catalog.</p>
            <button onClick={() => books.refetch()}>Try again</button>
          </div>
        )}
        {books.data && (books.data.length > 0
          ? <div className="shelf-grid">{books.data.map(book => <BookCard key={book.id} book={book} />)}</div>
          : <p className="shop-empty">{term || availability || category
            ? "No matching titles. Try another search or clear the filters."
            : "The shelves are waiting for their first listing."}</p>)}
      </section>
    </div>
  );
}
