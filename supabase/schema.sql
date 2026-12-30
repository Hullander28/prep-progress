-- Prep & Progress — per-user cloud backup (Supabase Postgres).
-- Run this in the Supabase SQL Editor while signed in as the project owner.
-- Does not store the USDA food database — only the signed-in user's app state.

create table if not exists public.user_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default timezone('utc', now())
);

comment on table public.user_state is
  'Per-user Prep & Progress backup (profile, journal, weights, recipes, plan, awards). Not the shared USDA food database.';

create index if not exists user_state_updated_at_idx on public.user_state (updated_at desc);

alter table public.user_state enable row level security;

drop policy if exists "user_state_select_own" on public.user_state;
create policy "user_state_select_own"
  on public.user_state
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "user_state_insert_own" on public.user_state;
create policy "user_state_insert_own"
  on public.user_state
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "user_state_update_own" on public.user_state;
create policy "user_state_update_own"
  on public.user_state
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "user_state_delete_own" on public.user_state;
create policy "user_state_delete_own"
  on public.user_state
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- Server clock for last-write-wins after the first-login choice.
create or replace function public.user_state_touch()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists user_state_touch on public.user_state;
create trigger user_state_touch
  before insert or update on public.user_state
  for each row
  execute function public.user_state_touch();

-- Lets a signed-in user erase their cloud row and auth account.
-- Created in the SQL Editor (as postgres) so it can delete from auth.users.
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;
  delete from public.partner_links where user_a = uid or user_b = uid;
  delete from public.partner_invites where from_user = uid;
  delete from public.user_state where user_id = uid;
  if not exists (
    select 1 from public.comp_access c
    where c.user_id = uid and c.protect_from_deletion
  ) then
    delete from public.comp_access where user_id = uid;
    delete from auth.users where id = uid;
  end if;
end;
$$;

revoke all on function public.delete_own_account() from public;
revoke all on function public.delete_own_account() from anon;
grant execute on function public.delete_own_account() to authenticated;

-- Training partners, opt-in sharing, challenges, and scheduled sessions.
create table if not exists public.partner_invites (
  code text primary key,
  from_user uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  expires_at timestamptz not null
);

create table if not exists public.partner_links (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references auth.users (id) on delete cascade,
  user_b uuid not null references auth.users (id) on delete cascade,
  share_a jsonb not null default '{}'::jsonb,
  share_b jsonb not null default '{}'::jsonb,
  snapshot_a jsonb not null default '{}'::jsonb,
  snapshot_b jsonb not null default '{}'::jsonb,
  challenge jsonb,
  session jsonb,
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_a, user_b)
);

alter table public.partner_invites enable row level security;
alter table public.partner_links enable row level security;

drop policy if exists "partner_invites_insert_own" on public.partner_invites;
create policy "partner_invites_insert_own" on public.partner_invites
  for insert to authenticated with check (auth.uid() = from_user);

drop policy if exists "partner_invites_select_code" on public.partner_invites;
create policy "partner_invites_select_code" on public.partner_invites
  for select to authenticated using (expires_at > timezone('utc', now()));

drop policy if exists "partner_links_select_member" on public.partner_links;
create policy "partner_links_select_member" on public.partner_links
  for select to authenticated using (auth.uid() = user_a or auth.uid() = user_b);

drop policy if exists "partner_links_insert_member" on public.partner_links;
create policy "partner_links_insert_member" on public.partner_links
  for insert to authenticated with check (auth.uid() = user_a or auth.uid() = user_b);

drop policy if exists "partner_links_update_member" on public.partner_links;
create policy "partner_links_update_member" on public.partner_links
  for update to authenticated
  using (auth.uid() = user_a or auth.uid() = user_b)
  with check (auth.uid() = user_a or auth.uid() = user_b);

-- Private progress photos. Off unless the user opts in from the app.
insert into storage.buckets (id, name, public)
values ('progress-photos', 'progress-photos', false)
on conflict (id) do nothing;

drop policy if exists "progress_photos_own" on storage.objects;
create policy "progress_photos_own" on storage.objects
  for all to authenticated
  using (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- Complimentary phone-app access. Clients may only read their own row.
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
