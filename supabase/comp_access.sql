-- Complimentary app access for store review and support.
-- Run in the Supabase SQL Editor as the project owner.
-- Clients can only read their own row. Inserts, updates, and deletes are owner-only.

create table if not exists public.comp_access (
  user_id uuid primary key references auth.users (id) on delete cascade,
  note text,
  expires_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  protect_from_deletion boolean not null default false
);

alter table public.comp_access
  add column if not exists protect_from_deletion boolean not null default false;

comment on table public.comp_access is
  'Server-granted complimentary access to the phone apps. A signed-in user may read only their own row.';

alter table public.comp_access enable row level security;

drop policy if exists "comp_access_select_own" on public.comp_access;
create policy "comp_access_select_own"
  on public.comp_access
  for select
  to authenticated
  using (auth.uid() = user_id);

revoke all on table public.comp_access from public;
revoke all on table public.comp_access from anon;
revoke insert, update, delete on table public.comp_access from authenticated;
grant select on table public.comp_access to authenticated;

-- Example, after the reviewer account exists in Authentication:
-- insert into public.comp_access (user_id, note, expires_at, protect_from_deletion)
-- values ('REVIEWER_USER_UUID', 'Play review', null, true)
-- on conflict (user_id) do update
--   set note = excluded.note,
--       expires_at = excluded.expires_at,
--       protect_from_deletion = excluded.protect_from_deletion;

-- Keep the auth user and comp_access row when protect_from_deletion is true.
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  protected boolean := false;
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;
  select coalesce(c.protect_from_deletion, false) into protected
  from public.comp_access c
  where c.user_id = uid;
  delete from public.partner_links where user_a = uid or user_b = uid;
  delete from public.partner_invites where from_user = uid;
  delete from public.user_state where user_id = uid;
  if not coalesce(protected, false) then
    delete from public.comp_access where user_id = uid;
    delete from auth.users where id = uid;
  end if;
end;
$$;

revoke all on function public.delete_own_account() from public;
revoke all on function public.delete_own_account() from anon;
grant execute on function public.delete_own_account() to authenticated;
