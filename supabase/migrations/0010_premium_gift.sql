-- Premium welcome gift: one guaranteed perfume of the gift rarity (config/premium.ts),
-- once per account, ever. Granted only by the server after Stripe confirms the payment
-- (the signature-checked webhook, or a checkout session the server fetched from Stripe).
--
-- It is a gift, not a chest. This file never touches chests_available, chests_today,
-- chest_wins, chest_opens, drop odds (open_chest is unchanged), rarity, rank_points or battles.
-- The perfume is the player's to keep, also after Premium ends.

-- Where a collection entry came from. Existing rows came from chests.
alter table public.collection
  add column source text not null default 'chest' check (source in ('chest', 'premium_gift'));

-- The account flag. Not in the user's column grants (0002), so only the function below sets it.
alter table public.profiles
  add column premium_gift_claimed boolean not null default false;

-- One row per account, ever: the primary key makes a second grant impossible, even if the
-- profile row is recreated. Keeps what was given so the reveal can be shown once.
create table public.premium_gifts (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  items       jsonb not null,
  stripe_ref  text,
  created_at  timestamptz not null default now(),
  seen_at     timestamptz
);

alter table public.premium_gifts enable row level security;
create policy "you can read your own welcome gift" on public.premium_gifts for select using (user_id = auth.uid());
revoke insert, update, delete, truncate on public.premium_gifts from anon, authenticated;

-- ---------------------------------------------------------------- grant_premium_gift
-- Service role only. Idempotent: a repeated webhook, a double click, a renewal, a plan
-- change or a new subscription after cancelling all return 'already_claimed'.
-- For each gift: a random perfume of p_rarity from the chest pool that the player does not
-- own yet. If they own them all, a random one they own becomes a duplicate worth p_dup_xp,
-- exactly like a duplicate from a chest.
create or replace function public.grant_premium_gift(
  p_uid uuid,
  p_rarity public.rarity,
  p_count integer,
  p_dup_xp integer,
  p_ref text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  prof    public.profiles;
  items   jsonb := '[]'::jsonb;
  pid     bigint;
  dup     boolean;
  gained  int := 0;
  n       int;
begin
  if p_uid is null or p_count is null or p_count < 1 or p_dup_xp is null or p_dup_xp < 0 then
    raise exception 'Bad welcome gift request' using errcode = '22023';
  end if;

  -- Serialises concurrent grants for the same player.
  select * into prof from public.profiles where id = p_uid for update;
  if not found then
    return jsonb_build_object('status', 'no_profile');
  end if;
  if prof.premium_gift_claimed or exists (select 1 from public.premium_gifts g where g.user_id = p_uid) then
    return jsonb_build_object('status', 'already_claimed');
  end if;

  for i in 1..p_count loop
    select p.id into pid from public.perfumes p
    where p.chest_eligible and p.rarity = p_rarity and p.public_from <= now()
      and not exists (select 1 from public.collection c where c.user_id = p_uid and c.perfume_id = p.id)
    order by random() limit 1;
    dup := pid is null;

    if dup then
      select p.id into pid from public.perfumes p
      join public.collection c on c.perfume_id = p.id and c.user_id = p_uid
      where p.chest_eligible and p.rarity = p_rarity
      order by random() limit 1;
      if pid is null then
        -- No perfume of this rarity exists at all: give nothing and keep the gift unclaimed.
        return jsonb_build_object('status', 'pool_empty');
      end if;
      update public.collection set copies = copies + 1 where user_id = p_uid and perfume_id = pid;
      gained := gained + p_dup_xp;
    else
      insert into public.collection (user_id, perfume_id, source) values (p_uid, pid, 'premium_gift');
    end if;

    items := items || jsonb_build_object(
      'perfume_id', pid, 'rarity', p_rarity, 'duplicate', dup, 'xp_gained', case when dup then p_dup_xp else 0 end
    );
  end loop;

  insert into public.premium_gifts (user_id, items, stripe_ref) values (p_uid, items, p_ref);
  update public.profiles set premium_gift_claimed = true, xp = xp + gained where id = p_uid;
  select count(*) into n from public.collection where user_id = p_uid;

  return jsonb_build_object('status', 'granted', 'items', items, 'collection_size', n);
end;
$$;

revoke all on function public.grant_premium_gift(uuid, public.rarity, integer, integer, text) from public, anon, authenticated;
grant execute on function public.grant_premium_gift(uuid, public.rarity, integer, integer, text) to service_role;

-- ---------------------------------------------------------------- premium_gift_seen
-- The player has watched (or skipped) the reveal; it is not shown again.
create or replace function public.premium_gift_seen()
returns void
language sql
security definer
set search_path = public
as $$
  update public.premium_gifts set seen_at = now() where user_id = auth.uid() and seen_at is null;
$$;

revoke all on function public.premium_gift_seen() from public, anon;
grant execute on function public.premium_gift_seen() to authenticated;
