-- Kadr: usage, settings, events, feed scores.
-- Run order 6 from docs/data-model.md.

create table public.usage (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  bytes_used bigint not null default 0,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

insert into public.settings (key, value)
values
  ('kill_switch', 'off'),
  ('wave', '1'),
  ('terms_version', '2026-12-01'),
  ('privacy_version', '2026-12-01')
on conflict (key) do nothing;

create table public.events (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  user_id uuid references public.profiles (id) on delete set null,
  props jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index events_name_idx on public.events (name, created_at);

-- Phase 3. Stable ranking pages read these rows.
create table public.feed_scores (
  update_id uuid primary key references public.updates (id) on delete cascade,
  score double precision not null default 0,
  computed_at timestamptz not null default now()
);

-- Contact links: signed-in readers only.
-- Guests must never receive the contact_url column value.
create or replace view public.profiles_contact
with (security_invoker = true) as
select p.id, p.handle, p.contact_url
from public.profiles p
where auth.uid() is not null;

grant select on public.profiles_contact to authenticated;
