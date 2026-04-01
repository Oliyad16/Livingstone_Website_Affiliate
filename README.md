# Living Stone Solutions — Affiliate Channel

A full-stack affiliate management platform where affiliates refer clients to Living Stone Solutions. Tracks referrals, commissions, and payouts via Stripe Connect.

**Stack:** Next.js 16 (App Router) · BetterAuth · Supabase (Postgres + RLS) · Drizzle ORM · Stripe Connect · PostHog

---

## Prerequisites

- Node.js 20+
- A [Supabase](https://supabase.com) project (Postgres)
- A [Stripe](https://stripe.com) account with Connect enabled
- A [PostHog](https://posthog.com) project (optional but recommended)

---

## Local Setup

```bash
# 1. Install dependencies
npm install

# 2. Copy env template and fill in values
cp .env.local.example .env.local

# 3. Run database migrations
npx drizzle-kit migrate

# 4. Start dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Environment Variables

See `.env.local.example` for all required variables. Key ones:

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_APP_URL` | Public URL of the app (e.g. `https://affiliate.livingstonesolutions.com`) |
| `BETTER_AUTH_URL` | Same as `NEXT_PUBLIC_APP_URL` — used by BetterAuth for OAuth callbacks |
| `DATABASE_URL` | Supabase Postgres connection string |
| `BETTER_AUTH_SECRET` | Random secret — generate with `openssl rand -base64 32` |
| `STRIPE_SECRET_KEY` | Stripe secret key (`sk_live_...` or `sk_test_...`) |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret |
| `STRIPE_PRICE_STARTER/GROWTH/PRO` | Stripe price IDs for each plan |

---

## First Admin Account

After setting up the database, create the first admin directly via the Supabase dashboard (Table Editor → `users`) or with a one-off SQL query:

```sql
INSERT INTO users (id, email, name, role, email_verified, created_at, updated_at)
VALUES (gen_random_uuid(), 'you@example.com', 'Admin', 'admin', true, now(), now());
```

Then insert a matching row in `accounts` with `provider_id = 'credential'` and a BetterAuth-compatible scrypt hash for the password.

---

## Deployment

1. Set all env vars in your hosting provider (Vercel, Railway, etc.)
2. Set `NEXT_PUBLIC_APP_URL` and `BETTER_AUTH_URL` to your production domain
3. Register your production domain as an allowed redirect URL in Supabase Auth settings
4. Add your production webhook endpoint URL in the Stripe dashboard

```bash
npm run build
npm run start
```

---

## Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
