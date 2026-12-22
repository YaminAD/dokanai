# DokanAI

> **TL;DR for reviewers**
>
> DokanAI helps a small shop owner in Bangladesh list products and take orders from a phone. The seller uploads product photos, AI writes the listing in Bangla and English, the shop gets a public catalog link, and buyer orders land in the seller's dashboard.
>
> - **Live demo:** https://dokanai-self.vercel.app (demo login `demo@dokanai.app` / `demo12345`)
> - **Architecture:** Next.js 16 App Router on Vercel, Supabase for Auth, Postgres with Row Level Security and Storage, and one server-side AI call that falls back to sample drafts when no key is set.
> - **Demo GIF:** ![Demo](docs/demo.gif)

**An AI product-listing and order assistant for small e-commerce sellers in Bangladesh.**

DokanAI helps a small shop owner or Facebook-page seller list products and take orders from a low-end Android phone. The seller uploads a product photo, AI writes the listing in Bangla and English, and the shop gets a public catalog link. Buyers order through WhatsApp or a short order form, and every order lands in the seller's dashboard.

The interface supports **English and Bangla** with a one-tap switch. The choice is stored in a cookie and applies to every page.

---

## Live demo

- **App:** https://dokanai-self.vercel.app
- **Demo shop catalog:** https://dokanai-self.vercel.app/s/ronger-haat
- **Demo seller login:** `demo@dokanai.app` / `demo12345`
- **Source:** https://github.com/YaminAD/dokanai

The live app runs on the free Vercel plan with a free Supabase project. The AI listing runs in mock mode (sample drafts) until an `AI_API_KEY` is added to Vercel. Google sign-in needs a Google Cloud OAuth client, so only email sign-in is enabled in the live demo.

---

## What it does

- **Seller accounts:** email/password and Google sign-in through Supabase Auth.
- **Shop setup:** shop name, public link (`/s/[slug]`), WhatsApp number and optional logo.
- **AI listing flow:** upload 1–3 photos, choose the condition, get a Bangla + English title, Bangla + English description, suggested category, 5–8 search tags and a suggested BDT price range. Every field stays editable before saving.
- **Public catalog:** a clean, mobile-first product grid at `/s/[slug]`. Every product has an **Order via WhatsApp** button with a prefilled message that includes the product name, price and order-form link. A secondary link opens the order form directly.
- **Public order form:** buyer name, phone, quantity, delivery address and notes. The order is saved to the seller's dashboard. The buyer can also send the same details to the seller on WhatsApp.
- **Seller dashboard:** total products, live products, new / confirmed / delivered orders, a 7-day daily order chart (Dhaka time) and recent orders.
- **Products:** list, add, edit and delete. Products can be published or kept as drafts.
- **Orders:** responsive table on desktop and cards on mobile, with a status dropdown (`new`, `confirmed`, `delivered`) that saves immediately.
- **AI without a key:** if no AI key is set, or the provider fails, a built-in mock mode returns editable sample drafts. The whole listing flow still works.
- **Demo seed:** creates one demo shop, four products and three orders.

### Demo seed contents

| Item | Value |
| --- | --- |
| Shop | **Ronger Haat** (`/s/ronger-haat`) |
| Products | Handwoven Jute Tote Bag (৳850), Cotton Panjabi (৳1,450), Ceramic Tea Cup Set (৳1,200), Nakshi Kantha Cushion Cover (৳650) |
| Orders | 1 new, 1 confirmed, 1 delivered |
| Demo login | `demo@dokanai.app` / `demo12345` |

The demo login can be changed with `SEED_DEMO_EMAIL` and `SEED_DEMO_PASSWORD`. Change or remove the demo account before using the project with real customer data.

---

## Architecture

