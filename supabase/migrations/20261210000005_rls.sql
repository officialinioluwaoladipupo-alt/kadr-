-- Kadr: row-level security.
-- Run order 7 from docs/data-model.md. Intent from docs/rls-matrix.md.

alter table public.profiles  enable row level security;
alter table public.consents  enable row level security;
alter table public.invites   enable row level security;
alter table public.projects  enable row level security;
alter table public.updates   enable row level security;
alter table public.images    enable row level security;
alter table public.critiques enable row level security;
alter table public.likes     enable row level security;
alter table public.saves     enable row level security;
alter table public.follows   enable row level security;
alter table public.blocks    enable row level security;
alter table public.reports   enable row level security;
alter table public.takedowns enable row level security;
alter table public.usage     enable row level security;
alter table public.settings  enable row level security;
alter table public.events    enable row level security;
alter table public.feed_scores enable row level security;

-- Helpers. security definer avoids recursive policy checks on blocks
-- and keeps the checks cheap.

create or replace function public.is_blocked(other_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.blocks b
    where (b.blocker_id = auth.uid() and b.blocked_id = other_id)
       or (b.blocked_id = auth.uid() and b.blocker_id = other_id)
  );
$$;

create or replace function public.can_read_project(p_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.projects p
    where p.id = p_id
      and p.deleted_at is null
      and (p.privacy = 'public' or auth.uid() is not null)
      and not public.is_blocked(p.owner_id)
  );
$$;

create or replace function public.can_read_update(u_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.updates u
    join public.projects p on p.id = u.project_id
    where u.id = u_id
      and u.deleted_at is null
      and p.deleted_at is null
      and (p.privacy = 'public' or auth.uid() is not null)
      and not public.is_blocked(p.owner_id)
      and not public.is_blocked(u.author_id)
  );
$$;

-- profiles ----------------------------------------------------------------
-- Public fields only. contact_url is null for a guest.

create policy profiles_read_public on public.profiles
for select
using (
  deleted_at is null
  and (onboarded_at is not null or id = auth.uid())
  and not public.is_blocked(id)
);

create policy profiles_insert_own on public.profiles
for insert
with check (id = auth.uid());

create policy profiles_update_own on public.profiles
for update
using (id = auth.uid())
with check (id = auth.uid());

-- The booking column value for a guest: the app selects columns without
-- contact_url. This view is the only place a signed-in reader gets it.
create or replace view public.profiles_contact
with (security_invoker = true) as
select p.id, p.handle, p.contact_url
from public.profiles p
where auth.uid() is not null
  and p.deleted_at is null
  and not public.is_blocked(p.id);

-- consents ----------------------------------------------------------------

create policy consents_read_own on public.consents
for select using (user_id = auth.uid());

create policy consents_insert_own on public.consents
for insert with check (user_id = auth.uid());

-- invites: server only. No client policy.

-- projects ----------------------------------------------------------------

create policy projects_read on public.projects
for select
using (
  deleted_at is null
  and (privacy = 'public' or auth.uid() is not null)
  and not public.is_blocked(owner_id)
);

create policy projects_insert_own on public.projects
for insert with check (owner_id = auth.uid());

create policy projects_update_own on public.projects
for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy projects_delete_own on public.projects
for delete using (owner_id = auth.uid());

-- updates -----------------------------------------------------------------

create policy updates_read on public.updates
for select
using (deleted_at is null and public.can_read_project(project_id));

create policy updates_insert_own on public.updates
for insert
with check (
  author_id = auth.uid()
  and exists (
    select 1 from public.projects p
    where p.id = project_id and p.owner_id = auth.uid() and p.deleted_at is null
  )
);

create policy updates_update_own on public.updates
for update using (author_id = auth.uid()) with check (author_id = auth.uid());

create policy updates_delete_own on public.updates
for delete using (author_id = auth.uid());

-- images ------------------------------------------------------------------

create policy images_read on public.images
for select
using (public.can_read_update(update_id));

create policy images_insert_own on public.images
for insert
with check (
  exists (
    select 1 from public.updates u
    where u.id = update_id and u.author_id = auth.uid()
  )
);

create policy images_update_own on public.images
for update
using (
  exists (select 1 from public.updates u where u.id = update_id and u.author_id = auth.uid())
)
with check (
  exists (select 1 from public.updates u where u.id = update_id and u.author_id = auth.uid())
);

