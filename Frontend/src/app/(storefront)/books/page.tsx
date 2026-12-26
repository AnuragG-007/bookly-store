"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { BookCard } from "@/components/books/BookCard";
import apiClient from "@/lib/api/client";
import { extractResults } from "@/lib/utils/extractResults";
import type { Book } from "@/lib/types";

export default function Catalog() {
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [availability, setAvailability] = useState("");
  const [ordering, setOrdering] = useState("-created_at");
  const books = useQuery({
    queryKey: ["books", term, availability, ordering],
    queryFn: async ({ signal }) => {
      const params = { search: term, ordering, ...(availability && { [availability]: true }) };
      const response = await apiClient.get("/books/", { params, signal });
      return extractResults<Book>(response.data);
    },
  });

  return (
    <div className="bookshop">
      <header className="shop-hero">
        <div>
          <h1>Find your next<br/><em>good read.</em></h1>
          <p>Browse books from independent sellers. Buy a copy to keep or rent one for a few chapters at a time.</p>
        </div>
        <div className="book-stack" aria-hidden="true"><i/><i/><i/><i/><i/></div>
      </header>
      <section aria-labelledby="catalog-heading" className="shop-shelves">
        <h2 id="catalog-heading">The bookshelves</h2>
        <form className="catalog-controls" onSubmit={event => { event.preventDefault(); setTerm(search.trim()); }}>
          <label className="search-box"><Search size={19}/><input aria-label="Search books" placeholder="Search by title, author or ISBN" value={search} onChange={event => setSearch(event.target.value)} /><button>Search</button></label>
          <select aria-label="Availability" value={availability} onChange={event => setAvailability(event.target.value)}>
            <option value="">Buy or rent</option><option value="sale_available">For sale</option><option value="rent_available">For rent</option>
          </select>
          <select aria-label="Sort books" value={ordering} onChange={event => setOrdering(event.target.value)}>
            <option value="-created_at">Newest first</option><option value="price">Lowest price</option><option value="-price">Highest price</option><option value="title">Title A to Z</option>
          </select>
        </form>
        {books.isLoading && <p role="status">Loading the shelves…</p>}
        {books.isError && <p role="alert">Could not load the catalog. <button className="underline" onClick={() => books.refetch()}>Try again</button></p>}
        {books.data && (books.data.length ? <div className="shelf-grid">{books.data.map(book => <BookCard key={book.id} book={book}/>)}</div> :
          <p>{term || availability ? "No matching books. Try another search or change the availability filter." : "The shelves are waiting for their first listing."}</p>)}
      </section>
    </div>
  );
}