```text
                       +----------------------------------+
                       |        Seller or Buyer           |
                       |   phone / desktop browser        |
                       +----------------+-----------------+
                                        |
                                        | HTTPS
                                        v
        +---------------------------------------------------------------+
        |                  Next.js 16 App Router on Vercel              |
        |                                                               |
        |  Public pages              Seller pages           Server      |
        |  /                         /dashboard              Actions     |
        |  /login, /signup           /dashboard/products     (Zod checks)|
        |  /s/[slug]                 /dashboard/products/new             |
        |  /order/[productId]        /dashboard/products/[id]/edit       |
        |                            /dashboard/orders                   |
        |                            /onboarding                         |
        |                                                               |
        |  src/proxy.ts  ->  refreshes Supabase session, guards seller   |
        |                    routes, redirects signed-in users            |
        +------+----------------------+----------------------+----------+
               |                      |                      |
               | Auth + DB            | Storage              | AI request
               v                      v                      v
     +-------------------+  +-------------------+  +-------------------------+
     |   Supabase Auth   |  | Supabase Storage  |  | AI provider              |
     | email + Google    |  | product-images    |  | openai / openrouter /    |
     +---------+---------+  | store-logos       |  | groq / gemini            |
               |            +-------------------+  +------------+------------+
               v                                               |
     +-------------------+                                     | no key or error
     | Supabase Postgres |                                     v
     | stores            |                          +-------------------------+
     | products          |                          | Mock sample drafts       |
     | orders            |                          | (hardcoded, editable)    |
     | Row Level Security|                          +-------------------------+
     +-------------------+

     Buyer tap "Order via WhatsApp"
        -> https://wa.me/<shop number>?text=<product, price, /order/[productId]>
        -> buyer submits the order form
        -> order INSERT (status = new) through RLS
        -> seller sees it in /dashboard and /dashboard/orders
```

### AI function

There is one server-side entry point for listing generation:

- File: `src/lib/ai/generate-listing.ts`
- Function: `generateProductListing(input)`
- Input schema: `src/lib/validation.ts` → `generateListingInputSchema`
- Output schema: `src/lib/ai/schema.ts` → `listingOutputSchema` / `generationResultSchema`

Input:

```ts
{
  images: string[];            // 1–3 public image URLs
  condition: "new" | "like_new" | "used" | "refurbished";
  categoryHint?: Category | null;
  extraDetails?: string | null; // up to 300 characters
}
```

Output:

```ts
{
  listing: {
    title_en, title_bn,
    description_en, description_bn,
    category,
    tags,                       // 5–8 lowercase tags
    price_min, price_max        // integers in BDT
  },
  meta: {
    source: "ai" | "mock",
    provider, model,
    notice?: "missing_api_key" | "mock_mode" | "provider_error"
  }
}
```

The function validates the provider's JSON with Zod. Any missing key, unknown provider, timeout, HTTP error or invalid response falls back to `src/lib/ai/mock.ts`. The UI reads `meta.source` and `meta.notice` to explain whether the draft came from AI or from the sample library.

### Monthly AI listing cap

Each store has a monthly AI listing-generation cap.

- **Columns on `stores`:**
  - `ai_generation_limit` (integer, default `50`)
  - `ai_generations_used_this_month` (integer, default `0`)
  - `ai_usage_reset_at` (timestamptz, default start of the next Dhaka calendar month)
- **Check:** `generateProductListing()` reads the seller's usage before it calls the provider (and before the mock draft) and throws `Monthly AI listing limit reached` when usage is at or over the limit. The provider is not called in that case.
- **Increment:** The counter increases only after a successful generation, including mock drafts and provider fallbacks.
- **Reset:** `reset_ai_usage_if_due()` (server helper `resetAiUsageIfDue()` in `src/lib/ai/usage.ts`) clears the counter when `ai_usage_reset_at` has passed and sets `ai_usage_reset_at` to the start of the next Dhaka calendar month.
- **RPCs (security definer, owned by `postgres`, check `auth.uid()` owns the store):**
  - `get_ai_usage()` — resets when due and returns `limit`, `used`, `remaining`, `reset_at`.
  - `increment_ai_generation()` — resets when due, then increments by 1 if under the limit.
  - `reset_ai_usage_if_due()` — resets only the logged-in seller's store when due.
- **RLS / trigger:** Sellers can read their own usage through the existing stores select policy. A trigger `protect_store_ai_usage` forces the default values on insert and keeps the old values on update for seller sessions, so a seller cannot set the limit or counter directly. Only the service role (and the postgres-owned RPCs) can change them.
- **UI:** `/dashboard/products/new` shows the remaining count, the reset date when the limit is reached, and a friendly Bangla/English message. The limit applies in live mock mode too.
- **Migration:** `supabase/migrations/2026-12-22-ai-usage-cap-csv-export.sql` applies the same changes to an existing database. `supabase/schema.sql` includes them for fresh installs.

### CSV export

Two seller-only routes stream CSV downloads with a UTF-8 BOM (for Bangla in Excel) and RFC 4180 escaping for commas, quotes and newlines. Both require a logged-in seller and read only that seller's own store through RLS.

