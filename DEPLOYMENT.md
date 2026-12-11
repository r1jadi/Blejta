# Deploying to Vercel + Supabase

The app deploys as **two Vercel projects** from this one repository, plus a **Supabase** Postgres database:

```
Browser ──► blejta-frontend (Vercel, Next.js)  ──►  blejta-backend (Vercel, NestJS function)  ──►  Supabase Postgres
```

Budget about 20 minutes. Do the steps in order: the frontend needs the backend's URL, and the backend needs the frontend's.

---

## 1. Supabase: create the database

1. Create a project at https://supabase.com/dashboard. Pick a region close to your customers. `backend/vercel.json` and `frontend/vercel.json` run the app in London (`lhr1`); if your database is elsewhere, change `regions` in both to the nearest Vercel region (e.g. `fra1` for Frankfurt). **Save the database password.**
2. Open **Connect** (top bar), then **ORMs → Prisma**, or the **Connection string** tab. You need two strings:

   | Name           | Which Supabase string                 | Port   | Used by                                 |
   | -------------- | ------------------------------------- | ------ | --------------------------------------- |
   | `DATABASE_URL` | **Transaction pooler**                | `6543` | the running API on Vercel               |
   | `DIRECT_URL`   | **Session pooler** (works over IPv4)  | `5432` | migrations and seeding (Prisma CLI)     |

   Add `?pgbouncer=true` to the end of `DATABASE_URL`. They look like this:

   ```
   DATABASE_URL=postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true
   DIRECT_URL=postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres
   ```

   If the password contains characters like `@ : / ? #`, URL-encode them (e.g. `@` → `%40`).

3. **Create the tables** from your computer:

   ```bash
   cd backend
   # PowerShell: $env:DIRECT_URL="postgresql://...:5432/postgres"
   DIRECT_URL="postgresql://...:5432/postgres" npx prisma migrate deploy
   ```

4. **Create your admin account** (replace the password):

   ```bash
   DATABASE_URL="<DIRECT_URL value>" NODE_ENV=production SEED_ADMIN_PASSWORD="a-long-unique-password" SEED_USER_PASSWORD="another-password" npm run seed
   ```

   This creates `admin@blejta.local` plus two demo products. Change the admin email afterwards from the Profile page, and delete the test user and demo products in the admin panel if you don't want them.

5. **Optional but recommended:** in Supabase go to **Project Settings → Data API** and turn the Data API **off**. The app only uses Prisma, never Supabase's REST API. The migrations already enable Row Level Security on every table, so the API returns nothing even if you leave it on.

> **Never** paste the database password or connection strings into the frontend project or any `NEXT_PUBLIC_*` variable.

---

## 2. Vercel: deploy the backend

1. https://vercel.com/new → import the GitHub repo `Blejta`.
2. **Root Directory:** `backend`. Vercel detects **NestJS** automatically; leave build and output settings at their defaults.
3. **Environment variables** (Production, and Preview if you use previews):

   | Variable                | Value                                                                                   |
   | ----------------------- | --------------------------------------------------------------------------------------- |
   | `NODE_ENV`              | `production`                                                                            |
   | `DATABASE_URL`          | Supabase **transaction pooler** string (port 6543, with `?pgbouncer=true`)              |
   | `JWT_SECRET`            | A new random value: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
   | `FRONTEND_URL`          | Put `https://example.com` for now; you'll set the real URL in step 4                     |
   | `STRIPE_SECRET_KEY`     | `sk_test_…` / `sk_live_…` (leave unset for cash on delivery only)                       |
   | `STRIPE_WEBHOOK_SECRET` | From step 5 (leave unset for now)                                                       |
   | `EMAIL_SERVICE` + keys  | e.g. `sendgrid` + `SENDGRID_API_KEY`, `EMAIL_FROM`, `EMAIL_FROM_NAME`                   |
   | `SHIPPING_COST`         | Optional flat fee in EUR, default `0`                                                   |

4. **Deploy.** Then open `https://<backend-project>.vercel.app/health`; it should return `{"status":"ok"}`. If it says the database is unreachable, recheck `DATABASE_URL`.

> **Deployment Protection:** Vercel may protect preview deployments with a login wall, which blocks API calls from the browser. Production deployments are public by default. If previews of the frontend need a preview backend, disable protection for the backend project or use the production API.

---

