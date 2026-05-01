-- Optional: seed a few sample instructors so the UI has something to show
-- before any real signups. Run after schema.sql.

insert into public.instructors (name, slug, bio, category, profile_image_url, account_status, subscription_tier)
values
  ('Alex Rivera', 'alex-rivera', 'Sales coach. 12+ years closing enterprise deals.', 'Sales', null, 'approved', 'premium'),
  ('Maya Chen', 'maya-chen', 'Frontend engineer turned instructor. React, TS, performance.', 'Coding', null, 'approved', 'basic'),
  ('Jordan Patel', 'jordan-patel', 'Strength & conditioning. Powerlifter.', 'Fitness', null, 'approved', 'free'),
  ('Sam Brooks', 'sam-brooks', 'Brand and growth marketing for B2B SaaS.', 'Marketing', null, 'approved', 'free'),
  ('Riley Nguyen', 'riley-nguyen', 'Mindset & habit design coach.', 'Mindset', null, 'approved', 'basic')
on conflict (slug) do nothing;
