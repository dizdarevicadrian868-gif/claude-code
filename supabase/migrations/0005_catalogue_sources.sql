-- Catalogue now combines your own perfumes.csv with the 4,000 best-known perfumes from fra_cleaned.csv.
-- Rarity is set only from a real price. Without one, rarity is null and the perfume can't drop from chests.
alter table public.perfumes alter column rarity drop not null;

alter table public.perfumes
  add column popularity integer not null default 0,
  add column source text not null default 'own' check (source in ('own', 'dataset', 'sample')),
  add column chest_eligible boolean not null default false;

-- A perfume is chest-eligible only with a price and a rarity.
alter table public.perfumes add constraint chest_needs_price
  check (not chest_eligible or (price_usd is not null and rarity is not null));

create index perfumes_popularity_idx on public.perfumes (popularity desc);
create index perfumes_chest_idx on public.perfumes (rarity) where chest_eligible;
