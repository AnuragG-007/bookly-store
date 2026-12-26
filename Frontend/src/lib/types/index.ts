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
  first_name: string;
  last_name: string;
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
  first_name: string;
  last_name: string;
  role: string;
  store_name?: string;
  seller_profile?: { id: string; store_name: string; verified: boolean } | null;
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
  description: string;
  cover_image: string | null;
  /** DRF DecimalField is serialized as a string, e.g. "19.99" */
  price: string;
  /** DRF DecimalField is serialized as a string, e.g. "2.50" */
  rental_price: string;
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

}

export interface Cart {
  id: string;
  items: CartItem[];
  total_price: string;
  total_items: number;
}

// ---------------------------------------------------------------------------
// Order
// ---------------------------------------------------------------------------

export interface CheckoutPayload {
  checkout_key?: string;
  shipping_address?: string;
  shipping_city?: string;
  shipping_state?: string;
  shipping_postal_code?: string;
  shipping_country?: string;
}

export interface OrderItem {
  id: string;
  book: Book | null;
  quantity: number;
  unit_price: string;
  subtotal: string;
}

export interface Order {
  id: string;
  items: OrderItem[];
  total_amount: string;
  payment_status: string;
  shipping_address?: string;
  shipping_city?: string;
  shipping_postal_code?: string;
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
  return_requested_at: string | null;
  returned_at: string | null;
  rental_fee: string;
  status: string;
  created_at: string;
  updated_at: string;
}