- **Products:** `GET /api/dashboard/products/export` — button on `/dashboard/products`.
  - Columns: `id`, `store_id`, `title_en`, `title_bn`, `description_en`, `description_bn`, `price`, `category`, `tags`, `images`, `status`, `created_at`.
  - `tags` are joined with `; ` and `images` with ` | `.
- **Orders:** `GET /api/dashboard/orders/export` — button on `/dashboard/orders`.
  - Columns: `order_id`, `product_title`, `customer_name`, `customer_phone`, `quantity`, `address`, `notes`, `status`, `created_at`.
  - `product_title` uses the product's English title, or the Bangla title if English is missing, or an empty cell if the product was removed.

### Row Level Security

The SQL in `supabase/schema.sql` enables RLS on every table.

- **stores:** readable by everyone because the shop profile is public catalog data (including the seller's own AI usage fields). Insert, update and delete require `owner_id = auth.uid()`. The `protect_store_ai_usage` trigger blocks sellers from setting `ai_generation_limit`, `ai_generations_used_this_month` or `ai_usage_reset_at` directly on insert or update; the security-definer RPCs and the service role can still change them.
- **products:** anyone can read rows where `status = 'active'`. A seller can read all products in their own shop, including drafts. Insert, update and delete require ownership, checked through the security-definer helper `owns_store(store_id)`.
- **orders:** anyone can insert a `new` order only for an active product that belongs to the given shop. Buyers cannot read orders back. Only the shop owner can select, update or delete orders for their shop.
- **storage:** both buckets are public for reading. Upload, update and delete require the file path to start with the seller's own user ID (`<auth.uid()>/...`).

All database writes also pass through Zod validation in server actions. The browser never receives the Supabase service-role key.

---

## Screenshots

Real screenshots from the live app at https://dokanai-self.vercel.app, taken at phone width.

| Screen | File |
| --- | --- |
| Landing page | `docs/screenshots/landing.png` |
| AI product form | `docs/screenshots/ai-product-form.png` |
| Public catalog | `docs/screenshots/catalog.png` |
| Order form | `docs/screenshots/order-form.png` |
| Seller dashboard | `docs/screenshots/dashboard.png` |
| Orders | `docs/screenshots/orders.png` |

### Landing page

![Landing page](docs/screenshots/landing.png)

### AI product form

![AI product form](docs/screenshots/ai-product-form.png)

### Public catalog

![Public catalog](docs/screenshots/catalog.png)

### Order form

![Order form](docs/screenshots/order-form.png)

### Seller dashboard

![Seller dashboard](docs/screenshots/dashboard.png)

### Orders

![Orders](docs/screenshots/orders.png)

---

## Tech stack

- Next.js 16 (App Router), React 19, TypeScript
- Tailwind CSS 4 with a custom warm palette (cream, terracotta, leaf green, honey)
- Self-hosted fonts: Plus Jakarta Sans for English and Hind Siliguri for Bangla (via Fontsource)
- Supabase: Auth, Postgres, Row Level Security, Storage
- Zod 4 for input validation
- Lucide icons
- `tsx` for the seed script

---

## Project structure

```text
.
├── .env.example
├── README.md
├── next.config.ts
├── package.json
├── public/demo/                  # bundled demo artwork and shop logo
├── scripts/seed.ts               # demo user, store, products and orders
├── supabase/schema.sql           # tables, RLS policies, storage buckets
├── docs/screenshots/             # add your screenshots here
└── src/
    ├── proxy.ts                  # Next.js 16 session refresh and route guard
    ├── app/
    │   ├── layout.tsx, globals.css, page.tsx, not-found.tsx, icon.svg
    │   ├── login/page.tsx, signup/page.tsx
    │   ├── onboarding/page.tsx
    │   ├── auth/callback/route.ts
    │   ├── dashboard/layout.tsx, page.tsx
    │   ├── dashboard/products/page.tsx
    │   ├── dashboard/products/new/page.tsx
    │   ├── dashboard/products/[id]/edit/page.tsx
    │   ├── dashboard/orders/page.tsx
    │   ├── s/[slug]/page.tsx
    │   └── order/[productId]/page.tsx
    ├── components/               # forms, nav, buttons, status badges, landing pieces
    └── lib/
        ├── actions/              # auth, store, products, AI generation, orders
        ├── ai/                   # schema, mock samples, single generation function
        ├── supabase/             # browser client, server client, proxy helper, config
        ├── auth.ts, data.ts      # verified user and dashboard/catalog queries
        ├── validation.ts         # Zod schemas
        ├── dictionary.ts         # English + Bangla UI strings
        ├── catalog.ts, upload.ts, types.ts, utils.ts
        └── locale.ts, locale-client.ts, i18n.ts
```

---

## Setup

### 1. Requirements

- Node.js 20.9 or newer (Node 24 was used for the production build)
- A free [Supabase](https://supabase.com) project
- Optional: an AI provider API key (OpenAI, OpenRouter, Groq or Gemini)
- A [Vercel](https://vercel.com) account for deployment

### 2. Install

```bash
npm install
cp .env.example .env.local
```

### 3. Create the Supabase database

1. Open your Supabase project.
2. Go to **SQL Editor** and create a new query.
3. Paste the full contents of `supabase/schema.sql` and run it.
4. This creates the `stores`, `products` and `orders` tables, all RLS policies, the `owns_store` helper, the AI usage cap functions/trigger, and the two public storage buckets with upload rules.
5. Existing projects: run `supabase/migrations/2026-12-22-ai-usage-cap-csv-export.sql` in the SQL Editor to add the AI usage cap columns, trigger and RPCs.

### 4. Configure Supabase Auth

In **Authentication → URL Configuration**:

- **Site URL:** `http://localhost:3000` for local work, or your Vercel URL in production.
- **Redirect URLs:** add
  - `http://localhost:3000/auth/callback`
  - `https://<your-vercel-domain>/auth/callback`

Email/password sign-in works after you copy the project URL and publishable key into `.env.local`. For local testing, you can disable "Confirm email" under **Authentication → Providers → Email**; otherwise buyers must click the confirmation link before logging in.

For Google sign-in:

1. In **Authentication → Providers → Google**, enable Google and copy the callback URL shown there. It looks like `https://<project-ref>.supabase.co/auth/v1/callback`.
2. In Google Cloud Console, create an OAuth 2.0 Client ID (Web application) and add that callback URL as an **Authorized redirect URI**.
3. Add your app URLs (`http://localhost:3000` and your Vercel URL) as **Authorized JavaScript origins**.
4. Paste the Google Client ID and Client Secret into the Supabase Google provider settings.

### 5. Fill in environment variables

Edit `.env.local`. See the table below for every variable.

### 6. Seed the demo shop

```bash
npm run seed
```

This uses the service-role key to create the demo seller and shop, then inserts or refreshes four products and three orders with fixed IDs. Run it against the same Supabase project your app uses. The script prints the catalog URL and login details when it finishes.

### 7. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Useful pages:

- `/` — landing page
- `/signup` and `/login` — seller accounts
- `/dashboard` — seller dashboard
- `/dashboard/products/new` — the photo + AI listing flow
- `/s/ronger-haat` — demo catalog (after seeding)
- `/order/<productId>` — public order form

### 8. Checks and scripts

```bash
npm run lint        # ESLint
npm run typecheck   # TypeScript
npm run build       # production build
npm run start       # serve the production build
npm run seed        # reset/refresh the demo shop
```

---

## Environment variables

| Variable | Required | Used by | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Yes | app + seed | Public base URL with no trailing slash. `http://localhost:3000` locally; your Vercel URL in production. Used in WhatsApp order-form links. |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | app + seed | Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | app | Supabase publishable key (`sb_publishable_...`). If your project only shows the legacy anon key, set `NEXT_PUBLIC_SUPABASE_ANON_KEY` instead. |
| `SUPABASE_SERVICE_ROLE_KEY` | Seed only | `scripts/seed.ts` | Server-only key. Never prefix it with `NEXT_PUBLIC_` and never commit it. |
| `AI_PROVIDER` | No | app | `openai` (default), `openrouter`, `groq`, `gemini` or `mock`. |
| `AI_MODEL` | No | app | Optional model override. Defaults: `gpt-4o-mini` (OpenAI), `openai/gpt-4o-mini` (OpenRouter), `llama-3.1-8b-instant` (Groq), `gemini-2.0-flash` (Gemini). |
| `AI_API_KEY` | No | app | Key for the selected provider. Without it, mock mode is used. Provider-specific names also work: `OPENAI_API_KEY`, `OPENROUTER_API_KEY`, `GROQ_API_KEY`, `GEMINI_API_KEY`. |
| `SEED_DEMO_EMAIL` | No | seed | Overrides `demo@dokanai.app`. |
| `SEED_DEMO_PASSWORD` | No | seed | Overrides `demo12345`. |

The AI provider is only called from the server. If you choose a Groq or OpenRouter model, make sure that model accepts image input; otherwise the call fails and the app cleanly shows a sample draft. For Gemini, product images are fetched server-side and sent as inline image data.

Without Supabase variables, the landing page, login and signup pages still render. Login and signup show a setup card instead of a form, and seller/public data pages redirect or show their empty state.

---

## Deploy to Vercel

1. Push this folder to a Git repository (GitHub, GitLab or Bitbucket).
2. In Vercel, choose **Add New → Project** and import the repository. The Next.js preset can stay as detected; no custom build command is needed.
3. Add these environment variables in **Project Settings → Environment Variables** for Production (and Preview if you want):
   - `NEXT_PUBLIC_APP_URL` = `https://<your-vercel-domain>`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `AI_PROVIDER`, `AI_API_KEY`, optional `AI_MODEL`
   - Do not add `SUPABASE_SERVICE_ROLE_KEY` unless you need it in a server-only script; the deployed app does not use it.
4. Deploy.
5. In Supabase **Authentication → URL Configuration**, set the Site URL to your Vercel URL and add `https://<your-vercel-domain>/auth/callback` to the redirect URLs. Also add the Vercel URL to the Google OAuth authorized origins if you use Google sign-in.
6. Run `npm run seed` once from your computer with `.env.local` pointing at the production Supabase project and `NEXT_PUBLIC_APP_URL` set to the Vercel URL. This creates the demo shop on the live site. If you changed the data model, rerun `supabase/schema.sql` first.

The live demo is deployed at https://dokanai-self.vercel.app. Pushes to `main` on GitHub redeploy it automatically.

---

## Production mode checklist

Before a real shop uses this app with real customer data:

- [ ] **Remove or change the demo account.** Delete the seeded `demo@dokanai.app` user in Supabase **Authentication → Users** (or reseed with `SEED_DEMO_EMAIL` and `SEED_DEMO_PASSWORD` set to a strong password). Never leave `demo12345` active on a live shop.
- [ ] **Set `AI_API_KEY` in the deployment environment.** Add `AI_PROVIDER`, `AI_API_KEY` (and optionally `AI_MODEL`) in Vercel **Project Settings → Environment Variables**, then redeploy. Without a key, listings come from the mock sample drafts.
- [ ] **Set the per-store AI generation cap.** Each store defaults to 50 listings per month. To change it for a store, run this in the Supabase SQL Editor (sellers cannot change it themselves because of the `protect_store_ai_usage` trigger):

  ```sql
  update public.stores set ai_generation_limit = 200 where id = '<store-id>';
  ```

- [ ] **Enable database backups and verify CSV export.** Turn on daily backups (or point-in-time recovery) on the Supabase project plan. Then log in as the seller, click **Export CSV** on `/dashboard/products` and `/dashboard/orders`, and open both files in Excel to check that Bangla text shows correctly.
- [ ] **Add error monitoring.** Wire an error tracker (for example Sentry) into the Next.js app and check that server action errors and failed AI calls are reported.
- [ ] **Isolate each client's Supabase and Vercel projects.** Each client shop gets its own Supabase project, its own Vercel project and its own environment variables. Do not share one database or one deployment between clients.

---

## What I'd build next

- **Courier booking integration (Pathao / Steadfast):** send a confirmed order to the courier from the dashboard and store the tracking number on the order.
- **COD reconciliation view:** compare cash-on-delivery orders with courier payouts and mark which orders were paid.
- **Bulk product import (CSV and batch photo upload):** add many products at once instead of one form at a time.
- **WhatsApp order-status notifications:** message the buyer when an order moves to confirmed or delivered.

---

## Current verification status

- `npm run lint` — passed
- `npm run typecheck` — passed
- `npm run build` — passed (Next.js 16.5.3, all routes compiled)
- Seed script — ran against the live Supabase project (demo shop, 4 products, 3 orders)
- Live site — checked on https://dokanai-self.vercel.app: landing page, public catalog, WhatsApp order links, demo email login, seller dashboard, orders list, order status change, AI draft in mock mode, product save and product delete
- Order form — submitted a test order; it appeared in the seller dashboard with status `new` and changed to `confirmed`. The test order was removed afterwards.
- Not tested live: Google sign-in (no Google Cloud OAuth client), real AI provider calls (no AI key, mock mode only), and a second seller account for cross-account access checks.
- Demo artwork is bundled as SVG files in `public/demo/` so the seed works without external image hosting.
