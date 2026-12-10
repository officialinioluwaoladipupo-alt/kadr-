-- Kadr: critiques, likes, saves, follows, blocks, reports, takedowns.
-- Run order 4 and 5 from docs/data-model.md.

create table public.critiques (
  id uuid primary key default gen_random_uuid(),
  update_id uuid not null references public.updates (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  parent_id uuid references public.critiques (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  lens text check (lens in (
    'concept', 'spatial_flow', 'massing', 'climate_site', 'tectonics', 'praise'
  )),
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

create index critiques_update_idx on public.critiques (update_id, created_at);

create table public.likes (
  user_id uuid not null references public.profiles (id) on delete cascade,
  update_id uuid not null references public.updates (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, update_id)
);

create table public.saves (
  user_id uuid not null references public.profiles (id) on delete cascade,
  update_id uuid not null references public.updates (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, update_id)
);

create table public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  followee_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  constraint follows_no_self check (follower_id <> followee_id)
);

create index follows_followee_idx on public.follows (followee_id);

create table public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint blocks_no_self check (blocker_id <> blocked_id)
);

create index blocks_blocked_idx on public.blocks (blocked_id);

-- A block hides both ways: add the reverse row.
create or replace function public.mirror_block()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.blocks (blocker_id, blocked_id)
  values (new.blocked_id, new.blocker_id)
  on conflict do nothing;
  return new;
end;
$$;

create trigger blocks_mirror
after insert on public.blocks
for each row execute function public.mirror_block();

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('profile', 'update', 'critique')),
  target_id uuid not null,
  reason text not null
    check (reason in ('spam', 'harassment', 'copyright', 'private_info', 'other')),
  note text,
  status text not null default 'open' check (status in ('open', 'actioned', 'rejected')),
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create index reports_status_idx on public.reports (status, created_at);

create table public.takedowns (
  id uuid primary key default gen_random_uuid(),
  requester_email text not null,
  target_type text not null check (target_type in ('update', 'profile', 'critique')),
  target_id uuid not null,
  received_at timestamptz not null default now(),
  due_at timestamptz not null generated always as (received_at + interval '48 hours') stored,
  status text not null default 'open' check (status in ('open', 'removed', 'rejected')),
  purged_at timestamptz,
  created_at timestamptz not null default now()
);

create index takedowns_due_idx on public.takedowns (status, due_at);
