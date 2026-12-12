-- Crown Cup: a weekly 16-perfume knockout (config/cup.ts). Created lazily by the server on the
-- first request of the week, advanced on reads (and by an optional scheduled job).
--
-- Cup votes are separate from battle votes: they never touch rank_points, wins, battles,
-- chest progress, chests, Elo, rarity or drop odds. They give a little XP and, for voting on
-- most days of a week, a "Crown Voter" badge. Premium is not read anywhere in this file.
--
-- All functions here are for the service role (the server) only. The server checks who is
-- signed in and passes the reward sizes from config/cup.ts.

create table public.cups (
  id           bigint generated always as identity primary key,
  week_start   date not null unique,               -- the Monday, in Europe/Oslo
  status       text not null default 'running' check (status in ('running', 'finished')),
  champion_id  bigint references public.perfumes (id) on delete set null,
  created_at   timestamptz not null default now()
);

create table public.cup_entries (
  cup_id      bigint not null references public.cups (id) on delete cascade,
  perfume_id  bigint not null references public.perfumes (id) on delete cascade,
  seed        smallint not null check (seed between 1 and 16),
  primary key (cup_id, seed),
  unique (cup_id, perfume_id)
);

create table public.cup_duels (
  id            bigint generated always as identity primary key,
  cup_id        bigint not null references public.cups (id) on delete cascade,
  round         smallint not null check (round between 1 and 4),
  slot          smallint not null check (slot between 1 and 8),
  perfume_a_id  bigint references public.perfumes (id) on delete set null,
  perfume_b_id  bigint references public.perfumes (id) on delete set null,
  opens_at      timestamptz not null,
  closes_at     timestamptz not null,
  winner_id     bigint references public.perfumes (id) on delete set null,
  votes_a       integer not null default 0 check (votes_a >= 0),
  votes_b       integer not null default 0 check (votes_b >= 0),
  status        text not null default 'scheduled' check (status in ('scheduled', 'open', 'closed')),
  unique (cup_id, round, slot),
  check (closes_at > opens_at)
);
create index cup_duels_due_idx on public.cup_duels (status, closes_at);

