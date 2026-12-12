-- The Shop: cosmetic frames and card designs, bought with Gold earned in the app.
-- Real money is never involved and nothing is random. Nothing in this file is read by battles,
-- chests, drop odds, rarity, XP, rank or the Crown Cup: Gold is paid by AFTER triggers on rows
-- those features already write, and those features' own functions are unchanged.
--
-- Amounts (config/shop.ts GOLD): duplicate common 5, rare 12, epic 30, legendary 75;
-- Crown Cup vote 3; Crown Voter week 50; new rank 100. Prices live in config/shop.ts and are
-- passed in by the server, which reads them from that file.

-- ---------------------------------------------------------------- tables
create table public.gold_ledger (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  delta       integer not null check (delta <> 0),
  reason      text not null check (reason in ('duplicate', 'cup_vote', 'crown_voter', 'rank_up', 'purchase', 'dev')),
  ref         text not null,
  created_at  timestamptz not null default now(),
  -- One payout (or one purchase) per source: the same event can never count twice.
  unique (user_id, reason, ref)
);
create index gold_ledger_user_idx on public.gold_ledger (user_id, created_at desc);

create table public.gold_wallets (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  balance     integer not null default 0 check (balance >= 0),
  updated_at  timestamptz not null default now()
);

create table public.shop_owned (
  user_id      uuid not null references auth.users (id) on delete cascade,
  item_id      text not null,
  kind         text not null check (kind in ('frame', 'card')),
  source       text not null check (source in ('gold', 'member')),
  price        integer not null check (price >= 0),
  acquired_at  timestamptz not null default now(),
  primary key (user_id, item_id)
);

-- What a player wears. A null frame is no frame; a null card is the free Noir design.
create table public.shop_equipped (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  frame       text,
  card        text,
  updated_at  timestamptz not null default now()
);

alter table public.gold_ledger enable row level security;
alter table public.gold_wallets enable row level security;
alter table public.shop_owned enable row level security;
alter table public.shop_equipped enable row level security;

create policy "you can read your own gold history" on public.gold_ledger for select using (user_id = auth.uid());
create policy "you can read your own wallet" on public.gold_wallets for select using (user_id = auth.uid());
create policy "you can read what you own" on public.shop_owned for select using (user_id = auth.uid());
-- Frames show next to names on leaderboards and public profiles.
create policy "your look, or a public profile's, is readable"
  on public.shop_equipped for select
  using (
    user_id = auth.uid()
    or exists (select 1 from public.profiles p where p.id = shop_equipped.user_id and p.is_public)
  );

-- Written only by the functions below.
revoke insert, update, delete, truncate on public.gold_ledger, public.gold_wallets, public.shop_owned, public.shop_equipped from anon, authenticated;

-- ---------------------------------------------------------------- amounts
create or replace function public.gold_amount(p_kind text, p_key text default null)
returns integer
language sql
immutable
as $$
  select case p_kind
    when 'duplicate' then case p_key when 'common' then 5 when 'rare' then 12 when 'epic' then 30 when 'legendary' then 75 end
    when 'cup_vote' then 3
    when 'crown_voter' then 50
    when 'rank_up' then 100
  end;
$$;