create policy images_delete_own on public.images
for delete
using (
  exists (select 1 from public.updates u where u.id = update_id and u.author_id = auth.uid())
);

-- critiques ---------------------------------------------------------------

create policy critiques_read on public.critiques
for select
using (deleted_at is null and public.can_read_update(update_id));

create policy critiques_insert_own on public.critiques
for insert
with check (author_id = auth.uid() and public.can_read_update(update_id));

create policy critiques_update_own on public.critiques
for update using (author_id = auth.uid()) with check (author_id = auth.uid());

create policy critiques_delete_own on public.critiques
for delete using (author_id = auth.uid());

-- likes / saves / follows / blocks ---------------------------------------
-- A user sees and changes only their own rows. Counts come from updates.

create policy likes_read_own on public.likes
for select using (user_id = auth.uid());

create policy likes_insert_own on public.likes
for insert with check (user_id = auth.uid() and public.can_read_update(update_id));

create policy likes_delete_own on public.likes
for delete using (user_id = auth.uid());

create policy saves_read_own on public.saves
for select using (user_id = auth.uid());

create policy saves_insert_own on public.saves
for insert with check (user_id = auth.uid() and public.can_read_update(update_id));

create policy saves_delete_own on public.saves
for delete using (user_id = auth.uid());

create policy follows_read_own on public.follows
for select using (follower_id = auth.uid() or followee_id = auth.uid());

create policy follows_insert_own on public.follows
for insert with check (follower_id = auth.uid());

create policy follows_delete_own on public.follows
for delete using (follower_id = auth.uid());

create policy blocks_read_own on public.blocks
for select using (blocker_id = auth.uid());

create policy blocks_insert_own on public.blocks
for insert with check (blocker_id = auth.uid());

create policy blocks_delete_own on public.blocks
for delete using (blocker_id = auth.uid() or blocked_id = auth.uid());

-- reports: a user writes a report and reads only their own.

create policy reports_read_own on public.reports
for select using (reporter_id = auth.uid());

create policy reports_insert_own on public.reports
for insert with check (reporter_id = auth.uid());

-- takedowns: server only. No client policy.

-- usage -------------------------------------------------------------------

create policy usage_read_own on public.usage
for select using (user_id = auth.uid());

-- settings: public keys only.

create policy settings_read_public on public.settings
for select using (key in ('kill_switch', 'wave', 'terms_version', 'privacy_version'));

-- events: server only. No client policy.

create policy feed_scores_read on public.feed_scores
for select using (public.can_read_update(update_id));

-- Grants ------------------------------------------------------------------

grant usage on schema public to anon, authenticated;

-- Contact links are hidden from guests at the column level. A guest must
-- never receive contact_url, so name the public columns one by one.
revoke select on public.profiles from anon, authenticated;
grant select (
  id, handle, display_name, role, affiliation, city, open_to_work,
  work_tags, avatar_key, bio, onboarded_at, created_at
) on public.profiles to anon;
grant select (
  id, handle, display_name, role, affiliation, city, open_to_work,
  work_tags, avatar_key, bio, onboarded_at, deleted_at, created_at, contact_url
) on public.profiles to authenticated;

grant select on public.projects, public.updates, public.images, public.critiques
  to anon, authenticated;
grant select on public.settings to anon, authenticated;

grant insert on public.profiles to authenticated;
grant update (
  handle, display_name, role, affiliation, city, open_to_work, work_tags,
  contact_url, avatar_key, bio, onboarded_at, deleted_at
) on public.profiles to authenticated;
grant select, insert, update, delete on public.projects to authenticated;
grant select, insert, update, delete on public.updates to authenticated;
grant select, insert, update, delete on public.images to authenticated;
grant select, insert, update, delete on public.critiques to authenticated;
grant select, insert, delete on public.likes, public.saves to authenticated;
grant select, insert, delete on public.follows, public.blocks to authenticated;
grant select, insert on public.reports to authenticated;
grant select, insert on public.consents to authenticated;
grant select on public.usage to authenticated;
grant select on public.feed_scores to authenticated;

-- No client grants for invites, takedowns, events, usage writes.
-- The service role bypasses RLS and does those jobs.
