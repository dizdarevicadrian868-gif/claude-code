-- Milestone 2: profiles. Only a nickname is stored; email lives in auth.users and is never exposed.
create extension if not exists citext;

create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  username     citext not null unique
               check (username ~ '^[a-zA-Z0-9_.]{3,20}$'),
  rank_points  integer not null default 0 check (rank_points >= 0),
  xp           integer not null default 0 check (xp >= 0),
  wins         integer not null default 0,
  battles      integer not null default 0,
  is_public    boolean not null default true,
  showcase     bigint[] not null default '{}',
  theme        text,
  frame        text,
  badge        text,
  created_at   timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "public profiles, or your own, are readable"
  on public.profiles for select
  using (is_public or id = auth.uid());

create policy "you can create your own profile"
  on public.profiles for insert
  with check (id = auth.uid());

create policy "you can update your own profile"
  on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

-- Column-level privileges: users may only touch cosmetic/settings columns.
-- Stats (rank_points, xp, wins, battles) are written only by security-definer game functions.
revoke insert, update on public.profiles from anon, authenticated;
grant insert (id, username) on public.profiles to authenticated;
grant update (username, is_public, showcase, theme, frame, badge) on public.profiles to authenticated;

-- Showcase may only hold perfumes you own, and at most 9 (the app enforces 3 for free users).
-- The ownership check is added in the collection migration (milestone 5).
alter table public.profiles add constraint showcase_max check (cardinality(showcase) <= 9);
