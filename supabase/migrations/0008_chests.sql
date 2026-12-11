-- Milestone 5: free chests and the collection.
-- Chests are earned only by winning battles (0007). They can never be bought.
-- Only chest-eligible perfumes (a verified price, so a rarity) can drop.
-- Premium status is not read anywhere in this file.
--
-- Odds (config/game.ts CHEST_ODDS): common 60, rare 25, epic 11, legendary 4.
-- Duplicate XP (config/game.ts DUPLICATE_XP): common 10, rare 25, epic 60, legendary 150.

create table public.collection (
  user_id     uuid not null references auth.users (id) on delete cascade,
  perfume_id  bigint not null references public.perfumes (id) on delete cascade,
  copies      integer not null default 1 check (copies >= 1),
  first_at    timestamptz not null default now(),
  primary key (user_id, perfume_id)
);

create table public.chest_opens (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  perfume_id  bigint not null references public.perfumes (id) on delete cascade,
  rarity      public.rarity not null,
  duplicate   boolean not null,
  xp_gained   integer not null default 0,
  created_at  timestamptz not null default now()
);
create index chest_opens_user_idx on public.chest_opens (user_id, created_at desc);

alter table public.collection enable row level security;
alter table public.chest_opens enable row level security;

create policy "your collection, or a public profile's, is readable"
  on public.collection for select
  using (
    user_id = auth.uid()
    or exists (select 1 from public.profiles p where p.id = collection.user_id and p.is_public)
  );

create policy "you can read your own chest history"
  on public.chest_opens for select using (user_id = auth.uid());

revoke insert, update, delete, truncate on public.collection, public.chest_opens from anon, authenticated;

-- ---------------------------------------------------------------- open_chest
create or replace function public.open_chest()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid     uuid := auth.uid();
  prof    public.profiles;
  roll    double precision := random() * 100;
  r       public.rarity;
  pid     bigint;
  dup     boolean;
  gained  int := 0;
  n       int;
begin
  if uid is null then
    raise exception 'Sign in to open chests' using errcode = '28000';
  end if;

  select * into prof from public.profiles where id = uid for update;
  if not found then
    raise exception 'Create your profile first' using errcode = 'P0002';
  end if;
  if prof.chests_available < 1 then
    raise exception 'No chests to open. Win battles to earn one.' using errcode = 'P0001', hint = 'no_chest';
  end if;

  r := case
    when roll < 60 then 'common'
    when roll < 85 then 'rare'
    when roll < 96 then 'epic'
    else 'legendary'
  end;

  select p.id into pid from public.perfumes p
  where p.chest_eligible and p.rarity = r and p.public_from <= now()
  order by random() limit 1;

  if pid is null then
    raise exception 'The chest pool is empty for %', r;
  end if;

  select exists (select 1 from public.collection c where c.user_id = uid and c.perfume_id = pid) into dup;

  if dup then
    gained := case r
      when 'common' then 10
      when 'rare' then 25
      when 'epic' then 60
      when 'legendary' then 150
    end;
    update public.collection set copies = copies + 1 where user_id = uid and perfume_id = pid;
  else
    insert into public.collection (user_id, perfume_id) values (uid, pid);
  end if;

  insert into public.chest_opens (user_id, perfume_id, rarity, duplicate, xp_gained)
  values (uid, pid, r, dup, gained);

  update public.profiles
  set chests_available = chests_available - 1,
      xp = xp + gained
  where id = uid
  returning * into prof;

  select count(*) into n from public.collection where user_id = uid;

  return jsonb_build_object(
    'perfume_id', pid,
    'rarity', r,
    'duplicate', dup,
    'xp_gained', gained,
    'xp', prof.xp,
    'chests_available', prof.chests_available,
    'collection_size', n
  );
end;
$$;

revoke all on function public.open_chest() from public, anon;
grant execute on function public.open_chest() to authenticated;

-- ---------------------------------------------------------------- showcase rules
-- The showcase may only hold perfumes you own, without repeats.
-- Free players get 3 slots; the Premium allowance (9) is added with Premium in milestone 7.
create or replace function public.enforce_showcase()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.showcase is not distinct from old.showcase then
    return new;
  end if;
  if cardinality(new.showcase) > 3 then
    raise exception 'Your showcase holds up to 3 perfumes' using errcode = '23514';
  end if;
  if (select count(distinct x) from unnest(new.showcase) x) <> cardinality(new.showcase) then
    raise exception 'A perfume can only be in your showcase once' using errcode = '23514';
  end if;
  if exists (
    select 1 from unnest(new.showcase) s(pid)
    where not exists (select 1 from public.collection c where c.user_id = new.id and c.perfume_id = s.pid)
  ) then
    raise exception 'You can only showcase perfumes you own' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger profiles_showcase_rules
  before update of showcase on public.profiles
  for each row execute function public.enforce_showcase();
