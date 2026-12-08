import type {
  AttemptRecord,
  CompletionRecord,
  MilestoneRecord,
  ProgressRepository,
} from '../ports/index.js';

/**
 * In-memory ProgressRepository for local dev/e2e (DEV_MOCK_AUTH=1) and tests.
 * Production uses the Supabase adapter; this never runs when Supabase env
 * vars are present.
 */
interface UserStore {
  completions: Map<string, CompletionRecord>; // lessonId/blockId -> record (first wins)
  attempts: AttemptRecord[];
  milestones: Map<string, MilestoneRecord>;
  quota: Map<string, { windowStart: string; count: number }>;
}

const stores = new Map<string, UserStore>();

function storeFor(userId: string): UserStore {
  let s = stores.get(userId);
  if (!s) {
    s = { completions: new Map(), attempts: [], milestones: new Map(), quota: new Map() };
    stores.set(userId, s);
  }
  return s;
}

export class MemoryProgressRepository implements ProgressRepository {
  async recordBlock(userId: string, lessonId: string, blockId: string): Promise<CompletionRecord> {
    const s = storeFor(userId);
    const key = `${lessonId}/${blockId}`;
    const existing = s.completions.get(key);
    if (existing) return existing; // keep original completion time (idempotent)
    const rec: CompletionRecord = { lessonId, blockId, completedAt: new Date().toISOString() };
    s.completions.set(key, rec);
    return rec;
  }

  async listCompletions(userId: string): Promise<CompletionRecord[]> {
    return [...storeFor(userId).completions.values()];
  }

  async recordAttempt(
    userId: string,
    exerciseId: string,
    passed: boolean,
    codeHash: string,
    lessonId: string,
    blockId: string,
  ): Promise<AttemptRecord> {
    const s = storeFor(userId);
    const rec: AttemptRecord = { exerciseId, passed, codeHash, createdAt: new Date().toISOString() };
    s.attempts.push(rec);
    if (passed) await this.recordBlock(userId, lessonId, blockId);
    return rec;
  }

  async listAttempts(userId: string): Promise<AttemptRecord[]> {
    return [...storeFor(userId).attempts];
  }

  async consumeRunQuota(userId: string): Promise<boolean> {
    const s = storeFor(userId);
    const now = new Date();
    const windowStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), now.getUTCHours(), now.getUTCMinutes()),
    ).toISOString();
    const cur = s.quota.get(windowStart) ?? { windowStart, count: 0 };
    if (cur.count >= 20) return false;
    cur.count += 1;
    s.quota.set(windowStart, cur);
    return true;
  }

  async getMilestone(userId: string, milestoneId: string): Promise<MilestoneRecord | null> {
    return storeFor(userId).milestones.get(milestoneId) ?? null;
  }

  async upsertMilestone(record: MilestoneRecord & { userId: string }): Promise<MilestoneRecord> {
    const { userId, ...rest } = record;
    const s = storeFor(userId);
    s.milestones.set(rest.milestoneId, rest);
    return rest;
  }

  async listMilestones(userId: string): Promise<MilestoneRecord[]> {
    return [...storeFor(userId).milestones.values()];
  }

  async resetProgress(userId: string): Promise<void> {
    const s = storeFor(userId);
    s.completions.clear();
    s.attempts = [];
    s.milestones.clear();
  }

  async deleteAllUserData(userId: string): Promise<void> {
    stores.delete(userId);
  }
}

export const memoryRepo = new MemoryProgressRepository();
