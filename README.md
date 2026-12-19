# Ecom Shops

A complete, production-shaped e-commerce storefront built with **Next.js 16 (App Router)**, **MongoDB**, **NextAuth**, **Ant Design** and **Razorpay**. Browse products, manage a cart, save a delivery address and pay securely — with an admin dashboard for products, orders, payments and users.

![Next.js](https://img.shields.io/badge/Next.js-16-black) ![React](https://img.shields.io/badge/React-19-blue) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6) ![MongoDB](https://img.shields.io/badge/MongoDB-8-green) ![Tailwind](https://img.shields.io/badge/Tailwind-4-38bdf8)

## Features

**Storefront**
- Responsive landing page with hero, featured products and "how it works"
- Catalog with debounced search and pagination
- Product detail pages with stock awareness, quantity stepper, related products
- Cart with live totals, savings and stock caps
- Secure Razorpay checkout (UPI, cards, netbanking)
- Order history with fulfilment status and live refresh after payment
- Delivery address saved once, reused at checkout

**Admin dashboard**
- Product management with image upload (stored in MongoDB, Vercel-safe)
- Order management with status workflow (processing → dispatched → delivered / returned)
- Payments ledger with captured revenue summary
- User directory with search

**Engineering**
- Server-computed order totals — the client can never influence the price
- Razorpay webhook with HMAC signature verification (`timingSafeEqual`), amount checks and idempotent payment handling
- Atomic stock decrement and cart cleanup after successful payment
- JWT sessions with role-based route protection via `proxy.ts` (Next 16 middleware successor)
- Rate limiting on signup and checkout
- Search inputs sanitized against ReDoS, ObjectId validation on all id routes
- ISR for storefront pages, dynamic sitemap straight from MongoDB
- Legacy order schema support (old parallel arrays and new `items` snapshots render side by side)

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack) |
| UI | React 19, Ant Design 6, Tailwind CSS 4 |
| Auth | NextAuth v4 (credentials + optional Google) |
| Database | MongoDB via Mongoose 9 |
| Payments | Razorpay Orders API + webhooks |
| Data fetching | SWR + axios |
| Validation | Hand-rolled validators, `escapeRegex`, `Intl.NumberFormat` |

## Getting started

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env.local   # then fill in the values

# 3. Seed demo data (products + demo accounts)
npm run seed

# 4. Run
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Demo accounts (after `npm run seed`)

| Role | Email | Password |
| --- | --- | --- |
| Customer | `user@demo.com` | `user123` |
| Admin | `admin@demo.com` | `admin123` |

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DB_URL` | yes | MongoDB connection string |
| `DB_NAME` | no | Database name (defaults to `ecom`) |
| `SERVER` | yes | Public site URL, used for metadata and sitemap |
| `NEXTAUTH_URL` | yes | Auth callback base URL (e.g. `http://localhost:3000`) |
| `NEXTAUTH_SECRET` | yes | Session signing secret (`openssl rand -base64 32`) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | no | Enables "Continue with Google" |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | yes | Server-side Razorpay credentials |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | yes | Razorpay key exposed to checkout |
| `RAZORPAY_WEBHOOK_SECRET` | yes | Verifies webhook signatures |

## Payment flow

```
POST /api/razorpay/order
  ├─ builds the order from the *database* cart (prices, discounts, stock)
  ├─ creates a pending Order document
  └─ creates a Razorpay order with server-computed amount

Razorpay checkout (client) ──> payment.captured webhook
  ├─ HMAC signature verified with timingSafeEqual
  ├─ amount compared against grossTotal (paise)
  ├─ idempotent: skips already-paid orders
  ├─ stock decremented atomically, cart cleared, Payment recorded
  └─ /user/orders shows the confirmed order
```

The webhook is the only place a payment is marked as paid — the client-side success callback just refreshes the UI.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build (sitemap generated in `postbuild`) |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint across the repo |
| `npm run seed` | Seed demo products and accounts |
| `npm run create-admin` | Interactive CLI to create a user or admin |

## Project structure

```
app/
  api/              REST routes (auth, product, cart, order, razorpay, payment…)
  product/[slug]/   Product detail (ISR)
  products/         Searchable catalog
  user/             Customer dashboard (cart, orders, settings)
  admin/            Admin dashboard (products, orders, payments, users)
components/         UI components (storefront, user, admin, shared)
lib/                Auth, DB singleton, helpers, validators, rate limiting
models/             Mongoose models (user, product, cart, order, payment, image)
cli/                Seed and admin-creation scripts
proxy.ts            Route protection (Next 16 proxy convention)
```

## Security notes

- Order amounts, user identity and item snapshots are **always** derived server-side.
- Webhook signatures use constant-time comparison; replayed events are ignored.
- Product images are validated (type + 2 MB cap) and stored in MongoDB, not on disk.
- Prices, discounts and quantities are validated on both create and update.
- Sensitive routes are guarded by `getAuth(role)`; login redirects preserve `callbackUrl`.