-- ---------------------------------------------------------------- payouts
-- Adds Gold once per (user, reason, ref). Returns false when that source has already paid.
create or replace function public.gold_credit(p_uid uuid, p_delta integer, p_reason text, p_ref text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_delta is null or p_delta <= 0 then
    raise exception 'Gold payouts must be positive' using errcode = '22023';
  end if;
  insert into public.gold_ledger (user_id, delta, reason, ref) values (p_uid, p_delta, p_reason, p_ref)
  on conflict (user_id, reason, ref) do nothing;
  if not found then
    return false;
  end if;
  insert into public.gold_wallets (user_id, balance) values (p_uid, p_delta)
  on conflict (user_id) do update set balance = gold_wallets.balance + excluded.balance, updated_at = now();
  return true;
end;
$$;
revoke all on function public.gold_credit(uuid, integer, text, text) from public, anon, authenticated;
grant execute on function public.gold_credit(uuid, integer, text, text) to service_role;

-- A chest perfume you already own (chest_opens is written by open_chest, unchanged).
create or replace function public.gold_on_duplicate()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.duplicate then
    perform public.gold_credit(new.user_id, public.gold_amount('duplicate', new.rarity::text), 'duplicate', 'chest:' || new.id);
  end if;
  return null;
end;
$$;
create trigger chest_opens_gold after insert on public.chest_opens
  for each row execute function public.gold_on_duplicate();

-- One Crown Cup vote (cup_votes is written by cup_vote, unchanged).
create or replace function public.gold_on_cup_vote()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.gold_credit(new.user_id, public.gold_amount('cup_vote'), 'cup_vote', 'duel:' || new.duel_id);
  return null;
end;
$$;
create trigger cup_votes_gold after insert on public.cup_votes
  for each row execute function public.gold_on_cup_vote();

-- The weekly Crown Voter badge (cup_rewards is written by cup_advance, unchanged).
create or replace function public.gold_on_crown_voter()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.gold_credit(new.user_id, public.gold_amount('crown_voter'), 'crown_voter', 'cup:' || new.cup_id);
  return null;
end;
$$;
create trigger cup_rewards_gold after insert on public.cup_rewards
  for each row execute function public.gold_on_crown_voter();

-- Reaching a new rank (rank thresholds as in config/game.ts RANKS). Once per rank, ever.
create or replace function public.gold_on_rank_up()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  r record;
begin
  for r in
    select id from (values ('enthusiast', 100), ('connoisseur', 400), ('perfumer', 1200), ('maitre', 3000)) t(id, min_points)
    where old.rank_points < t.min_points and new.rank_points >= t.min_points
  loop
    perform public.gold_credit(new.id, public.gold_amount('rank_up'), 'rank_up', 'rank:' || r.id);
  end loop;
  return null;
end;
$$;
create trigger profiles_rank_gold after update of rank_points on public.profiles
  for each row when (new.rank_points > old.rank_points)
  execute function public.gold_on_rank_up();

revoke all on function public.gold_on_duplicate(), public.gold_on_cup_vote(), public.gold_on_crown_voter(), public.gold_on_rank_up() from public, anon, authenticated;

-- ---------------------------------------------------------------- buying
-- One transaction: lock the wallet, refuse if owned / members-only without Premium / too little
-- Gold, then take the Gold and hand over the item. Two requests at once queue on the wallet
-- lock, so the second sees the item as owned and nothing is spent twice. The balance can never
-- go below 0 (check constraint). The server passes the item's kind and price from config/shop.ts.
create or replace function public.shop_buy(p_uid uuid, p_item text, p_kind text, p_price integer, p_premium_only boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  bal int;
begin
  if p_item is null or p_item !~ '^[a-z0-9-]{1,40}$' or p_kind not in ('frame', 'card') or p_price is null or p_price < 0 then
    raise exception 'No such item' using errcode = '22023', hint = 'unknown_item';
  end if;

  insert into public.gold_wallets (user_id) values (p_uid) on conflict (user_id) do nothing;
  select balance into bal from public.gold_wallets where user_id = p_uid for update;

  if exists (select 1 from public.shop_owned where user_id = p_uid and item_id = p_item) then
    raise exception 'You already own this' using errcode = 'P0001', hint = 'owned';
  end if;
  if p_premium_only and not public.is_premium(p_uid) then
    raise exception 'This is a members'' item' using errcode = '42501', hint = 'premium_only';
  end if;
  if bal < p_price then
    raise exception 'Not enough Gold' using errcode = 'P0001', hint = 'not_enough';
  end if;

  if p_price > 0 then
    insert into public.gold_ledger (user_id, delta, reason, ref) values (p_uid, -p_price, 'purchase', 'item:' || p_item);
    update public.gold_wallets set balance = balance - p_price, updated_at = now() where user_id = p_uid
    returning balance into bal;
  end if;

  insert into public.shop_owned (user_id, item_id, kind, source, price)
  values (p_uid, p_item, p_kind, case when p_premium_only then 'member' else 'gold' end, p_price);

  return jsonb_build_object('item', p_item, 'gold', bal);
end;
$$;
revoke all on function public.shop_buy(uuid, text, text, integer, boolean) from public, anon, authenticated;
grant execute on function public.shop_buy(uuid, text, text, integer, boolean) to service_role;

-- ---------------------------------------------------------------- equipping
-- Only things you own. A null frame takes the frame off; a null or 'noir' card is the default.
create or replace function public.shop_equip(p_kind text, p_item text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  v   text := p_item;
begin
  if uid is null then
    raise exception 'Sign in first' using errcode = '28000';
  end if;
  if p_kind not in ('frame', 'card') then
    raise exception 'No such slot' using errcode = '22023';
  end if;
  if p_kind = 'card' and v = 'noir' then
    v := null;
  end if;
  if v is not null and not exists (
    select 1 from public.shop_owned o where o.user_id = uid and o.item_id = v and o.kind = p_kind
  ) then
    raise exception 'You can only equip things you own' using errcode = '42501', hint = 'not_owned';
  end if;

  insert into public.shop_equipped (user_id, frame, card)
  values (uid, case when p_kind = 'frame' then v end, case when p_kind = 'card' then v end)
  on conflict (user_id) do update set
    frame = case when p_kind = 'frame' then v else shop_equipped.frame end,
    card = case when p_kind = 'card' then v else shop_equipped.card end,
    updated_at = now();
end;
$$;
revoke all on function public.shop_equip(text, text) from public, anon;
grant execute on function public.shop_equip(text, text) to authenticated;
