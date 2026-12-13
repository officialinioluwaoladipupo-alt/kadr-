-- Kadr: immediate account deletion.
-- Run this once in the Supabase SQL editor on the live project.
-- The owner deletes their own auth row. Foreign keys with on delete cascade
-- remove the Profile, Projects, Updates, images, consents, likes, saves,
-- follows and blocks.

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'You must be signed in.';
  end if;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
