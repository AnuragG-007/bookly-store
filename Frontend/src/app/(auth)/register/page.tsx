"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { BookOpen, CheckCircle2, Loader2, TriangleAlert } from "lucide-react";
import { useAuth, getAuthErrorMessage } from "@/providers/AuthProvider";

const registerSchema = z
  .object({
    first_name: z.string().trim().min(1, "Enter your first name"),
    last_name: z.string().trim().min(1, "Enter your last name"),
    email: z.string().min(1, "Email is required").email("Enter a valid email"),
    password: z.string().min(8, "At least 8 characters"),
    role: z.enum(["CUSTOMER", "SELLER"]),
    store_name: z.string().optional(),
  })
  .refine(
    (data) => data.role !== "SELLER" || (data.store_name?.trim().length ?? 0) > 0,
    {
      message: "Store name is required for seller accounts",
      path: ["store_name"],
    }
  );

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const { register: registerUser } = useAuth();
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [isSellerSubmitted, setIsSellerSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      first_name: "",
      last_name: "",
      email: "",
      password: "",
      role: "CUSTOMER",
      store_name: "",
    },
  });

  const role = watch("role");

  async function onSubmit(values: RegisterFormValues) {
    setFormError(null);
    try {
      await registerUser(values);

      if (values.role === "SELLER") {
        setIsSellerSubmitted(true);
        setTimeout(() => router.push("/"), 1800);
      } else {
        router.push("/");
      }
    } catch (err) {
      setFormError(getAuthErrorMessage(err));
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md md:grid-cols-2">
        {/* Dark accent panel */}
        <div className="relative hidden flex-col justify-between bg-slate-900 p-10 text-white md:flex">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500">
              <BookOpen className="h-4.5 w-4.5" />
            </span>
            <span className="font-serif text-xl font-bold">BookHub</span>
          </div>
          <blockquote className="space-y-3">
            <p className="font-serif text-2xl leading-snug text-slate-100">
              "Books are a uniquely portable magic."
            </p>
            <p className="text-sm text-slate-400">— Stephen King</p>
          </blockquote>
          <p className="text-xs text-slate-500">
            List your shelf or find your next read — BookHub works either way.
          </p>
        </div>

        {/* Form panel */}
        <div className="p-8 sm:p-10">
          <div className="mb-8 md:hidden">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <BookOpen className="h-4.5 w-4.5" />
              </span>
              <span className="font-serif text-xl font-bold text-slate-900">
                BookHub
              </span>
            </div>
          </div>

          {isSellerSubmitted ? (
            <div
              role="status"
              className="flex flex-col items-center gap-3 py-8 text-center"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
              </span>
              <h1 className="text-xl font-bold text-slate-900">
                Seller account submitted
              </h1>
              <p className="max-w-xs text-sm text-slate-500">
                Your seller profile is ready. Open your seller dashboard to add a listing.
              </p>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-bold text-slate-900">
                Create your account
              </h1>
              <p className="mt-1.5 text-sm text-slate-500">
                Join BookHub to buy, sell, or rent books.
              </p>

              {formError && (
                <div
                  role="alert"
                  className="mt-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
                >
                  <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
                {/* Role toggle */}
                <div>
                  <span className="mb-1.5 block text-sm font-medium text-slate-700">
                    I want to
                  </span>
                  <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
                    {(["CUSTOMER", "SELLER"] as const).map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setValue("role", option)}
                        className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                          role === option
                            ? "bg-white text-indigo-700 shadow-sm"
                            : "text-slate-500 hover:text-slate-700"
                        }`}
                      >
                        {option === "CUSTOMER" ? "Buy & rent books" : "Sell books"}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="first_name"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    First name
                  </label>
                  <input
                    id="first_name"
                    autoComplete="given-name"
                    placeholder="Jane"
                    {...register("first_name")}
                    className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
                      errors.first_name
                        ? "border-red-300 focus:border-red-400"
                        : "border-slate-200 focus:border-indigo-400"
                    }`}
                  />
                  {errors.first_name && (
                    <p className="mt-1.5 text-xs text-red-600">
                      {errors.first_name.message}
                    </p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="last_name"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Last name
                  </label>
                  <input
                    id="last_name"
                    autoComplete="family-name"
                    placeholder="Doe"
                    {...register("last_name")}
                    className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
                      errors.last_name
                        ? "border-red-300 focus:border-red-400"
                        : "border-slate-200 focus:border-indigo-400"
                    }`}
                  />
                  {errors.last_name && (
                    <p className="mt-1.5 text-xs text-red-600">
                      {errors.last_name.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    {...register("email")}
                    className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
                      errors.email
                        ? "border-red-300 focus:border-red-400"
                        : "border-slate-200 focus:border-indigo-400"
                    }`}
                  />
                  {errors.email && (
                    <p className="mt-1.5 text-xs text-red-600">
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="password"
                    className="mb-1.5 block text-sm font-medium text-slate-700"
                  >
                    Password
                  </label>
                  <input
                    id="password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="••••••••"
                    {...register("password")}
                    className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
                      errors.password
                        ? "border-red-300 focus:border-red-400"
                        : "border-slate-200 focus:border-indigo-400"
                    }`}
                  />
                  {errors.password && (
                    <p className="mt-1.5 text-xs text-red-600">
                      {errors.password.message}
                    </p>
                  )}
                </div>

                {/* Conditionally rendered for sellers */}
                {role === "SELLER" && (
                  <div className="rounded-lg border border-indigo-100 bg-indigo-50/50 p-3.5">
                    <label
                      htmlFor="store_name"
                      className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                      Store name
                    </label>
                    <input
                      id="store_name"
                      placeholder="Jane's Book Nook"
                      {...register("store_name")}
                      className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
                        errors.store_name
                          ? "border-red-300 focus:border-red-400"
                          : "border-slate-200 focus:border-indigo-400"
                      }`}
                    />
                    {errors.store_name ? (
                      <p className="mt-1.5 text-xs text-red-600">
                        {errors.store_name.message}
                      </p>
                    ) : (
                      <p className="mt-1.5 text-xs text-slate-500">
                        Your seller account will be submitted for approval.
                      </p>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isSubmitting ? "Creating account…" : "Create account"}
                </button>
              </form>

              <p className="mt-6 text-center text-sm text-slate-500">
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="font-medium text-indigo-600 hover:text-indigo-700"
                >
                  Log in
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
