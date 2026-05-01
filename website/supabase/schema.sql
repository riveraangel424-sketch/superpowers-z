-- Course Instructor Review Platform — schema (v1)
-- Apply via Supabase SQL editor or `supabase db push` after `supabase init`.

-- ============================================================
-- Extensions
-- ============================================================
create extension if not exists pgcrypto;

-- ============================================================
-- Profiles (1:1 with auth.users)
-- ============================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  full_name text,
  avatar_url text,
  bio text,
  account_type text not null default 'reviewer'
    check (account_type in ('reviewer', 'instructor', 'both', 'admin')),
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Instructors
-- ============================================================
create table if not exists public.instructors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  bio text,
  category text not null,
  profile_image_url text,
  website text,
  created_by uuid references public.profiles(id) on delete set null,
  is_claimed boolean not null default false,
  verified_at timestamptz,
  account_status text not null default 'approved'
    check (account_status in ('pending', 'approved', 'rejected')),
  subscription_tier text not null default 'free'
    check (subscription_tier in ('free', 'basic', 'premium')),
  created_at timestamptz not null default now()
);
create index if not exists instructors_category_idx on public.instructors(category);
create index if not exists instructors_status_idx on public.instructors(account_status);

-- ============================================================
-- Pending instructor submissions (admin review queue)
-- ============================================================
create table if not exists public.pending_instructors (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  name text not null,
  bio text,
  category text not null,
  website text,
  profile_image_url text,
  submitted_by uuid references public.profiles(id) on delete set null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  admin_notes text,
  submission_date timestamptz not null default now()
);

-- ============================================================
-- Premium customizable page (1:1 with instructor)
-- ============================================================
create table if not exists public.instructor_pages (
  instructor_id uuid primary key references public.instructors(id) on delete cascade,
  background_color text,
  background_image_url text,
  custom_bio text,
  layout_style text default 'default',
  cta_label text,
  cta_url text,
  updated_at timestamptz not null default now()
);

-- ============================================================
-- Social links + monetization links
-- ============================================================
create table if not exists public.instructor_social_links (
  id uuid primary key default gen_random_uuid(),
  instructor_id uuid not null references public.instructors(id) on delete cascade,
  platform text not null,
  profile_url text not null,
  display_name text
);

create table if not exists public.instructor_links (
  id uuid primary key default gen_random_uuid(),
  instructor_id uuid not null references public.instructors(id) on delete cascade,
  link_url text not null,
  link_title text not null,
  link_type text,
  click_count integer not null default 0,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Courses
-- ============================================================
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  instructor_id uuid not null references public.instructors(id) on delete cascade,
  title text not null,
  description text,
  price numeric(10, 2),
  platform text,
  url text,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Reviews + responses
-- ============================================================
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  rating integer not null check (rating between 1 and 5),
  content text not null,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  instructor_id uuid not null references public.instructors(id) on delete cascade,
  is_verified_purchase boolean not null default false,
  is_featured boolean not null default false,
  helpful_count integer not null default 0,
  created_at timestamptz not null default now(),
  unique (reviewer_id, instructor_id)
);
create index if not exists reviews_instructor_idx on public.reviews(instructor_id);
create index if not exists reviews_reviewer_idx on public.reviews(reviewer_id);

