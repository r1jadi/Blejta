# Blejta

Online storefront for **Blejta**, a local reseller in Kosovo. Customers browse products, pick sizes/models/colors, and check out with **card (Stripe)** or **cash on delivery**. Admins manage products, orders and users from a built-in dashboard.

| Layer    | Stack                                                                  |
| -------- | ---------------------------------------------------------------------- |
| Frontend | Next.js 16 (App Router), React 19, Tailwind CSS 4, Zustand 5           |
| Backend  | NestJS 11, Prisma 7 (`@prisma/adapter-pg`), PostgreSQL                 |
| Payments | Stripe Payment Element (+ webhooks), cash on delivery                  |
| Tooling  | TypeScript, ESLint 9, Docker multi-stage images, GitHub Actions CI     |

## Features

- Product catalog with variants: clothing sizes, iPhone models, colors, EU foot sizes
- Cart that survives page reloads, syncs to your account, and merges a guest cart on login
- Checkout where **prices and totals are always computed on the server**
- Card payments with 3-D Secure, confirmed by Stripe webhooks; or cash on delivery
- Accounts: sign up, login, profile (email/password change), forgot/reset password by email
- Admin dashboard: products, orders (status, manual orders), users and roles

## Quick start (local development)

**Requirements:** Node.js 22 (20.19+ works) and a PostgreSQL database.

### 1. Database

Use any PostgreSQL 14+. To run one in Docker:

```bash
docker compose up -d postgres   # needs POSTGRES_PASSWORD in the root .env, listens on localhost:5433
```

### 2. Backend (http://localhost:7058)

```bash
cd backend
cp .env.example .env            # set DATABASE_URL and JWT_SECRET
npm install                     # also generates the Prisma client
npx prisma migrate deploy       # create tables
npm run seed                    # optional demo data (see below)
npm run start:dev
```

### 3. Frontend (http://localhost:3000)

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

### Demo accounts (from `npm run seed`)

| Role  | Email                | Password   |
| ----- | -------------------- | ---------- |
| Admin | `admin@blejta.local` | `admin123` |
| User  | `user@example.com`   | `user1234` |

Override them with `SEED_ADMIN_PASSWORD` / `SEED_USER_PASSWORD`. The seed refuses to use default passwords when `NODE_ENV=production`.

## Deploying (Vercel + Supabase)

The frontend and the API deploy as two Vercel projects (root directories `frontend` and `backend`), with Supabase as the database. Follow the step-by-step guide in **[DEPLOYMENT.md](DEPLOYMENT.md)**.

## Running with Docker (production-style)

```bash
cp .env.example .env            # fill in POSTGRES_PASSWORD and JWT_SECRET at minimum
docker compose up --build -d
```

- Storefront: http://localhost:3000, API: http://localhost:7058 (`GET /health` for status)
- The backend container runs `prisma migrate deploy` on start-up.
- `PUBLIC_API_URL` and `STRIPE_PUBLISHABLE_KEY` are baked into the frontend at **build** time, so rebuild after changing them.

## Configuration

All backend settings are validated on boot: the API refuses to start if something required is missing.

| Variable                  | Where    | Notes                                                                 |
| ------------------------- | -------- | --------------------------------------------------------------------- |
| `DATABASE_URL`            | backend  | **Required.** PostgreSQL connection string                            |
| `DIRECT_URL`              | backend  | Prisma CLI only (migrations/seed) when `DATABASE_URL` is pooled, e.g. Supabase |
| `JWT_SECRET`              | backend  | **Required**, 32+ characters                                          |
| `FRONTEND_URL`            | backend  | Used in reset emails and as the allowed CORS origin                   |
| `CORS_ORIGINS`            | backend  | Extra allowed origins, comma-separated; `*` allowed for preview URLs  |
| `DB_POOL_MAX`             | backend  | Connections per instance (default 10, or 3 on Vercel)                 |
| `TRUST_PROXY`             | backend  | `true` behind a reverse proxy (automatic on Vercel)                   |
| `SHIPPING_COST`           | backend  | Flat shipping fee in EUR (default `0`)                                |
| `STRIPE_SECRET_KEY`       | backend  | Empty = card payments disabled                                        |
| `STRIPE_WEBHOOK_SECRET`   | backend  | Needed to mark card orders as paid                                    |
| `EMAIL_SERVICE`, `SMTP_*` | backend  | See `backend/.env.example`. Empty = reset links logged in development |
| `NEXT_PUBLIC_API_URL`     | frontend | Backend URL as seen by the browser                                    |
| `API_URL_SERVER`          | frontend | Backend URL for server rendering, if different (Docker)               |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | frontend | Empty = card option hidden at checkout                     |

