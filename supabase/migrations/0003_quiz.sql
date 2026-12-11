-- Milestone 3: latest quiz result per user.
create table public.quiz_results (
  user_id     uuid primary key references public.profiles (id) on delete cascade,
  scores      jsonb not null,
  top_slugs   text[] not null default '{}',
  updated_at  timestamptz not null default now()
);

alter table public.quiz_results enable row level security;

-- Visible to the owner, and to others when the owner's profile is public (shown on public profiles).
create policy "quiz results follow profile visibility"
  on public.quiz_results for select
  using (
    user_id = auth.uid()
    or exists (select 1 from public.profiles p where p.id = user_id and p.is_public)
  );

create policy "insert own quiz result" on public.quiz_results for insert with check (user_id = auth.uid());
create policy "update own quiz result" on public.quiz_results for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Scores must be an object with all ten axes (the server action also validates 0..100 values).
alter table public.quiz_results add constraint scores_shape check (
  jsonb_typeof(scores) = 'object'
  and scores ?& array['fresh','citrus','aquatic','green','floral','fruity','sweet','woody','spicy','amber']
);
