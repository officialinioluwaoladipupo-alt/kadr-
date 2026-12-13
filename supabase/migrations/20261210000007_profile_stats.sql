-- Kadr: public follower counts.
-- follows rows are private. A Profile shows counts, so they come from a view.

create or replace view public.profile_stats
with (security_invoker = false) as
select
  p.id as user_id,
  (select count(*) from public.follows f where f.followee_id = p.id) as followers,
  (select count(*) from public.follows f where f.follower_id = p.id) as following
from public.profiles p
where p.deleted_at is null
  and p.onboarded_at is not null;

grant select on public.profile_stats to anon, authenticated;