Generate a JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Stripe

1. Get test keys from https://dashboard.stripe.com/test/apikeys and set `STRIPE_SECRET_KEY` (backend) and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (frontend).
2. Webhooks:
   - **Local:** `stripe listen --forward-to localhost:7058/payments/webhook`, then put the printed `whsec_…` in `STRIPE_WEBHOOK_SECRET`.
   - **Production:** add an endpoint for `https://<your-api>/payments/webhook` with the events `payment_intent.succeeded`, `payment_intent.payment_failed` and `payment_intent.canceled`.
3. Test with card `4242 4242 4242 4242` (or `4000 0025 0000 3155` for 3-D Secure), any future expiry and any CVC.

An order is only marked paid when Stripe reports that the **full order total** was received.

## Email

Password-reset emails support SendGrid, Gmail, Mailgun, AWS SES, Outlook or any SMTP server; set the variables for one of them from `backend/.env.example`. Without any, the reset link is printed to the backend log in development.

## API overview

| Method & path                       | Access   | Purpose                                     |
| ----------------------------------- | -------- | ------------------------------------------- |
| `GET /products`, `GET /products/:id`| public   | Catalog                                     |
| `POST/PUT/DELETE /products[/:id]`   | admin    | Manage products                             |
| `POST /auth/register`, `/auth/login`| public   | Accounts (rate limited)                     |
| `POST /auth/forgot-password`, `/auth/reset-password` | public | Password reset (rate limited) |
| `GET /auth/me`, `PUT /auth/profile` | user     | Current account                             |
| `GET/PUT /cart`, `POST /cart/clear` | user     | Saved cart                                  |
| `POST /orders`                      | user     | Checkout (server prices the order)          |
| `GET /orders/my-orders`, `GET /orders/:id` | user (own) / admin | Order history          |
| `GET /orders/admin/all`, `POST /orders/admin/create`, `PUT/PATCH/DELETE /orders/:id` | admin | Order management |
| `POST /payments/create-intent`, `/payments/confirm` | user (own order) | Card payment   |
| `POST /payments/webhook`            | Stripe   | Signature-verified payment events           |
| `GET/POST/PUT/DELETE /users[/:id]`  | admin    | User management                             |
| `GET /health`                       | public   | Liveness + database check                   |

## Scripts

| Backend                  |                                      | Frontend            |                         |
| ------------------------ | ------------------------------------ | ------------------- | ----------------------- |
| `npm run start:dev`      | Dev server with reload               | `npm run dev`       | Dev server              |
| `npm run build` / `start`| Production build / run               | `npm run build`     | Production build        |
| `npm run typecheck`      | Type check                           | `npm run lint`      | ESLint                  |
| `npm run prisma:migrate` | Create a migration from schema edits | `npm run typecheck` | Type check              |
| `npm run seed`           | Demo data                            |                     |                         |

## Project structure

```
backend/
  prisma/            schema.prisma, migrations/, seed.ts
  prisma.config.ts   Prisma 7 config (datasource URL, seed command)
  src/
    auth/            JWT auth, guards (JwtAuthGuard, RolesGuard, @AdminOnly)
    products/ cart/ orders/ payments/ users/ email/
    prisma/          PrismaService (one shared client)
    config/          environment validation
    common/          shared DTOs and helpers
frontend/
  app/               routes (App Router)
  components/        UI components
  lib/               API client, stores (auth, cart), types
```
