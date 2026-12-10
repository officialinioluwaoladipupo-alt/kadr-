-- Kadr: invites, projects, updates, images.
-- Run order 2 and 3 from docs/data-model.md.

create table public.invites (
  code text primary key,
  created_by uuid references public.profiles (id) on delete set null,
  used_by uuid references public.profiles (id) on delete set null,
  used_at timestamptz,
  wave int not null default 1,
  created_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  slug text not null,
  title text not null check (char_length(title) between 1 and 80),
  summary text,
  privacy text not null default 'public' check (privacy in ('public', 'profile_only')),
  pinned_rank smallint check (pinned_rank between 1 and 3),
  cover_image_id uuid,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  unique (owner_id, slug),
  unique (owner_id, pinned_rank)
);

create index projects_owner_idx on public.projects (owner_id, pinned_rank);

create table public.updates (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  caption text not null default '' check (char_length(caption) <= 600),
  image_count smallint not null default 0,
  byte_size bigint not null default 0,
  published_at timestamptz not null default now(),
  critique_count int not null default 0,
  like_count int not null default 0,
  save_count int not null default 0,
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

create index updates_feed_idx on public.updates (published_at desc, id desc);
create index updates_project_idx on public.updates (project_id, published_at desc);
create index updates_author_idx on public.updates (author_id, published_at desc);

create table public.images (
  id uuid primary key default gen_random_uuid(),
  update_id uuid not null references public.updates (id) on delete cascade,
  position smallint not null check (position between 0 and 7),
  key_thumb text not null,
  key_standard text not null,
  key_zoom text,
  bytes bigint not null default 0,
  medium text not null
    check (medium in ('hand_drawn', 'physical_model', 'cad_bim', 'render_3d', 'site_photo', 'ai_assisted')),
  caption text check (char_length(caption) <= 140),
  width int not null,
  height int not null,
  created_at timestamptz not null default now(),
  unique (update_id, position)
);

create index images_update_idx on public.images (update_id, position);

-- A Project cover points at one of its own images. Added after images exist.
alter table public.projects
  add constraint projects_cover_image_fk
  foreign key (cover_image_id) references public.images (id) on delete set null;

create trigger projects_set_updated_at
before update on public.projects
for each row execute function public.set_updated_at();
