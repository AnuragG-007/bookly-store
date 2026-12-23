import type { Metadata } from "next";
import { Inter, Lora } from "next/font/google";
import "./globals.css";
import { QueryProvider } from "@/providers/QueryProvider";
import { AuthProvider } from "@/providers/AuthProvider";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

// A bookish serif for the wordmark and headings — used via Tailwind's
// `font-serif` utility (see tailwind.config.ts), giving BookHub a touch of
// print-typography personality instead of a generic app sans everywhere.
const lora = Lora({
  subsets: ["latin"],
  variable: "--font-lora",
  display: "swap",
});

export const metadata: Metadata = {
  title: "BookHub — Buy, sell, and rent books",
  description:
    "BookHub connects readers with independent sellers to buy, sell, and rent books.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${lora.variable}`}>
      <body className="font-sans">
        <QueryProvider>
          <AuthProvider>{children}</AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
