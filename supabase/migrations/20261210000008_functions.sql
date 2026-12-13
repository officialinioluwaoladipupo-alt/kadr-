-- Kadr: server functions the browser may call.
-- invites and events have no client grants. These functions keep the checks
-- on the server and record the caller from the session.

-- One use per code. Returns true when the code was free and is now used.
create or replace function public.redeem_invite(code text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  taken boolean;
begin
  if auth.uid() is null then
    return false;
  end if;
  update public.invites i
  set used_by = auth.uid(), used_at = now()
  where i.code = redeem_invite.code
    and i.used_at is null
  returning true into taken;
  return coalesce(taken, false);
end;
$$;

grant execute on function public.redeem_invite(text) to authenticated;

-- Analytics. No code value or free text goes in props.
create or replace function public.log_event(name text, props jsonb default '{}'::jsonb)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.events (name, user_id, props)
  values (log_event.name, auth.uid(), coalesce(log_event.props, '{}'::jsonb));
$$;

grant execute on function public.log_event(text, jsonb) to authenticated;
