import Link from "next/link";
import { BookOpen } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <BookOpen className="h-4 w-4" />
              </span>
              <span className="font-serif text-lg font-bold text-slate-900">
                BookHub
              </span>
            </div>
            <p className="mt-3 text-sm text-slate-500">
              Buy, sell, and rent books from a community of independent
              sellers.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Store</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-500">
              <li>
                <Link href="/books" className="hover:text-slate-900">
                  Catalog
                </Link>
              </li>
              <li>
                <Link href="/rentals" className="hover:text-slate-900">
                  Rentals
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-slate-900">
                  Become a seller
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Platform</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-500">
              <li>
                <Link href="/about" className="hover:text-slate-900">
                  About
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-slate-900">
                  Terms
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-slate-900">
                  Privacy
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Connect</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-500">
              <li>
                <a href="#" className="hover:text-slate-900">
                  Twitter / X
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-slate-900">
                  Instagram
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-slate-900">
                  GitHub
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-100 pt-6 text-xs text-slate-400">
          © {new Date().getFullYear()} BookHub. All rights reserved.
        </div>
      </div>
    </footer>
  );
}

export default Footer;
