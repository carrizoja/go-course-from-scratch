#!/usr/bin/env bash
# Boot a throwaway Postgres, stub the Supabase auth schema/roles, apply the
# migration, and run the RLS/RPC assertions. Framed so the same migration is
# exercised exactly as `supabase db reset` would apply it (minus Supabase's
# own schemas), which this environment cannot install.
set -euo pipefail
cd "$(dirname "$0")/../.."

CONTAINER="go-course-pgtest-$$"
cleanup() { docker rm -f "$CONTAINER" >/dev/null 2>&1 || true; }
trap cleanup EXIT

docker run -d --name "$CONTAINER" -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=test postgres:16 >/dev/null
for _ in $(seq 1 30); do
  if docker exec "$CONTAINER" pg_isready -U postgres -d test >/dev/null 2>&1; then break; fi
  sleep 1
done

psql_container() { docker exec -i "$CONTAINER" psql -U postgres -d test -v ON_ERROR_STOP=1 "$@"; }

psql_container <<'SQL'
create schema auth;
create table auth.users (
  id uuid primary key,
  raw_user_meta_data jsonb not null default '{}'::jsonb
);
create or replace function auth.uid() returns uuid
language sql stable as $$
  select nullif(current_setting('test.uid', true), '')::uuid
$$;
create role authenticated nologin;
create role service_role nologin bypassrls;
create role learner nologin;
grant authenticated to learner;
grant usage on schema public to authenticated, learner;
grant usage on schema auth to authenticated, learner;
SQL

psql_container -f - < supabase/migrations/20261208000000_init.sql

# Seed two learners (the trigger creates profiles), each with one completion.
psql_container <<'SQL'
insert into auth.users (id, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', '{"user_name":"ana","full_name":"Ana","avatar_url":"https://example.com/a.png"}'),
  ('22222222-2222-2222-2222-222222222222', '{"user_name":"ben","full_name":"Ben"}');
insert into public.block_progress (user_id, lesson_id, block_id)
values ('22222222-2222-2222-2222-222222222222', 'l1', 'q1');
do $$
declare n integer;
begin
  select count(*) into n from public.profiles where user_id='11111111-1111-1111-1111-111111111111';
  if n <> 1 then raise exception 'FAIL: profile trigger did not create profile (% rows)', n; end if;
end $$;
grant select, insert, update, delete on all tables in schema public to learner;
grant execute on all functions in schema public to learner;
SQL

psql_container -f - < supabase/tests/rls_test.sql

# Cascade: deleting learner B removes their rows.
psql_container <<'SQL'
delete from auth.users where id = '22222222-2222-2222-2222-222222222222';
do $$
declare n integer;
begin
  select count(*) into n from public.block_progress where user_id='22222222-2222-2222-2222-222222222222';
  if n <> 0 then raise exception 'FAIL: cascade delete left % block_progress rows for B', n; end if;
end $$;
select 'supabase db tests OK';
SQL
