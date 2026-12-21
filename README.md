# DokanAI

**An AI product-listing and order assistant for small e-commerce sellers in Bangladesh.**

DokanAI helps a small shop owner or Facebook-page seller list products and take orders from a low-end Android phone. The seller uploads a product photo, AI writes the listing in Bangla and English, and the shop gets a public catalog link. Buyers order through WhatsApp or a short order form, and every order lands in the seller's dashboard.

The interface supports **English and Bangla** with a one-tap switch. The choice is stored in a cookie and applies to every page.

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

### Row Level Security

The SQL in `supabase/schema.sql` enables RLS on every table.

- **stores:** readable by everyone because the shop profile is public catalog data. Insert, update and delete require `owner_id = auth.uid()`.
- **products:** anyone can read rows where `status = 'active'`. A seller can read all products in their own shop, including drafts. Insert, update and delete require ownership, checked through the security-definer helper `owns_store(store_id)`.
- **orders:** anyone can insert a `new` order only for an active product that belongs to the given shop. Buyers cannot read orders back. Only the shop owner can select, update or delete orders for their shop.
- **storage:** both buckets are public for reading. Upload, update and delete require the file path to start with the seller's own user ID (`<auth.uid()>/...`).

All database writes also pass through Zod validation in server actions. The browser never receives the Supabase service-role key.

---

## Screenshots

Screenshot files are not committed yet. Save your own images under `docs/screenshots/` using the names below.

| Screen | Placeholder file | What to capture |
| --- | --- | --- |
| Landing page | `docs/screenshots/landing.png` | Hero headline in Bangla and English, product preview card, three-step section |
| AI product form | `docs/screenshots/ai-product-form.png` | Photos uploaded, AI loading state, generated draft fields |
| Public catalog | `docs/screenshots/catalog.png` | `/s/ronger-haat` on a phone width with WhatsApp buttons |
| Order form | `docs/screenshots/order-form.png` | `/order/[productId]` with product summary and form |
| Seller dashboard | `docs/screenshots/dashboard.png` | Stats, 7-day chart, shop link and recent orders |
| Orders | `docs/screenshots/orders.png` | Order table or mobile cards with status dropdown |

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
4. This creates the `stores`, `products` and `orders` tables, all RLS policies, the `owns_store` helper, and the two public storage buckets with upload rules.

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

No deployment was made from this workspace because no Supabase, Vercel or AI accounts were connected.

---

## Current verification status

- `npm run lint` — passed
- `npm run typecheck` — passed
- `npm run build` — passed (Next.js 16.5.3, all routes compiled)
- Live Supabase flows, Google sign-in, seed execution, AI provider calls and the Vercel deployment were not run here because credentials and accounts were not available.
- Demo artwork is bundled as SVG files in `public/demo/` so the seed works without external image hosting.

Before going live, run through these checks with your own Supabase project: sign up, create a shop, upload a photo, generate and edit a listing, open the catalog on a phone, place an order, change its status, and confirm that a second seller cannot read or edit the first seller's data.