create table if not exists public.review_responses (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null unique references public.reviews(id) on delete cascade,
  instructor_id uuid not null references public.instructors(id) on delete cascade,
  response_text text not null,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Subscriptions
-- ============================================================
create table if not exists public.instructor_subscriptions (
  id uuid primary key default gen_random_uuid(),
  instructor_id uuid not null unique references public.instructors(id) on delete cascade,
  subscription_tier text not null check (subscription_tier in ('basic', 'premium')),
  start_date timestamptz not null default now(),
  end_date timestamptz,
  auto_renew boolean not null default true,
  stripe_subscription_id text,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Reviewer badges
-- ============================================================
create table if not exists public.reviewer_badges (
  id uuid primary key default gen_random_uuid(),
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  badge_type text not null
    check (badge_type in ('prolific_10','prolific_25','prolific_50','verified_purchaser','helpful_reviewer')),
  earned_date timestamptz not null default now(),
  unique (reviewer_id, badge_type)
);

-- ============================================================
-- Auto-create profile on signup
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, username, full_name, account_type)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'full_name',
    coalesce(new.raw_user_meta_data->>'account_type', 'reviewer')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- Badge auto-award trigger (reviews)
-- ============================================================
create or replace function public.award_review_badges()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  cnt integer;
begin
  select count(*) into cnt from public.reviews where reviewer_id = new.reviewer_id;
  if cnt >= 10 then
    insert into public.reviewer_badges (reviewer_id, badge_type)
    values (new.reviewer_id, 'prolific_10') on conflict do nothing;
  end if;
  if cnt >= 25 then
    insert into public.reviewer_badges (reviewer_id, badge_type)
    values (new.reviewer_id, 'prolific_25') on conflict do nothing;
  end if;
  if cnt >= 50 then
    insert into public.reviewer_badges (reviewer_id, badge_type)
    values (new.reviewer_id, 'prolific_50') on conflict do nothing;
  end if;
  if new.is_verified_purchase then
    insert into public.reviewer_badges (reviewer_id, badge_type)
    values (new.reviewer_id, 'verified_purchaser') on conflict do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists on_review_inserted on public.reviews;
create trigger on_review_inserted
  after insert on public.reviews
  for each row execute function public.award_review_badges();

-- ============================================================
-- Row Level Security
-- ============================================================
alter table public.profiles enable row level security;
alter table public.instructors enable row level security;
alter table public.pending_instructors enable row level security;
alter table public.instructor_pages enable row level security;
alter table public.instructor_social_links enable row level security;
alter table public.instructor_links enable row level security;
alter table public.courses enable row level security;
alter table public.reviews enable row level security;
alter table public.review_responses enable row level security;
alter table public.instructor_subscriptions enable row level security;
alter table public.reviewer_badges enable row level security;

-- profiles
create policy "profiles read all" on public.profiles for select using (true);
create policy "profiles update self" on public.profiles for update
  using (auth.uid() = id) with check (auth.uid() = id);

-- instructors
create policy "instructors read approved" on public.instructors for select
  using (account_status = 'approved' or auth.uid() = created_by
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin));
create policy "instructors update by owner or admin" on public.instructors for update
  using (auth.uid() = created_by
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin))
  with check (auth.uid() = created_by
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin));
create policy "instructors insert by admin" on public.instructors for insert
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin));

-- pending_instructors: anyone authed can submit; only admin can read/update
create policy "pending insert by authed" on public.pending_instructors for insert
  with check (auth.uid() is not null);
create policy "pending read own or admin" on public.pending_instructors for select
  using (auth.uid() = submitted_by
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin));
create policy "pending update by admin" on public.pending_instructors for update
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin));

-- instructor_pages, social_links, instructor_links, courses: read public; write by owner/admin
create policy "pages read all" on public.instructor_pages for select using (true);
create policy "pages write by owner" on public.instructor_pages for all
  using (exists (select 1 from public.instructors i where i.id = instructor_id
    and (i.created_by = auth.uid()
      or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin))))
  with check (exists (select 1 from public.instructors i where i.id = instructor_id
    and (i.created_by = auth.uid()
      or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin))));

create policy "social read all" on public.instructor_social_links for select using (true);
create policy "social write by owner" on public.instructor_social_links for all
  using (exists (select 1 from public.instructors i where i.id = instructor_id
    and (i.created_by = auth.uid()
      or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin))))
  with check (exists (select 1 from public.instructors i where i.id = instructor_id
    and (i.created_by = auth.uid()
      or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin))));

create policy "links read all" on public.instructor_links for select using (true);
create policy "links write by owner" on public.instructor_links for all
  using (exists (select 1 from public.instructors i where i.id = instructor_id
    and (i.created_by = auth.uid()
      or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin))))
  with check (exists (select 1 from public.instructors i where i.id = instructor_id
    and (i.created_by = auth.uid()
      or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin))));

create policy "courses read all" on public.courses for select using (true);
create policy "courses write by owner" on public.courses for all
  using (exists (select 1 from public.instructors i where i.id = instructor_id
    and (i.created_by = auth.uid()
      or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin))))
  with check (exists (select 1 from public.instructors i where i.id = instructor_id
    and (i.created_by = auth.uid()
      or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin))));

-- reviews
create policy "reviews read all" on public.reviews for select using (true);
create policy "reviews insert by authed" on public.reviews for insert
  with check (auth.uid() = reviewer_id);
create policy "reviews update own or admin" on public.reviews for update
  using (auth.uid() = reviewer_id
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin));
create policy "reviews delete own or admin" on public.reviews for delete
  using (auth.uid() = reviewer_id
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin));

-- review_responses
create policy "responses read all" on public.review_responses for select using (true);
create policy "responses write by instructor owner" on public.review_responses for all
  using (exists (select 1 from public.instructors i where i.id = instructor_id
    and (i.created_by = auth.uid()
      or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin))))
  with check (exists (select 1 from public.instructors i where i.id = instructor_id
    and (i.created_by = auth.uid()
      or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin))));

-- subscriptions: read by owner or admin; write only via server (service role) ideally
create policy "subs read by owner or admin" on public.instructor_subscriptions for select
  using (exists (select 1 from public.instructors i where i.id = instructor_id
    and (i.created_by = auth.uid()
      or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin))));

-- badges: read all, server-only writes (service role bypasses RLS)
create policy "badges read all" on public.reviewer_badges for select using (true);
