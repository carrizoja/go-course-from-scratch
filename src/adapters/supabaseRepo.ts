import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  AttemptRecord,
  CompletionRecord,
  MilestoneRecord,
  ProgressRepository,
} from '../ports/index.js';

/**
 * Supabase-backed repository (design D2/D6/D7). Uses the learner's
 * cookie-session client so RLS applies; record_attempt / consume_run_quota
 * are SECURITY DEFINER RPCs because learners have no direct insert rights
 * on exercise_attempts / run_quota.
 */
export class SupabaseProgressRepository implements ProgressRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async recordBlock(userId: string, lessonId: string, blockId: string): Promise<CompletionRecord> {
    const { data, error } = await this.supabase
      .from('block_progress')
      .upsert(
        { user_id: userId, lesson_id: lessonId, block_id: blockId },
        { onConflict: 'user_id,lesson_id,block_id', ignoreDuplicates: true },
      )
      .select('lesson_id, block_id, completed_at')
      .maybeSingle();
    if (error) throw new Error(`recordBlock failed: ${error.message}`);
    if (data) {
      return { lessonId: data.lesson_id, blockId: data.block_id, completedAt: data.completed_at };
    }
    // PostgREST returns 0 rows on ON CONFLICT DO NOTHING; read the preserved row.
    const existing = await this.supabase
      .from('block_progress')
      .select('lesson_id, block_id, completed_at')
      .eq('user_id', userId)
      .eq('lesson_id', lessonId)
      .eq('block_id', blockId)
      .single();
    if (existing.error) throw new Error(`recordBlock failed: ${existing.error.message}`);
    return {
      lessonId: existing.data.lesson_id,
      blockId: existing.data.block_id,
      completedAt: existing.data.completed_at,
    };
  }

  async listCompletions(userId: string): Promise<CompletionRecord[]> {
    const { data, error } = await this.supabase
      .from('block_progress')
      .select('lesson_id, block_id, completed_at')
      .eq('user_id', userId);
    if (error) throw new Error(`listCompletions failed: ${error.message}`);
    return (data ?? []).map((r) => ({ lessonId: r.lesson_id, blockId: r.block_id, completedAt: r.completed_at }));
  }

  async recordAttempt(
    userId: string,
    exerciseId: string,
    passed: boolean,
    codeHash: string,
    lessonId: string,
    blockId: string,
  ): Promise<AttemptRecord> {
    const { data, error } = await this.supabase.rpc('record_attempt', {
      p_user_id: userId,
      p_exercise_id: exerciseId,
      p_passed: passed,
      p_code_hash: codeHash,
      p_lesson_id: lessonId,
      p_block_id: blockId,
    });
    if (error) throw new Error(`recordAttempt failed: ${error.message}`);
    const row = Array.isArray(data) ? data[0] : data;
    return {
      exerciseId,
      passed,
      codeHash,
      createdAt: (row as { created_at?: string })?.created_at ?? new Date().toISOString(),
    };
  }

  async listAttempts(userId: string): Promise<AttemptRecord[]> {
    const { data, error } = await this.supabase
      .from('exercise_attempts')
      .select('exercise_id, passed, code_hash, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });
    if (error) throw new Error(`listAttempts failed: ${error.message}`);
    return (data ?? []).map((r) => ({
      exerciseId: r.exercise_id,
      passed: r.passed,
      codeHash: r.code_hash,
      createdAt: r.created_at,
    }));
  }

  async consumeRunQuota(userId: string): Promise<boolean> {
    const { data, error } = await this.supabase.rpc('consume_run_quota', { p_user_id: userId });
    if (error) throw new Error(`consumeRunQuota failed: ${error.message}`);
    return data === true;
  }

  async getMilestone(userId: string, milestoneId: string): Promise<MilestoneRecord | null> {
    const { data, error } = await this.supabase
      .from('milestone_submissions')
      .select('milestone_id, repo_url, status, failed_checks, updated_at')
      .eq('user_id', userId)
      .eq('milestone_id', milestoneId)
      .maybeSingle();
    if (error) throw new Error(`getMilestone failed: ${error.message}`);
    if (!data) return null;
    return toMilestone(data);
  }

  async upsertMilestone(record: MilestoneRecord & { userId: string }): Promise<MilestoneRecord> {
    const { data, error } = await this.supabase
      .from('milestone_submissions')
      .upsert(
        {
          user_id: record.userId,
          milestone_id: record.milestoneId,
          repo_url: record.repoUrl,
          status: record.status,
          failed_checks: record.failedChecks,
        },
        { onConflict: 'user_id,milestone_id' },
      )
      .select('milestone_id, repo_url, status, failed_checks, updated_at')
      .single();
    if (error) throw new Error(`upsertMilestone failed: ${error.message}`);
    return toMilestone(data);
  }

  async listMilestones(userId: string): Promise<MilestoneRecord[]> {
    const { data, error } = await this.supabase
      .from('milestone_submissions')
      .select('milestone_id, repo_url, status, failed_checks, updated_at')
      .eq('user_id', userId);
    if (error) throw new Error(`listMilestones failed: ${error.message}`);
    return (data ?? []).map(toMilestone);
  }

  async resetProgress(userId: string): Promise<void> {
    const s = this.supabase;
    for (const table of ['block_progress', 'exercise_attempts', 'milestone_submissions'] as const) {
      const { error } = await s.from(table).delete().eq('user_id', userId);
      if (error) throw new Error(`resetProgress(${table}) failed: ${error.message}`);
    }
  }

  async deleteAllUserData(userId: string): Promise<void> {
    // Account deletion itself (auth.admin.deleteUser) cascades via FKs;
    // this is a belt-and-braces cleanup for any orphaned rows.
    await this.resetProgress(userId).catch(() => undefined);
  }
}

function toMilestone(r: {
  milestone_id: string;
  repo_url: string;
  status: string;
  failed_checks: unknown;
  updated_at: string;
}): MilestoneRecord {
  return {
    milestoneId: r.milestone_id,
    repoUrl: r.repo_url,
    status: r.status === 'verified' ? 'verified' : 'submitted',
    failedChecks: Array.isArray(r.failed_checks) ? (r.failed_checks as string[]) : [],
    updatedAt: r.updated_at,
  };
}
