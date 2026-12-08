-- Go from Scratch to Pro: initial schema (design D7).
-- Every learner table references auth.users with ON DELETE CASCADE, so
-- deleting an account removes all of the learner's data.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  github_login text,
  display_name text,
  avatar_url  text,
  created_at  timestamptz not null default now()
);

-- ------------------------------------------------------------ block_progress
create table public.block_progress (
  user_id      uuid not null references auth.users (id) on delete cascade,
  lesson_id    text not null,
  block_id     text not null,
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_id, block_id)
);

-- ---------------------------------------------------------- exercise_attempts
create table public.exercise_attempts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  exercise_id text not null,
  passed      boolean not null,
  code_hash   text not null,
  created_at  timestamptz not null default now()
);
create index exercise_attempts_user_created_idx
  on public.exercise_attempts (user_id, created_at);

-- ------------------------------------------------------- milestone_submissions
create table public.milestone_submissions (
  user_id       uuid not null references auth.users (id) on delete cascade,
  milestone_id  text not null,
  repo_url      text not null,
  status        text not null default 'submitted'
                  check (status in ('submitted', 'verified')),
  failed_checks jsonb not null default '[]'::jsonb,
  updated_at    timestamptz not null default now(),
  primary key (user_id, milestone_id)
);

-- ----------------------------------------------------------------- run_quota
create table public.run_quota (
  user_id      uuid not null references auth.users (id) on delete cascade,
  window_start timestamptz not null,
  count        integer not null default 0,
  primary key (user_id, window_start)
);

-- ------------------------------------------------------------- profile trigger
-- First sign-in creates the learner profile from GitHub metadata.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (user_id, github_login, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'user_name', new.raw_user_meta_data ->> 'preferred_username'),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------- RLS
alter table public.profiles enable row level security;
alter table public.block_progress enable row level security;
alter table public.exercise_attempts enable row level security;
alter table public.milestone_submissions enable row level security;
alter table public.run_quota enable row level security;

grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.block_progress to authenticated;
grant select on public.exercise_attempts to authenticated;
grant select, insert, update, delete on public.milestone_submissions to authenticated;
grant select, insert, update, delete on public.run_quota to authenticated;
grant all on all tables in schema public to service_role;

create policy "profiles owner read" on public.profiles
  for select to authenticated using (auth.uid() = user_id);
create policy "profiles owner insert" on public.profiles
  for insert to authenticated with check (auth.uid() = user_id);
create policy "profiles owner update" on public.profiles
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "profiles owner delete" on public.profiles
  for delete to authenticated using (auth.uid() = user_id);

create policy "block_progress owner read" on public.block_progress
  for select to authenticated using (auth.uid() = user_id);
create policy "block_progress owner insert" on public.block_progress
  for insert to authenticated with check (auth.uid() = user_id);
create policy "block_progress owner update" on public.block_progress
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "block_progress owner delete" on public.block_progress
  for delete to authenticated using (auth.uid() = user_id);

-- Learners may read their own attempts but NEVER insert them: attempts are
-- written only by the record_attempt RPC after server-side grading (D6).
create policy "exercise_attempts owner read" on public.exercise_attempts
  for select to authenticated using (auth.uid() = user_id);

create policy "milestone_submissions owner read" on public.milestone_submissions
  for select to authenticated using (auth.uid() = user_id);
create policy "milestone_submissions owner insert" on public.milestone_submissions
  for insert to authenticated with check (auth.uid() = user_id);
create policy "milestone_submissions owner update" on public.milestone_submissions
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "milestone_submissions owner delete" on public.milestone_submissions
  for delete to authenticated using (auth.uid() = user_id);

create policy "run_quota owner read" on public.run_quota
  for select to authenticated using (auth.uid() = user_id);
-- No insert/update policies on run_quota: only the definer RPC may write it.

-- --------------------------------------------------------------------- RPCs
create or replace function public.record_attempt(
  p_user_id uuid,
  p_exercise_id text,
  p_passed boolean,
  p_code_hash text,
  p_lesson_id text,
  p_block_id text
)
returns public.exercise_attempts
language plpgsql
security definer set search_path = public
as $$
declare
  v_row public.exercise_attempts;
begin
  if auth.uid() is not null and auth.uid() <> p_user_id then
    raise exception 'record_attempt: user mismatch' using errcode = '42501';
  end if;

  insert into public.exercise_attempts (user_id, exercise_id, passed, code_hash)
  values (p_user_id, p_exercise_id, p_passed, p_code_hash)
  returning * into v_row;

  if p_passed then
    -- on conflict do nothing keeps the original completion time.
    insert into public.block_progress (user_id, lesson_id, block_id)
    values (p_user_id, p_lesson_id, p_block_id)
    on conflict (user_id, lesson_id, block_id) do nothing;
  end if;

  return v_row;
end;
$$;

create or replace function public.consume_run_quota(p_user_id uuid)
returns boolean
language plpgsql
security definer set search_path = public
as $$
declare
  v_window timestamptz := date_trunc('minute', now());
  v_count integer;
begin
  if auth.uid() is not null and auth.uid() <> p_user_id then
    raise exception 'consume_run_quota: user mismatch' using errcode = '42501';
  end if;

  insert into public.run_quota (user_id, window_start, count)
  values (p_user_id, v_window, 1)
  on conflict (user_id, window_start) do update
    set count = public.run_quota.count + 1
    where public.run_quota.count < 20
  returning count into v_count;

  if v_count is null then
    return false; -- quota exhausted in this minute window
  end if;
  return true;
end;
$$;

revoke all on function public.record_attempt(uuid, text, boolean, text, text, text) from public;
revoke all on function public.consume_run_quota(uuid) from public;
grant execute on function public.record_attempt(uuid, text, boolean, text, text, text) to authenticated, service_role;
grant execute on function public.consume_run_quota(uuid) to authenticated, service_role;
