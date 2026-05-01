# CourseReviewer (v1)

A course-instructor review platform: students write honest reviews, instructors claim
profiles, admins approve submissions. Built with React + Vite + TypeScript + Tailwind +
Supabase.

> Status: **v1 scaffold**. The UI is real and works against a configured Supabase project.
> Stripe checkout, profile-image uploads, and email-based claim verification are stubbed
> with clear TODOs. See "What's stubbed" below.

## Stack

- **Frontend**: React 18, Vite 5, TypeScript, React Router 6, Tailwind CSS
- **Backend**: Supabase (Postgres + Auth + Row Level Security)
- **Payments (planned)**: Stripe Checkout + webhooks

## Quick start

```bash
cd website
npm install

# 1. Create a Supabase project at https://supabase.com/dashboard
# 2. In the SQL editor, run supabase/schema.sql
# 3. (Optional) Run supabase/seed.sql to get sample instructors
# 4. Copy .env.example to .env.local and fill in your project URL + anon key

cp .env.example .env.local
# edit .env.local

npm run dev
# open http://localhost:5173
```

## Promoting yourself to admin

The schema doesn't grant admin to anyone by default. After signing up:

```sql
update public.profiles set is_admin = true where username = 'your-username';
```

You'll then see an **Admin** link in the header and can approve pending instructor
submissions at `/admin`.

## Pages

| Route | What it does |
|---|---|
| `/` | Home — featured instructors, category pills |
| `/browse` | Search and filter instructors |
| `/i/:slug` | Public instructor profile + reviews |
| `/premium/:slug` | Customizable Premium page (Premium tier only) |
| `/login`, `/signup`, `/reset-password` | Auth |
| `/request-instructor` | Submit an instructor for admin review |
| `/claim/:slug` | Claim an existing instructor profile |
| `/dashboard` | Auth'd: your reviews, badges, instructor profiles you manage |
| `/admin` | Admin-only: pending instructor queue |
| `/pricing` | Pricing tiers (Stripe stubbed) |

## Database

Tables (see `supabase/schema.sql`):

- `profiles` — 1:1 with `auth.users`, auto-created on signup via trigger
- `instructors` — public instructor profiles with subscription tier
- `pending_instructors` — admin review queue
- `instructor_pages`, `instructor_social_links`, `instructor_links` — Premium page data
- `courses` — courses an instructor offers
- `reviews` — 1 review per (reviewer, instructor) pair, enforced by unique constraint
- `review_responses` — 1 instructor response per review
- `instructor_subscriptions` — Stripe subscription records
- `reviewer_badges` — auto-awarded via trigger when review counts hit thresholds

RLS is enabled on every table. Policies allow:

- Anyone to read approved instructor data
- Authed users to insert pending submissions, write reviews, etc.
- Owners to update their own profile/instructor records
- Admins (profile.is_admin = true) to do everything

## What's stubbed (v2 follow-ups)

### Stripe
The `/pricing` page renders the right tiers but the "Upgrade" buttons just `alert()`.
To wire it up:

1. Create products + prices in Stripe (Basic $9/mo, Premium $29/mo).
2. Add `STRIPE_SECRET_KEY` and `VITE_STRIPE_PUBLISHABLE_KEY` to `.env.local`.
3. Deploy a Supabase Edge Function or external API endpoint that:
   - Creates a Checkout Session with `mode: 'subscription'` and the price ID for the chosen tier
   - Includes `client_reference_id` = instructor_id
   - Returns the session URL
4. Replace the `onCheckout` handler in `src/pages/PricingPage.tsx` to POST to that endpoint and redirect to the returned URL.
5. Add a Stripe webhook handler that listens for `customer.subscription.created/updated/deleted` and upserts into `instructor_subscriptions`, then mirrors `subscription_tier` onto the `instructors` row.

### Profile image uploads
The dashboard accepts a URL string. To support direct uploads:

1. In Supabase, create a Storage bucket named `avatars` with public read.
2. Replace the URL input in `DashboardPage.tsx` with a file input that calls
   `supabase.storage.from('avatars').upload(...)` then sets `profile_image_url`
   to the public URL.

### Email-based claim verification
`/claim/:slug` currently trusts the logged-in user. Production should:

1. Send a verification email to the instructor's `pending_instructors.email` after admin approval.
2. The email contains a signed token redirecting to `/claim/:slug?token=...`.
3. Verify the token server-side before flipping `is_claimed = true`.

### Out of v1 scope (future work)
- Premium page builder UI (gradient picker, layout chooser) — for now you can edit
  `instructor_pages` rows directly in SQL
- Reviewer credit economy (featured reviews, referral bonuses, Reviewer Premium tier)
- Advanced analytics dashboards
- Email notifications for new reviews / responses

## Project layout

```
website/
├── index.html
├── src/
│   ├── main.tsx              # Entry, router + AuthProvider
│   ├── App.tsx               # Route table
│   ├── styles.css            # Tailwind + component classes
│   ├── lib/
│   │   ├── supabase.ts       # Supabase client + config check
│   │   ├── auth.tsx          # AuthContext + useAuth
│   │   └── types.ts          # All DB entity types
│   ├── components/
│   │   ├── Layout.tsx        # Header / footer / outlet
│   │   ├── RequireAuth.tsx   # Route guards
│   │   ├── Stars.tsx         # Star rating (display + interactive)
│   │   ├── InstructorCard.tsx
│   │   └── ReviewForm.tsx
│   └── pages/                # One per route (see table above)
└── supabase/
    ├── schema.sql            # All tables, RLS, triggers
    └── seed.sql              # Sample instructors
```

## Commands

```bash
npm run dev        # Vite dev server on :5173
npm run build      # Type-check + production build
npm run typecheck  # Type-check only
npm run preview    # Preview production build
```
