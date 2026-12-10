-- Kadr: profiles and consents.
-- Run order 1 from docs/data-model.md.

create extension if not exists "citext";
create extension if not exists "pgcrypto";

-- Roles and shared helpers -------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Profiles ----------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  handle citext not null unique,
  display_name text not null,
  role text not null default 'other'
    check (role in ('student', 'intern', 'architect', 'visualiser', 'studio', 'other')),
  affiliation text,
  city text,
  open_to_work boolean not null default false,
  work_tags text[] not null default '{}'
    check (work_tags <@ array['siwes', 'nysc', 'freelance', 'studio']::text[]),
  contact_url text,
  avatar_key text,
  bio text check (char_length(bio) <= 280),
  onboarded_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  constraint profiles_handle_format check (handle ~ '^[a-z0-9_]{3,20}$'),
  constraint profiles_handle_reserved check (
    handle not in (
      'admin', 'support', 'kadr', 'api', 'new', 'u', 'p',
      'directory', 'saved', 'welcome', 'onboarding', 'settings'
    )
  ),
  constraint profiles_display_name_len check (
    char_length(display_name) between 1 and 60
  )
);

create index profiles_city_idx on public.profiles (lower(city));
create index profiles_role_idx on public.profiles (role);
create index profiles_affiliation_idx on public.profiles (lower(affiliation));

-- Consents ----------------------------------------------------------------

create table public.consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('terms', 'privacy', 'age_18')),
  version text not null,
  accepted_at timestamptz not null default now(),
  ip_hash text,
  created_at timestamptz not null default now(),
  unique (user_id, kind, version)
);

create index consents_user_idx on public.consents (user_id);