## 3. Vercel: deploy the frontend

1. https://vercel.com/new → import the same repo again.
2. **Root Directory:** `frontend` (Next.js is detected automatically).
3. **Environment variables:**

   | Variable                             | Value                                                     |
   | ------------------------------------ | --------------------------------------------------------- |
   | `NEXT_PUBLIC_API_URL`                | `https://<backend-project>.vercel.app` (no trailing slash) |
   | `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | `pk_test_…` / `pk_live_…` (leave unset to hide card payments) |

4. **Deploy.** `NEXT_PUBLIC_*` values are baked in at build time, so **redeploy** whenever you change them.

---

## 4. Connect the two

1. In the **backend** project set `FRONTEND_URL` to the frontend's production URL (e.g. `https://blejta.vercel.app`, or your own domain), then **redeploy the backend**.
2. For preview deployments of the frontend, add a pattern to `CORS_ORIGINS`, scoped to your team, for example:
   `CORS_ORIGINS=https://blejta-frontend-*-your-team.vercel.app`
   Never use `https://*.vercel.app`: anyone can deploy there.
3. Open the shop, sign in as the admin, and check that products, cart and checkout work.

---

## 5. Stripe webhooks (only if you take card payments)

1. Stripe Dashboard → **Developers → Webhooks → Add endpoint**
   - URL: `https://<backend-project>.vercel.app/payments/webhook`
   - Events: `payment_intent.succeeded`, `payment_intent.payment_failed`, `payment_intent.canceled`
2. Copy the signing secret (`whsec_…`) into the backend's `STRIPE_WEBHOOK_SECRET` and redeploy.
3. Place a test order with card `4242 4242 4242 4242`; it should show as **Paid** in the admin panel.

---

## 6. Automatic migrations (recommended)

The GitHub Actions workflow applies new migrations to Supabase on every push to `main`, after the backend checks pass. Enable it by adding a repository secret:

GitHub → repo **Settings → Secrets and variables → Actions → New repository secret**
- Name: `DIRECT_URL`
- Value: the Supabase **session pooler** string (port 5432)

Without the secret the step is skipped and you run `npx prisma migrate deploy` yourself (step 1.3) whenever a change adds a migration.

> Vercel and GitHub Actions run in parallel, so for a change that removes or renames columns, apply the migration first or make the change in two backward-compatible steps.

---

## Custom domain

Add the domain to the **frontend** project (Vercel → Settings → Domains), then update the backend's `FRONTEND_URL` to it and redeploy. Optionally give the backend a subdomain such as `api.yourdomain.com` and update the frontend's `NEXT_PUBLIC_API_URL` (then redeploy the frontend).

## Good to know

- **Rate limiting is per serverless instance.** Login brute-force protection still applies, but limits are not shared across instances. For stricter limits, put a shared store (e.g. Upstash Redis) behind `@nestjs/throttler`.
- **Connection pooling:** each backend instance keeps up to `DB_POOL_MAX` (default 3 on Vercel) connections to Supabase's pooler, which is plenty for this app.
- **Cold starts:** the first request after a quiet period takes a second or two while the function boots.
- **Free tiers:** Supabase pauses free projects after a week without activity; Vercel Hobby is for non-commercial use. A live shop should be on paid plans.
- **Request size:** Vercel limits request bodies to 4.5 MB, which is fine here: product images are stored as URLs.

## Troubleshooting

| Symptom | Fix |
| ------- | --- |
| `/health` returns 503 | `DATABASE_URL` is wrong, or the Supabase project is paused |
| Backend logs `JWT_SECRET must be at least 32 characters` | Set a longer `JWT_SECRET` |
| Browser console shows CORS errors | `FRONTEND_URL` / `CORS_ORIGINS` doesn't match the site's exact origin; redeploy the backend after changing it |
| Shop shows "No products available yet" but the admin panel has products | `NEXT_PUBLIC_API_URL` is wrong or missing; fix it and redeploy the frontend |
| `prepared statement "s0" already exists` | Add `?pgbouncer=true` to `DATABASE_URL` |
| `P1001: Can't reach database server` when migrating | Use the **session pooler** string for `DIRECT_URL` (the direct `db.<ref>.supabase.co` host is IPv6-only) |
| Card orders stay "Pending" | Webhook not set up, or `STRIPE_WEBHOOK_SECRET` doesn't match the endpoint |
