-- Milestone 1: perfume catalogue. Readable by everyone, writable only with the service role (seed script).
create type public.rarity as enum ('common', 'rare', 'epic', 'legendary');
create type public.gender as enum ('masculine', 'feminine', 'unisex');

create table public.perfumes (
  id            bigint generated always as identity primary key,
  slug          text not null unique,
  name          text not null,
  house         text not null default '',
  rarity        public.rarity not null,
  price_usd     numeric(10,2),
  family_raw    text not null default '',
  family_tags   text[] not null default '{}',
  gender        public.gender not null default 'unisex',
  dupe_info     text,
  price_basis   text,
  is_estimated  boolean not null default false,
  elo           integer not null default 1200,
  -- Premium early access: before this time only Premium users see it in browse lists.
  -- Never used by battles or chests.
  public_from   timestamptz not null default now(),
  created_at    timestamptz not null default now()
);

create index perfumes_rarity_idx on public.perfumes (rarity);
create index perfumes_tags_idx on public.perfumes using gin (family_tags);
create index perfumes_name_trgm_idx on public.perfumes (lower(name));

alter table public.perfumes enable row level security;

create policy "perfumes are readable by everyone"
  on public.perfumes for select using (true);
-- No insert/update/delete policies: only the service role (which bypasses RLS) can write.
