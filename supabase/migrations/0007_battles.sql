-- Milestone 4: battles, votes, rank points and chest earning.
-- Every write goes through two security-definer functions: next_duel() and cast_vote().
-- Users can read duel totals and their own votes, and can never write stats directly.
-- Premium status is not read anywhere in this file.
--
-- Constants (kept in sync with config/game.ts; tests/battle.test.ts checks this):
--   min_votes_for_crowd = 20, wins_per_chest = 3, max_chests_per_day = 5,
--   points_per_win = 10, max_votes_per_minute = 12, elo_k = 24

-- ---------------------------------------------------------------- tables
create table public.duels (
  id          bigint generated always as identity primary key,
  a_id        bigint not null references public.perfumes (id) on delete cascade,
  b_id        bigint not null references public.perfumes (id) on delete cascade,
  votes_a     integer not null default 0 check (votes_a >= 0),
  votes_b     integer not null default 0 check (votes_b >= 0),
  created_at  timestamptz not null default now(),
  constraint duel_ordered check (a_id < b_id),
  constraint duel_unique unique (a_id, b_id)
);
create index duels_open_idx on public.duels ((votes_a + votes_b));

create table public.votes (
  duel_id     bigint not null references public.duels (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  pick        text not null check (pick in ('a', 'b')),
  won         boolean not null,
  decided_by  text not null check (decided_by in ('crowd', 'elo')),
  created_at  timestamptz not null default now(),
  primary key (duel_id, user_id) -- one vote per duel per user
);
create index votes_user_time_idx on public.votes (user_id, created_at desc);

alter table public.duels enable row level security;
alter table public.votes enable row level security;

create policy "duel totals are public" on public.duels for select using (true);
create policy "you can read your own votes" on public.votes for select using (user_id = auth.uid());

revoke insert, update, delete, truncate on public.duels, public.votes from anon, authenticated;

-- ---------------------------------------------------------------- profile columns
-- Not granted to users (see 0002): only the functions below write them.
alter table public.profiles
  add column chest_wins        integer not null default 0 check (chest_wins between 0 and 2),
  add column chests_available  integer not null default 0 check (chests_available >= 0),
  add column chests_today      integer not null default 0 check (chests_today between 0 and 5),
  add column chests_day        date not null default ((now() at time zone 'utc')::date),
  -- The duel you were dealt. You must vote on it before you get another, so you can't reroll for an easy one.
  add column current_duel      bigint references public.duels (id) on delete set null;

-- ---------------------------------------------------------------- next_duel
create or replace function public.next_duel()
returns table (duel_id bigint, a_id bigint, b_id bigint)
language plpgsql
security definer
set search_path = public
as $$
declare
  uid   uuid := auth.uid();
  cur   bigint;
  d     public.duels;
  pa    public.perfumes;
  pb_id bigint;
  tries int := 0;
begin
  if uid is null then
    raise exception 'Sign in to battle' using errcode = '28000';
  end if;

  select p.current_duel into cur from public.profiles p where p.id = uid for update;
  if not found then
    raise exception 'Create your profile first' using errcode = 'P0002';
  end if;

  if cur is not null then
    return query select x.id, x.a_id, x.b_id from public.duels x where x.id = cur;
    if found then return; end if;
  end if;

  loop
    tries := tries + 1;
    d := null;

    -- Mostly reuse duels that already have some votes, so they reach a crowd verdict.
    if random() < 0.6 then
      select x.* into d
      from public.duels x
      where x.votes_a + x.votes_b between 1 and 99
        and not exists (select 1 from public.votes v where v.duel_id = x.id and v.user_id = uid)
      order by random()
      limit 1;
    end if;

    if d.id is null then
      -- A new pair: two of the 1,500 best-known perfumes, of similar rating.
      select p.* into pa
      from (select * from public.perfumes where public_from <= now() order by popularity desc limit 1500) p
      order by random()
      limit 1;

      select p.id into pb_id
      from (select * from public.perfumes where public_from <= now() order by popularity desc limit 1500) p
      where p.id <> pa.id and abs(p.elo - pa.elo) <= 150
      order by random()
      limit 1;

      if pb_id is null then
        select p.id into pb_id
        from (select * from public.perfumes where public_from <= now() order by popularity desc limit 1500) p
        where p.id <> pa.id order by random() limit 1;
      end if;
      if pb_id is null then
        raise exception 'Not enough perfumes to battle';
      end if;

      insert into public.duels (a_id, b_id)
      values (least(pa.id, pb_id), greatest(pa.id, pb_id))
      on conflict on constraint duel_unique do nothing;

      select x.* into d from public.duels x
      where x.a_id = least(pa.id, pb_id) and x.b_id = greatest(pa.id, pb_id);

      if exists (select 1 from public.votes v where v.duel_id = d.id and v.user_id = uid) then
        d := null; -- already voted on this pair; try again
      end if;
    end if;

    exit when d.id is not null or tries >= 8;
  end loop;

  if d.id is null then
    raise exception 'No new battles right now. Try again later.';
  end if;

  update public.profiles set current_duel = d.id where id = uid;
  return query select d.id, d.a_id, d.b_id;
end;
$$;

-- ---------------------------------------------------------------- cast_vote
create or replace function public.cast_vote(p_duel bigint, p_pick text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid        uuid := auth.uid();
  prof       public.profiles;
  d          public.duels;
  elo_a      int;
  elo_b      int;
  favoured   text;
  decided    text;
  won        boolean;
  expected_a double precision;
  delta      int;
  today      date := (now() at time zone 'utc')::date;
  earned     boolean := false;
  recent     int;
begin
  if uid is null then
    raise exception 'Sign in to vote' using errcode = '28000';
  end if;
  if p_pick not in ('a', 'b') then
    raise exception 'Invalid pick' using errcode = '22023';
  end if;

  select * into prof from public.profiles where id = uid for update;
  if not found then
    raise exception 'Create your profile first' using errcode = 'P0002';
  end if;

  if prof.current_duel is distinct from p_duel then
    raise exception 'This battle is no longer open' using errcode = 'P0001', hint = 'stale_duel';
  end if;

  select count(*) into recent from public.votes
  where user_id = uid and created_at > now() - interval '1 minute';
  if recent >= 12 then
    raise exception 'You are voting very fast. Take a breath and try again in a minute.'
      using errcode = 'P0001', hint = 'rate_limited';
  end if;

  select * into d from public.duels where id = p_duel for update;

  -- Lock both perfumes in id order (a_id < b_id) to avoid deadlocks.
  select elo into elo_a from public.perfumes where id = d.a_id for update;
  select elo into elo_b from public.perfumes where id = d.b_id for update;

  -- Who does the crowd favour, judged on votes cast before yours?
  if d.votes_a + d.votes_b >= 20 and d.votes_a <> d.votes_b then
    decided := 'crowd';
    favoured := case when d.votes_a > d.votes_b then 'a' else 'b' end;
  else
    decided := 'elo';
    favoured := case when elo_a > elo_b then 'a' when elo_b > elo_a then 'b' else null end;
  end if;
  won := favoured is null or favoured = p_pick;

  insert into public.votes (duel_id, user_id, pick, won, decided_by)
  values (p_duel, uid, p_pick, won, decided);

  update public.duels
  set votes_a = votes_a + (p_pick = 'a')::int,
      votes_b = votes_b + (p_pick = 'b')::int
  where id = p_duel
  returning * into d;

  -- Each vote is one Elo match; the picked perfume wins it.
  expected_a := 1.0 / (1.0 + power(10.0, (elo_b - elo_a) / 400.0));
  delta := round(24 * ((case when p_pick = 'a' then 1 else 0 end) - expected_a));
  update public.perfumes set elo = elo + delta where id = d.a_id;
  update public.perfumes set elo = elo - delta where id = d.b_id;

  -- Chest progress: 3 wins = 1 chest, at most 5 chests per UTC day.
  if prof.chests_day <> today then
    prof.chests_day := today;
    prof.chests_today := 0;
  end if;
  if won and prof.chests_today < 5 then
    prof.chest_wins := prof.chest_wins + 1;
    if prof.chest_wins >= 3 then
      prof.chest_wins := 0;
      prof.chests_available := prof.chests_available + 1;
      prof.chests_today := prof.chests_today + 1;
      earned := true;
    end if;
  end if;

  update public.profiles set
    rank_points      = rank_points + case when won then 10 else 0 end,
    wins             = wins + won::int,
    battles          = battles + 1,
    chest_wins       = prof.chest_wins,
    chests_available = prof.chests_available,
    chests_today     = prof.chests_today,
    chests_day       = prof.chests_day,
    current_duel     = null
  where id = uid
  returning * into prof;

  return jsonb_build_object(
    'won', won,
    'decided_by', decided,
    'favoured', favoured,
    'votes_a', d.votes_a,
    'votes_b', d.votes_b,
    'points', case when won then 10 else 0 end,
    'rank_points', prof.rank_points,
    'wins', prof.wins,
    'battles', prof.battles,
    'chest_wins', prof.chest_wins,
    'chests_available', prof.chests_available,
    'chests_today', prof.chests_today,
    'chest_earned', earned
  );
end;
$$;

revoke all on function public.next_duel() from public, anon;
revoke all on function public.cast_vote(bigint, text) from public, anon;
grant execute on function public.next_duel() to authenticated;
grant execute on function public.cast_vote(bigint, text) to authenticated;
