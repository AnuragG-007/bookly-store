import Link from "next/link";

export function Footer() {
  return <footer className="border-t border-stone-300 bg-stone-100">
    <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-5 px-6 py-8">
      <Link href="/" className="font-serif text-2xl text-emerald-950">BookHub</Link>
      <nav aria-label="Footer" className="flex gap-5 text-sm"><Link href="/books">Catalog</Link><Link href="/rentals">Rentals</Link><Link href="/register">Become a seller</Link></nav>
    </div>
  </footer>;
}

export default Footer;
