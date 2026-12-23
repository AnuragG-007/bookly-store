# BookHub

BookHub is a full-stack marketplace for buying and renting books. Customers can search the catalog, check out a cart, and return rentals. Sellers manage listings, pricing, and inventory. Administrators review seller profiles and update their verification status.

Purchases and rentals draw from the same inventory. Checkout records the price and shipping address at the time of purchase, reduces stock, and clears the cart in one database transaction. A rental takes one copy out of circulation until it is returned.

## Architecture

| Layer | Stack and responsibilities |
| --- | --- |
| Frontend | Next.js 14 App Router, React, and TypeScript. Tailwind CSS for styling, TanStack Query and Axios for API calls, and React Hook Form with Zod for form validation. |
| Backend | Django 5 and Django REST Framework. Serializers validate requests, permission classes control access, and service modules implement workflows such as checkout and rental returns. |
| Data and tooling | Django ORM and migrations, SQLite for local development, PostgreSQL 15 via Docker Compose, Simple JWT for API authentication, drf-spectacular for OpenAPI, and pytest-django for API tests. |

The backend is organized into `users`, `books`, `cart`, `orders`, and `rentals` under [`Backend/apps`](Backend/apps). The [frontend routes](Frontend/src/app) group the storefront, authentication, seller workspace, and administrator screens.

## Run locally

Use Python 3.11 or 3.12 and Node.js 20 or later. Clone the repository first.

```bash
git clone https://github.com/AnuragG-007/bookly-store.git
cd bookly-store
```

### Backend

From the repository root, run the following in PowerShell.

```powershell
cd Backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py runserver
```

On macOS or Linux, use `.venv/bin/python` in place of `.\.venv\Scripts\python.exe`.

A fresh clone uses SQLite with an empty catalog. Open [Swagger UI](http://127.0.0.1:8000/api/docs/) to explore the API. The [OpenAPI schema](http://127.0.0.1:8000/api/schema/) and [ReDoc](http://127.0.0.1:8000/api/redoc/) are also available.

For PostgreSQL, copy [`Backend/.env.example`](Backend/.env.example) to `Backend/.env`, set a generated `DJANGO_SECRET_KEY` and a generated URL-safe `POSTGRES_PASSWORD`, then run `docker compose up --build` from `Backend`. Compose runs migrations before starting the API. For a persistent signing key during local development, set `DJANGO_SECRET_KEY` in `Backend/.env`. Otherwise, restarting the development server invalidates existing JWTs.

### Frontend

Open a second terminal at the repository root.

```bash
cd Frontend
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The frontend defaults to `http://127.0.0.1:8000/api/v1/`. To use a different API base URL, set `NEXT_PUBLIC_API_BASE_URL` in `Frontend/.env.local`.

## Interview walkthrough

Use Swagger UI or an HTTP client for the workflows below. API paths are relative to `/api/v1/`. For authenticated requests, pass the `access` token returned by login as `Authorization: Bearer <access_token>`.

| Step | What to try | What to look for |
| --- | --- | --- |
| Set up a seller | `POST auth/register/` with `email`, `password`, `first_name`, `last_name`, `role: "SELLER"`, and `store_name`. Sign in with `POST auth/login/`. | Seller signup creates an unverified seller profile. |
| Create a listing | As the seller, create a category, author, and publisher with `POST books/categories/`, `POST books/authors/`, and `POST books/publishers/` using a `name` for each. Then `POST books/` with their returned IDs as `category_id`, `author_id`, and `publisher_id`, plus `title`, `isbn`, `description`, `price`, `rental_price`, and `stock_quantity`. | Set stock to at least two and leave purchase and rental availability enabled. Try `GET books/?search=<title>&ordering=price` without a token. |
| Buy a book | Register and sign in as a separate `CUSTOMER`. Send `book_id` and `quantity: 1` to `POST cart/items/`, then send `shipping_address` to `POST orders/checkout/`. | `GET orders/` shows the order with its unit price, `GET cart/` shows an empty cart, and the listing has one fewer copy. |
| Rent and return | As the customer, send `book_id` and `rental_days: 7` to `POST rentals/`, then call `POST rentals/<rental_id>/return/` using the returned rental ID. | The rental has a due date and a fee based on the daily rate. Returning it records the return date and restores one copy. |
| Review seller verification | Run `python manage.py createsuperuser` from `Backend` using the project virtual environment. Sign in through the API, call `GET admin-panel/sellers/`, then `POST admin-panel/sellers/<seller_id>/approve/` or `POST admin-panel/sellers/<seller_id>/reject/`. | The seller profile's `verified` flag changes. Listing permissions currently check the seller role, profile, and listing ownership. |

The Next.js screens cover the storefront, cart, checkout, rentals, and seller and admin workspaces. Several frontend calls still use paths that differ from the Django routes, including account registration, cart additions, and seller administration. Use the API walkthrough for these flows. Checkout simulates a successful payment and has no payment gateway integration.

## Code to review

- [Checkout service](Backend/apps/orders/services.py) validates sale availability and stock, preserves unit prices and shipping details, and commits the order, inventory changes, and cart cleanup together.
- [Rental service](Backend/apps/rentals/services.py) calculates the rental fee and due date, updates inventory on issue and return, and rejects a second return. Rental queries update overdue records when read.
- [Catalog views](Backend/apps/books/views.py) expose search, filters, and ordering. [Catalog permissions](Backend/apps/books/permissions.py) allow public reads and apply role and ownership checks to writes.

## Tests

Run the backend suite from `Backend` with the virtual environment active, or use its Python executable directly.

```bash
python -m pytest -q
```

The [54 API tests](Backend/tests) cover authentication, seller administration, catalog permissions, carts, checkout, and rentals. To focus on the inventory workflows, run `python -m pytest -q tests/test_05_orders.py tests/test_06_rentals.py`.
