-- Kadr: rules held by triggers and checks.
-- Run order 8 from docs/data-model.md.

-- 1. image_count matches the rows in images.
-- 2. At most 2 zoomable images per Update.
create or replace function public.sync_update_images()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target uuid;
  zoom_count int;
begin
  if tg_op = 'DELETE' then
    target := old.update_id;
  else
    target := new.update_id;
  end if;

  select count(*) filter (where key_zoom is not null)
    into zoom_count
  from public.images
  where update_id = target;

  if zoom_count > 2 then
    raise exception 'An Update can have two zoomable images at most.';
  end if;

  update public.updates u
  set image_count = (select count(*) from public.images i where i.update_id = target),
      byte_size = (select coalesce(sum(bytes), 0) from public.images i where i.update_id = target)
  where u.id = target;

  return null;
end;
$$;

create trigger images_sync_update
after insert or update or delete on public.images
for each row execute function public.sync_update_images();

-- 3. At most 3 pinned Projects per owner.
create or replace function public.check_pin_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.pinned_rank is not null and (
    select count(*) from public.projects
    where owner_id = new.owner_id and pinned_rank is not null and id <> new.id
  ) >= 3 then
    raise exception 'Pin three Projects at most.';
  end if;
  return new;
end;
$$;

create trigger projects_pin_limit
before insert or update of pinned_rank on public.projects
for each row execute function public.check_pin_limit();

-- 4. critique_count, like_count and save_count stay correct.
create or replace function public.bump_critique_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.updates set critique_count = critique_count + 1 where id = new.update_id;
    return new;
  end if;
  update public.updates
  set critique_count = greatest(critique_count - 1, 0)
  where id = old.update_id;
  return old;
end;
$$;

create trigger critiques_count
after insert or delete on public.critiques
for each row execute function public.bump_critique_count();

create or replace function public.bump_like_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.updates set like_count = like_count + 1 where id = new.update_id;
    return new;
  end if;
  update public.updates
  set like_count = greatest(like_count - 1, 0)
  where id = old.update_id;
  return old;
end;
$$;

create trigger likes_count
after insert or delete on public.likes
for each row execute function public.bump_like_count();

create or replace function public.bump_save_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.updates set save_count = save_count + 1 where id = new.update_id;
    return new;
  end if;
  update public.updates
  set save_count = greatest(save_count - 1, 0)
  where id = old.update_id;
  return old;
end;
$$;

create trigger saves_count
after insert or delete on public.saves
for each row execute function public.bump_save_count();

-- 5. usage.bytes_used follows image insert and delete.
create or replace function public.sync_usage_bytes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  owner uuid;
  delta bigint;
begin
  if tg_op = 'DELETE' then
    select u.author_id into owner from public.updates u where u.id = old.update_id;
    delta := -old.bytes;
  else
    select u.author_id into owner from public.updates u where u.id = new.update_id;
    delta := new.bytes;
  end if;

  if owner is null then
    return null;
  end if;

  insert into public.usage (user_id, bytes_used, updated_at)
  values (owner, greatest(delta, 0), now())
  on conflict (user_id) do update
    set bytes_used = greatest(public.usage.bytes_used + delta, 0),
        updated_at = now();

  return null;
end;
$$;

create trigger images_usage
after insert or delete on public.images
for each row execute function public.sync_usage_bytes();

-- A new Project sets a usage row for the owner.
create or replace function public.ensure_usage_row()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.usage (user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end;
$$;

create trigger profiles_usage_row
after insert on public.profiles
for each row execute function public.ensure_usage_row();

-- 6. Blocked users cannot follow each other back.
create or replace function public.check_follow_block()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if exists (
    select 1 from public.blocks b
    where b.blocker_id = new.followee_id and b.blocked_id = new.follower_id
  ) then
    raise exception 'You cannot follow this Profile.';
  end if;
  return new;
end;
$$;

create trigger follows_block_check
before insert on public.follows
for each row execute function public.check_follow_block();

-- 7. Soft delete sets deleted_at. A nightly job hard-deletes after 24 hours.
create or replace function public.run_retention()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.updates
  where deleted_at is not null and deleted_at < now() - interval '24 hours';
  delete from public.projects
  where deleted_at is not null and deleted_at < now() - interval '24 hours';
  delete from public.profiles
  where deleted_at is not null and deleted_at < now() - interval '24 hours';
  delete from public.critiques
  where deleted_at is not null and deleted_at < now() - interval '24 hours';
end;
$$;
