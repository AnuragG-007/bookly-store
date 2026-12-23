/**
 * BookHub — Shared TypeScript types
 *
 * These interfaces mirror the DRF serializers exactly, field-for-field,
 * so the frontend never has to guess at shape. Keys are intentionally
 * snake_case to match what the API sends/receives on the wire — do NOT
 * camelCase these at the type level; transform at the UI boundary if needed.
 */

// ---------------------------------------------------------------------------
// User / Auth
// ---------------------------------------------------------------------------

export type UserRole = "CUSTOMER" | "SELLER";

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
  role?: UserRole;
  store_name?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface TokenResponse {
  access: string;
  refresh: string;
}

export interface UserProfile {
  id: string;
  email: string;
  username: string;
  role: string;
  store_name?: string;
  is_approved?: boolean;
}

export interface ApplySellerPayload {
  store_name: string;
  bio?: string;
}

// ---------------------------------------------------------------------------
// Catalog
// ---------------------------------------------------------------------------

export interface Category {
  id: string;
  name: string;
  description?: string;
}

export interface Author {
  id: string;
  name: string;
  bio?: string;
}

export interface Publisher {
  id: string;
  name: string;
  website?: string;
}

export interface Book {
  id: string;
  title: string;
  isbn: string;
  /** DRF DecimalField is serialized as a string, e.g. "19.99" */
  price: string;
  /** DRF DecimalField is serialized as a string, e.g. "2.50" */
  rent_price_per_day: string;
  stock_quantity: number;
  sale_available: boolean;
  rent_available: boolean;
  /** Nested object when expanded by the serializer, string (id/slug) when write-only or collapsed */
  category: Category | string;
  author: Author | string;
  publisher?: Publisher | string;
}

// ---------------------------------------------------------------------------
// Cart
// ---------------------------------------------------------------------------

export interface AddToCartPayload {
  book_id: string;
  quantity: number;
}

export interface UpdateCartItemPayload {
  quantity: number;
}

export interface CartItem {
  id: string;
  book: Book;
  quantity: number;
  subtotal: string;
}

export interface Cart {
  id: string;
  items: CartItem[];
  total_price: string;
}

// ---------------------------------------------------------------------------
// Order
// ---------------------------------------------------------------------------

export interface CheckoutPayload {
  shipping_address?: string;
  city?: string;
  postal_code?: string;
}

export interface OrderItem {
  id: string;
  book: Book;
  quantity: number;
  price_at_purchase: string;
}

export interface Order {
  id: string;
  items: OrderItem[];
  total_amount: string;
  shipping_address?: string;
  city?: string;
  postal_code?: string;
  status: string;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Rental
// ---------------------------------------------------------------------------

export interface CreateRentalPayload {
  book_id: string;
  rental_days: number;
}

export interface Rental {
  id: string;
  user_email: string;
  book: Book;
  rental_date: string;
  return_due_date: string;
  returned_at: string | null;
  rental_fee: string;
  status: string;
  created_at: string;
  updated_at: string;
}
