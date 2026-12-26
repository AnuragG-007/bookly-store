<div align="center">

# 📚 BookHub

**Multi-role marketplace for buying and renting books · Transactional inventory · REST API**

![Django](https://img.shields.io/badge/Django-092E20?logo=django&logoColor=white)
![DRF](https://img.shields.io/badge/REST-Django_REST_Framework-A30000)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-000000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![pytest](https://img.shields.io/badge/Testing-pytest-0A9EDC)

[Quick start](#quick-start) · [Architecture](#architecture) · [Database design](#database-design) · [API reference](#api-reference) · [Permissions](#roles-and-permissions) · [Testing](#testing)

</div>

## Overview

BookHub is a full-stack marketplace API for buying and renting books from independent sellers. The system models a **shared-inventory consistency problem**: a sale and a rental compete for the same physical copies. The backend coordinates these workflows with transactions and row-level locks, while preserving historical order prices and shipping details.

**Django 5 · Django REST Framework · PostgreSQL 15 / SQLite · Next.js 14 · TypeScript**

## Engineering highlights

- **Transactional inventory management:** atomic purchasing, rental creation and returns, with PostgreSQL row locks for competing writes.
- **Normalized relational schema:** 12 domain tables, UUID primary keys, foreign keys, unique constraints and price snapshots.
- **Authentication and authorization:** email-based accounts, JWT rotation and blacklisting, role and ownership checks, and seller administration.
- **Layered architecture:** modular Django apps with serializers, permission classes, domain services, ORM models and versioned APIs.
- **API-first integration:** OpenAPI/Swagger, typed Next.js client, React Query, Axios interceptors and queued token-refresh logic.
- **Test coverage:** backend pytest suites spanning authentication, seller review, catalog, cart, orders and rentals.

## What BookHub does

| Workflow | What the backend handles |
| --- | --- |
| Browse | Public catalog and book details. Search by title, ISBN, description, or author. Filter by attributes such as price, condition, and sale or rental availability. |
| Sell | Create a seller profile, create catalog listings, and manage owned listings and stock. |
| Buy | Add books to a cart, edit quantities, check out with a shipping address, and read order history. |
| Rent | Set a rental duration, calculate the fee and due date, record returns, and restore inventory. |
| Review sellers | List seller profiles and approve or reject their verification status through an administrator API. |

## Architecture

```mermaid
flowchart LR
    UI["Next.js client<br/>React · TypeScript"] -->|"JSON over HTTP"| API["DRF routes and views<br/>JWT authentication · permissions"]
    API --> Serializer["Serializers<br/>validate input · shape output"]
    Serializer --> Services["Domain services<br/>checkout · inventory · rentals"]
    API -->|"Simple catalog CRUD"| ORM["Django ORM<br/>models · migrations"]
    Services --> ORM
    ORM --> DB[("SQLite locally<br/>PostgreSQL via Docker Compose")]
```

The backend is a modular Django application with five domain apps. Views dispatch HTTP requests, serializers validate data, permission classes and querysets enforce access, and services coordinate changes across tables.

| Module | Responsibility |
| --- | --- |
| [Users](Backend/apps/users) | Email-based accounts, customer and seller profiles, JWT routes, seller verification |
| [Books](Backend/apps/books) | Catalog listings, reference data, search, filtering, listing ownership |
| [Cart](Backend/apps/cart) | One cart per user, one line per book per cart, current-price cart totals |
| [Orders](Backend/apps/orders) | Checkout, stock decrements, purchase-time snapshots, order history |
| [Rentals](Backend/apps/rentals) | Due dates, rental fees, returns, overdue state, stock restoration |
| [Frontend](Frontend/src) | Next.js App Router, React Query and Axios for API data, Tailwind CSS, Zod form validation |

## Database design

The diagram shows the **12 domain tables**. Django also maintains framework tables for migrations, authentication, and token blacklisting. Domain rows use UUID primary keys. The dashed relationships use foreign keys outside the child table's primary key.

```mermaid
erDiagram
    USERS_USER ||..o| USERS_USERPROFILE : has
    USERS_USER ||..o| USERS_SELLERPROFILE : has
    USERS_USER ||..o| CART_CART : owns
    USERS_USER ||..o{ ORDERS_ORDER : places
    USERS_USER ||..o{ RENTALS_RENTAL : holds
    USERS_SELLERPROFILE ||..o{ BOOKS_BOOK : lists
    BOOKS_CATEGORY ||..o{ BOOKS_BOOK : categorizes
    BOOKS_AUTHOR ||..o{ BOOKS_BOOK : writes
    BOOKS_PUBLISHER ||..o{ BOOKS_BOOK : publishes
    CART_CART ||..o{ CART_CARTITEM : contains
    BOOKS_BOOK ||..o{ CART_CARTITEM : added_as
    ORDERS_ORDER ||..o{ ORDERS_ORDERITEM : contains
    BOOKS_BOOK o|..o{ ORDERS_ORDERITEM : referenced_by
    BOOKS_BOOK ||..o{ RENTALS_RENTAL : rented_as
```

| Physical table | Key relationships and business data |
| --- | --- |
| `users_user` | Unique email, account status, and role (`CUSTOMER`, `SELLER`, `ADMIN`) |
| `users_userprofile` | Unique `user_id` and reusable shipping address fields |
| `users_sellerprofile` | Unique `user_id`, unique store name, and verification flag |
| `books_category` | Unique category name and optional description |
| `books_author` | Author name and optional biography |
| `books_publisher` | Publisher name and optional website |
| `books_book` | Seller, category, author, and publisher foreign keys. Globally unique ISBN, sale price, daily rental rate, condition, availability flags, and shared stock |
| `cart_cart` | Unique `user_id`, with one cart created on demand per user |
| `cart_cartitem` | `cart_id` and `book_id` form a unique pair. The row holds the requested quantity |
| `orders_order` | `user_id`, total, order and payment status, and shipping snapshot |
| `orders_orderitem` | `order_id`, nullable `book_id`, quantity, purchase-time unit price, and subtotal |
| `rentals_rental` | `user_id`, `book_id`, rental fee, due date, return timestamp, and status |

**Why this structure?** Catalog metadata lives in separate tables so many listings can share an author, publisher, or category. Cart lines calculate totals from the current price. Order lines store price snapshots so later changes to a listing do not change a completed order.

**Deletion behavior.** Django protects referenced catalog metadata from deletion. Deleting a listing clears its reference on historical order lines while retaining the line's quantity and price. Current model rules cascade the deletion to cart lines and rentals.

## How inventory stays consistent

### Purchase checkout

1. The customer adds a book to a cart. The cart records quantity without reserving stock.
2. `POST /api/v1/orders/checkout/` locks the cart and selects its items and related books for update on PostgreSQL. It validates sale availability and stock again and resolves shipping from the request or the customer's profile.
3. In one transaction, the service creates the order and price snapshots, decrements stock, and clears the cart items. If a database or validation error aborts the transaction, its writes roll back together.

### Rental and return

1. `POST /api/v1/rentals/` locks the book row on PostgreSQL, checks rental availability, and decrements stock by one inside a transaction. The service saves the due date and fee, calculated as daily rate × days.
2. The customer requests a return at `POST /api/v1/rentals/{rental_id}/return/`. The seller confirms receipt in the rental returns dashboard. Confirmation restores stock once and records the return timestamp.
3. Rental reads mark active rentals past their due date as overdue.

> **Shared-stock example.** Starting with 8 copies, buying 2 leaves 6. Renting 1 leaves 5. Returning that rental restores the count to 6.

Checkout and rental services use `transaction.atomic()` and `select_for_update()` for the critical write paths. SQLite supports local functional testing. PostgreSQL provides the row-locking behavior used to coordinate competing inventory writes. [Checkout service](Backend/apps/orders/services.py) · [Rental service](Backend/apps/rentals/services.py)

## Roles and permissions

BookHub combines **role-based permissions** for actions with **ownership checks** for individual records. DRF validates bearer tokens and loads the user. Backend permission classes check the user's role and profile, querysets scope orders and rentals, and services enforce listing ownership and cart access.

| Action | Anonymous | Customer | Seller | Admin / staff |
| --- | --- | --- | --- | --- |
| Browse books and catalog metadata | Yes | Yes | Yes | Yes |
| Manage cart, place orders, and rent books | — | Own | Own | Own |
| List and retrieve orders or rentals | — | Own | Own | All |
| Return a rental | — | Own | Own | Any |
| Create a book listing | — | — | Requires seller profile | Requires seller profile |
| Update or delete a book listing | — | — | Own listing | Service still requires matching seller profile |
| Create or modify categories, authors, and publishers | — | — | Requires seller profile | Yes |
| View and review seller profiles | — | — | — | Yes |

- **Role assignment.** Public registration accepts customer and seller roles. Django's `createsuperuser` command provisions an administrator. A customer can apply for a seller profile through `auth/apply-seller/`, which upgrades their role to seller.
- **Seller verification.** Registration or application creates an unverified seller profile. Approval sets the verification flag and ensures the seller role. Rejection clears the flag. Listing writes currently depend on role, profile, and ownership, so verification is a separate review state.
- **Token lifecycle.** Login returns access and refresh tokens. The client sends the access token as `Authorization: Bearer <access_token>`. Refresh tokens rotate and are blacklisted after rotation. Logout blacklists the supplied refresh token.

[Catalog permissions](Backend/apps/books/permissions.py) · [Seller review](Backend/apps/users/admin_views.py) · [JWT settings](Backend/config/settings/base.py)

## API reference

Local base URL is `http://127.0.0.1:8000/api/v1`. All paths below include the trailing slash.

| Method | Path | What it does |
| --- | --- | --- |
| POST | `/auth/register/` | Create a customer or seller account |
| POST | `/auth/login/` | Exchange email and password for access and refresh tokens |
| POST | `/auth/refresh/` | Submit a refresh token to obtain fresh credentials |
| POST | `/auth/logout/` | Blacklist a refresh token |
| GET, PATCH | `/auth/me/` | Read or update the signed-in user's profile |
| POST | `/auth/apply-seller/` | Create a seller profile using a store name |
| GET, POST | `/books/` | Browse and filter the catalog or create a listing |
| GET, PATCH, DELETE | `/books/{book_id}/` | Read, update, or delete a listing |
| GET, POST | `/books/categories/`, `/books/authors/`, `/books/publishers/` | List or create catalog reference records |
| GET, PATCH, DELETE | `/books/categories/{id}/`, `/books/authors/{id}/`, `/books/publishers/{id}/` | Read, update, or delete a reference record |
| GET | `/cart/` | Get the current user's cart, lines, item count, and total |
| POST | `/cart/items/` | Add a book and quantity to the cart |
| PATCH, DELETE | `/cart/items/{item_id}/` | Change a cart line's quantity or remove it |
| POST | `/orders/checkout/` | Turn the cart into a confirmed order and update stock |
| GET | `/orders/`, `/orders/{order_id}/` | Read order history or an individual order |
| GET, POST | `/rentals/` | List rentals or create one with a book ID and duration |
| GET | `/rentals/{rental_id}/` | Read a rental, including status, due date, and fee |
| POST | `/rentals/{rental_id}/return/` | Request a return without changing stock |
| GET | `/rentals/store/` | List return requests for the signed-in seller or administrator |
| POST | `/rentals/{rental_id}/confirm-return/` | Confirm receipt and add the copy back to stock |
| GET | `/admin-panel/sellers/` | List seller profiles as an administrator |
| GET, PATCH, DELETE | `/admin-panel/sellers/{seller_id}/` | Inspect, edit, or delete a seller profile as an administrator |
| POST | `/admin-panel/sellers/{seller_id}/approve/`, `/admin-panel/sellers/{seller_id}/reject/` | Update seller verification |

[Swagger UI](http://127.0.0.1:8000/api/docs/) · [OpenAPI schema](http://127.0.0.1:8000/api/schema/) · [ReDoc](http://127.0.0.1:8000/api/redoc/)

## API demo

A fresh database has an empty catalog. Create a seller with `POST /auth/register/` using `email`, `password`, `first_name`, `last_name`, `role: "SELLER"`, and `store_name`. Sign in with `POST /auth/login/`. With the seller access token, create a category, author, and publisher using the collection endpoints above and a `name` for each. Use the returned IDs as `category_id`, `author_id`, and `publisher_id` when creating a book. Include `title`, `isbn`, `description`, `price`, `rental_price`, and `stock_quantity` (at least 2 for this demo).

Then register and sign in as a separate customer. In a Bash terminal, set `TOKEN` to that customer's access token and `BOOK_ID` to the created listing's ID.

```bash
API=http://127.0.0.1:8000/api/v1

# Public catalog with filtering and ordering
curl -fsS "$API/books/?search=demo&sale_available=true&ordering=price"

# Add a copy to the cart
curl -fsS "$API/cart/items/" \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"book_id\":\"$BOOK_ID\",\"quantity\":1}"

# Create the order and verify it appears in order history
curl -fsS "$API/orders/checkout/" \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"shipping_address":"123 Example Street"}'
curl -fsS "$API/orders/" -H "Authorization: Bearer $TOKEN"

# Rent another copy for seven days
curl -fsS "$API/rentals/" \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d "{\"book_id\":\"$BOOK_ID\",\"rental_days\":7}"

# Set RENTAL_ID from the rental response before running the return
curl -fsS -X POST "$API/rentals/$RENTAL_ID/return/" \
  -H "Authorization: Bearer $TOKEN"
```

Checkout returns an order with line prices and a total. Rental creation returns the rental ID, fee, due date, and `ACTIVE` status. After requesting a return, the seller can confirm receipt from their dashboard. Confirmation changes the status to `RETURNED` and restores one copy. Run `GET /books/{book_id}/` before and after these steps to observe the inventory changes.

## Quick start

Use Python 3.11 or 3.12 and Node.js 20 or later.

```powershell
git clone https://github.com/AnuragG-007/bookly-store.git
cd bookly-store/Backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py runserver
```

On macOS or Linux, use `.venv/bin/python` in place of `.\.venv\Scripts\python.exe`. To create an administrator, run `manage.py createsuperuser` with that Python executable from `Backend`.

For PostgreSQL, copy [`Backend/.env.example`](Backend/.env.example) to `Backend/.env`. Set `DJANGO_SECRET_KEY` and a URL-safe `POSTGRES_PASSWORD` to randomly generated values, then run `docker compose up --build` from `Backend`. Compose starts PostgreSQL and runs Django migrations before serving the API through Gunicorn. For local SQLite development, setting a persistent `DJANGO_SECRET_KEY` keeps JWTs valid across server restarts.

In a second terminal, from the repository root:

```bash
cd Frontend
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Use `NEXT_PUBLIC_API_BASE_URL` in `Frontend/.env.local` to override the default API base URL.

When deploying to Render and Vercel, set `CORS_ALLOWED_ORIGINS` on the backend to the exact HTTPS origin of the frontend (for example, `https://your-shop.vercel.app`, without a trailing slash). Redeploy after changing it. Render’s assigned hostname is picked up automatically; set `DJANGO_ALLOWED_HOSTS` for additional API domains. Both settings support comma-separated values.

### Sample catalog and local role accounts

From `Backend`, run `python manage.py seed_demo` to add ten sample listings to the configured database. The command preserves existing listings, prices, and stock. The sample seller starts without login access.

For a local SQLite demo with `DJANGO_DEBUG=True`, append `--credentials-file ../.env.bookhub-demo-logins.json`. The command creates separate customer, seller, and application-admin accounts and writes generated passwords to a new, Git-ignored file. For a hosted storefront, add `--storefront-users` to create only customer and seller logins.

## Testing

From `Backend`, run with the virtual environment active:

```bash
python -m pytest -q
```

The [56 backend tests](Backend/tests) cover account setup, authentication, seller administration, catalog operations, cart behavior, checkout, and rentals. For a focused run, use `python -m pytest -q tests/test_05_orders.py tests/test_06_rentals.py`.

## Security, scope and roadmap

- **Storefront.** Search by title, author, or ISBN, filter purchase and rental listings, and view order history. The seller workspace can create catalog metadata while adding a listing.
- **Payments.** Checkout records an unpaid order with payment due on delivery. Online payment processing and delivery reconciliation require additional integrations.
- **Security hardening.** The current frontend stores JWTs in localStorage and mirrors the access token in a JavaScript-readable cookie. For a production deployment, use a deliberate token/session strategy, restrict CORS, use HTTPS, and add rate limits and security regression tests. Seller verification is a review state, not a prerequisite for all listing writes.
- **Concurrency verification.** PostgreSQL is configured for local runs. Checkout retries with the same key return the original order. Parallel last-copy checkout and rental tests on PostgreSQL are still needed to validate this workflow under contention.

- **Product roadmap.** Add payment provider integration, dedicated order management and inventory contention tests, exercise the deployed storefront end to end, and introduce operational metrics.
