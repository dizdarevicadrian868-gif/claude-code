-- Milestone 7: Premium (Stripe, test mode first).
-- HARD RULE: Premium is cosmetic and statistics only. It never affects battles, chests,
-- drop odds or rank. is_premium() is used only by the cosmetics/showcase trigger below;
-- tests/premium.test.ts checks that no battle or chest function mentions it.

create table public.subscriptions (
  user_id                 uuid primary key references auth.users (id) on delete cascade,
  stripe_customer_id      text unique,
  stripe_subscription_id  text unique,
  status                  text not null default 'incomplete',
  price_id                text,
  plan                    text check (plan in ('monthly', 'yearly')),
  current_period_end      timestamptz,
  cancel_at_period_end    boolean not null default false,
  -- Stated at checkout: an adult (18+), or a minor with a parent's or guardian's permission.
  consent                 text check (consent in ('adult', 'parental')),
  consent_at              timestamptz,
  updated_at              timestamptz not null default now()
);

alter table public.subscriptions enable row level security;
create policy "you can read your own subscription" on public.subscriptions for select using (user_id = auth.uid());
-- Written only by the Stripe webhook and checkout (service role).
revoke insert, update, delete, truncate on public.subscriptions from anon, authenticated;

create or replace function public.is_premium(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.subscriptions s
    where s.user_id = uid
      and s.status in ('active', 'trialing', 'past_due')
      and (s.current_period_end is null or s.current_period_end > now())
  );
$$;
-- Readable by anyone: public profiles show a Patron badge anyway.
grant execute on function public.is_premium(uuid) to anon, authenticated;

-- Cosmetics: frame/theme/badge are Premium-only, chosen from fixed lists.
alter table public.profiles
  add constraint frame_values check (frame is null or frame in ('gold', 'sapphire', 'amethyst', 'silver')),
  add constraint theme_values check (theme is null or theme in ('noir', 'champagne', 'midnight'));

-- Showcase: 3 slots, 9 with Premium. Ownership and no repeats as before.
create or replace function public.enforce_showcase()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  slots int := case when public.is_premium(new.id) then 9 else 3 end;
begin
  if new.showcase is distinct from old.showcase then
    if cardinality(new.showcase) > slots then
      raise exception 'Your showcase holds up to % perfumes', slots using errcode = '23514';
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
  end if;

  -- Only Premium members can pick a cosmetic; anyone can clear one.
  if (new.frame is distinct from old.frame and new.frame is not null)
     or (new.theme is distinct from old.theme and new.theme is not null)
     or (new.badge is distinct from old.badge and new.badge is not null) then
    if not public.is_premium(new.id) then
      raise exception 'Profile frames and themes are part of Premium' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_showcase_rules on public.profiles;
create trigger profiles_showcase_rules
  before update of showcase, frame, theme, badge on public.profiles
  for each row execute function public.enforce_showcase();