-- One vote per player per duel, forever: the primary key is the rule.
create table public.cup_votes (
  duel_id     bigint not null references public.cup_duels (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  choice      text not null check (choice in ('a', 'b')),
  created_at  timestamptz not null default now(),
  primary key (duel_id, user_id)
);
create index cup_votes_user_idx on public.cup_votes (user_id);

-- The weekly bonus. A row here is the "Crown Voter" badge for that week.
create table public.cup_rewards (
  cup_id      bigint not null references public.cups (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  days        smallint not null,
  xp          integer not null,
  created_at  timestamptz not null default now(),
  primary key (cup_id, user_id)
);

alter table public.cups enable row level security;
alter table public.cup_entries enable row level security;
alter table public.cup_duels enable row level security;
alter table public.cup_votes enable row level security;
alter table public.cup_rewards enable row level security;

create policy "cups are public" on public.cups for select using (true);
create policy "cup lineups are public" on public.cup_entries for select using (true);
create policy "cup duels are public" on public.cup_duels for select using (true);
create policy "you can read your own cup votes" on public.cup_votes for select using (user_id = auth.uid());
create policy "your cup badges, or a public profile's, are readable"
  on public.cup_rewards for select
  using (
    user_id = auth.uid()
    or exists (select 1 from public.profiles p where p.id = cup_rewards.user_id and p.is_public)
  );

revoke insert, update, delete, truncate on public.cups, public.cup_entries, public.cup_duels, public.cup_votes, public.cup_rewards
  from anon, authenticated;
-- Vote totals are not readable directly (no counts while a duel is open). The server shows
-- them only once a duel has closed.
revoke select on public.cup_duels from anon, authenticated;
grant select (id, cup_id, round, slot, perfume_a_id, perfume_b_id, opens_at, closes_at, winner_id, status)
  on public.cup_duels to anon, authenticated;

-- ---------------------------------------------------------------- cup_create
-- Idempotent: the week's cup is created once; later calls return the existing id.
-- p_entries: [{perfume_id, seed}] ×16. p_duels: [{round, slot, a, b, opens_at, closes_at}] ×15.
create or replace function public.cup_create(p_week date, p_entries jsonb, p_duels jsonb)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  cid bigint;
begin
  insert into public.cups (week_start) values (p_week)
  on conflict (week_start) do nothing
  returning id into cid;
  if cid is null then
    select id into cid from public.cups where week_start = p_week;
    return cid;
  end if;

  insert into public.cup_entries (cup_id, perfume_id, seed)
  select cid, (e->>'perfume_id')::bigint, (e->>'seed')::smallint from jsonb_array_elements(p_entries) e;

  insert into public.cup_duels (cup_id, round, slot, perfume_a_id, perfume_b_id, opens_at, closes_at)
  select cid, (d->>'round')::smallint, (d->>'slot')::smallint, (d->>'a')::bigint, (d->>'b')::bigint,
         (d->>'opens_at')::timestamptz, (d->>'closes_at')::timestamptz
  from jsonb_array_elements(p_duels) d;

  if (select count(*) from public.cup_entries where cup_id = cid) <> 16
     or (select count(*) from public.cup_duels where cup_id = cid) <> 15 then
    raise exception 'A cup needs 16 perfumes and 15 duels' using errcode = '22023';
  end if;
  return cid;
end;
$$;

-- ---------------------------------------------------------------- cup_advance
-- Idempotent and safe to run at the same time from several requests. With p_now (the server's
-- clock, which tests and the development clock can set):
--   1. closes every duel whose closing time has passed: most votes wins; a tie, or no votes,
--      goes to the higher seed (the lower seed number); the winner moves into the next duel;
--   2. opens the duels whose day has started and whose two perfumes are known;
--   3. finishes a cup whose final has closed: names the champion and gives the weekly bonus
--      (p_bonus_xp and the badge) to everyone who voted on at least p_min_days different days.
create or replace function public.cup_advance(p_now timestamptz, p_bonus_xp integer, p_min_days integer, p_tz text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  d        record;
  w        bigint;
  nxt_slot smallint;
  closed   int := 0;
  pass     int;
  opened   int := 0;
  finished int := 0;
  c        record;
begin
  -- 1. Close, round by round, so a winner is in place before the next round is looked at.
  --    Repeats until nothing more closes (after a long gap several rounds may be due).
  loop
    pass := 0;
    for d in
      select x.id, x.cup_id, x.round, x.slot from public.cup_duels x
      where x.status <> 'closed' and x.closes_at <= p_now
        and x.perfume_a_id is not null and x.perfume_b_id is not null
      order by x.cup_id, x.round, x.slot
    loop
      -- The row lock waits for any vote still being counted on this duel.
      update public.cup_duels x set
        status = 'closed',
        winner_id = case
          when x.votes_a > x.votes_b then x.perfume_a_id
          when x.votes_b > x.votes_a then x.perfume_b_id
          when (select e.seed from public.cup_entries e where e.cup_id = x.cup_id and e.perfume_id = x.perfume_a_id)
             < (select e.seed from public.cup_entries e where e.cup_id = x.cup_id and e.perfume_id = x.perfume_b_id)
            then x.perfume_a_id
          else x.perfume_b_id
        end
      where x.id = d.id and x.status <> 'closed'
      returning x.winner_id into w;

      if found then
        pass := pass + 1;
        if d.round < 4 then
          nxt_slot := (d.slot + 1) / 2;
          if d.slot % 2 = 1 then
            update public.cup_duels set perfume_a_id = w
            where cup_id = d.cup_id and round = d.round + 1 and slot = nxt_slot and perfume_a_id is null;
          else
            update public.cup_duels set perfume_b_id = w
            where cup_id = d.cup_id and round = d.round + 1 and slot = nxt_slot and perfume_b_id is null;
          end if;
        end if;
      end if;
    end loop;
    closed := closed + pass;
    exit when pass = 0;
  end loop;

  -- 2. Open today's duels.
  with o as (
    update public.cup_duels set status = 'open'
    where status = 'scheduled' and opens_at <= p_now and closes_at > p_now
      and perfume_a_id is not null and perfume_b_id is not null
    returning 1
  )
  select count(*) into opened from o;

  -- 3. Finish cups whose final has closed, once.
  for c in
    update public.cups k set status = 'finished', champion_id = f.winner_id
    from public.cup_duels f
    where f.cup_id = k.id and f.round = 4 and f.status = 'closed' and k.status = 'running'
    returning k.id
  loop
    finished := finished + 1;
    with voters as (
      select v.user_id, count(distinct (x.opens_at at time zone p_tz)::date) as days
      from public.cup_votes v join public.cup_duels x on x.id = v.duel_id
      where x.cup_id = c.id
      group by v.user_id
      having count(distinct (x.opens_at at time zone p_tz)::date) >= p_min_days
    ), ins as (
      insert into public.cup_rewards (cup_id, user_id, days, xp)
      select c.id, voters.user_id, voters.days, p_bonus_xp from voters
      on conflict do nothing
      returning user_id
    )
    update public.profiles p set xp = p.xp + p_bonus_xp where p.id in (select user_id from ins);
  end loop;

  return jsonb_build_object('closed', closed, 'opened', opened, 'finished', finished);
end;
$$;

-- ---------------------------------------------------------------- cup_vote
-- One vote per player per duel, final once cast. The duel row is locked, so the totals and
-- the vote are written together and a second vote by the same player (even at the same
-- moment) fails on the primary key. Gives p_xp XP and nothing else.
create or replace function public.cup_vote(p_uid uuid, p_duel bigint, p_choice text, p_xp integer)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  d public.cup_duels;
begin
  if p_uid is null then
    raise exception 'Sign in to vote' using errcode = '28000';
  end if;
  if p_choice not in ('a', 'b') or p_xp is null or p_xp < 0 then
    raise exception 'Invalid vote' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles where id = p_uid) then
    raise exception 'Create your profile first' using errcode = 'P0002';
  end if;

  select * into d from public.cup_duels where id = p_duel for update;
  if not found or d.status <> 'open' or now() >= d.closes_at then
    raise exception 'This duel is not open for voting' using errcode = 'P0001', hint = 'closed';
  end if;

  begin
    insert into public.cup_votes (duel_id, user_id, choice) values (p_duel, p_uid, p_choice);
  exception when unique_violation then
    raise exception 'You have already voted on this duel' using errcode = 'P0001', hint = 'already_voted';
  end;

  update public.cup_duels set
    votes_a = votes_a + (p_choice = 'a')::int,
    votes_b = votes_b + (p_choice = 'b')::int
  where id = p_duel;

  update public.profiles set xp = xp + p_xp where id = p_uid;

  return jsonb_build_object('duel_id', p_duel, 'choice', p_choice, 'xp', p_xp);
end;
$$;

revoke all on function public.cup_create(date, jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.cup_advance(timestamptz, integer, integer, text) from public, anon, authenticated;
revoke all on function public.cup_vote(uuid, bigint, text, integer) from public, anon, authenticated;
grant execute on function public.cup_create(date, jsonb, jsonb) to service_role;
grant execute on function public.cup_advance(timestamptz, integer, integer, text) to service_role;
grant execute on function public.cup_vote(uuid, bigint, text, integer) to service_role;
