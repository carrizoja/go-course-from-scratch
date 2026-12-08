-- RLS / RPC tests (task 3.2). Run by supabase/tests/run.sh against a bare
-- Postgres with stubbed auth schema, or against `supabase db reset` output
-- via psql -f. Learner A = 11111111-..., learner B = 22222222-...

-- As learner A: cannot read B's progress, cannot write B's progress,
-- cannot insert exercise_attempts directly, RPCs only for self.
set role learner;
select set_config('test.uid', '11111111-1111-1111-1111-111111111111', false);

do $$
declare
  n integer;
  failed boolean;
begin
  -- B's block_progress is invisible to A.
  select count(*) into n from public.block_progress where user_id = '22222222-2222-2222-2222-222222222222';
  if n <> 0 then raise exception 'FAIL: A read B block_progress (% rows)', n; end if;

  -- A cannot insert progress for B.
  failed := false;
  begin
    insert into public.block_progress (user_id, lesson_id, block_id)
    values ('22222222-2222-2222-2222-222222222222', 'l1', 'q1');
  exception when others then failed := true;
  end;
  if not failed then raise exception 'FAIL: A inserted block_progress for B'; end if;

  -- A cannot insert exercise_attempts directly (no insert policy).
  failed := false;
  begin
    insert into public.exercise_attempts (user_id, exercise_id, passed, code_hash)
    values ('11111111-1111-1111-1111-111111111111', 'ex-1', true, 'deadbeef');
  exception when others then failed := true;
  end;
  if not failed then raise exception 'FAIL: A inserted exercise_attempt directly'; end if;

  -- record_attempt RPC for self works and completes the block on pass.
  perform public.record_attempt(
    '11111111-1111-1111-1111-111111111111', 'ex-1', true, 'hash-a', 'l1', 'x1');
  select count(*) into n from public.block_progress
   where user_id = '11111111-1111-1111-1111-111111111111' and block_id = 'x1';
  if n <> 1 then raise exception 'FAIL: record_attempt pass did not complete block (% rows)', n; end if;

  -- record_attempt for B is refused.
  failed := false;
  begin
    perform public.record_attempt(
      '22222222-2222-2222-2222-222222222222', 'ex-1', true, 'hash', 'l1', 'x1');
  exception when others then failed := true;
  end;
  if not failed then raise exception 'FAIL: A recorded attempt for B via RPC'; end if;

  -- consume_run_quota: 20 allowed, 21st refused.
  for i in 1..20 loop
    if not public.consume_run_quota('11111111-1111-1111-1111-111111111111') then
      raise exception 'FAIL: quota refused request % within limit', i;
    end if;
  end loop;
  if public.consume_run_quota('11111111-1111-1111-1111-111111111111') then
    raise exception 'FAIL: quota allowed 21st request in a minute';
  end if;

  raise notice 'RLS/RPC assertions passed';
end $$;

reset role;
select set_config('test.uid', '', false);
