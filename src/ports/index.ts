import type { Milestone, VerifyOutcome } from '../domain/milestones.js';

export class PlaygroundUnavailableError extends Error {
  constructor(message = 'The Go Playground is unavailable right now. Your code is safe; try again in a moment.') {
    super(message);
    this.name = 'PlaygroundUnavailableError';
  }
}

export class RepoVerifierUnavailableError extends Error {
  constructor(message = 'GitHub is unavailable right now. Try verifying again later.') {
    super(message);
    this.name = 'RepoVerifierUnavailableError';
  }
}

export interface CompileResult {
  /** Combined stdout/stderr text returned by the Playground. */
  output: string;
  /** Compiler errors (empty when compilation succeeded). */
  errors: string;
  vetErrors: string;
}

export interface CodeRunner {
  compile(body: string): Promise<CompileResult>;
}

export interface CompletionRecord {
  lessonId: string;
  blockId: string;
  completedAt: string;
}

export interface AttemptRecord {
  exerciseId: string;
  passed: boolean;
  codeHash: string;
  createdAt: string;
}

export type MilestoneStatus = 'submitted' | 'verified';

export interface MilestoneRecord {
  milestoneId: string;
  repoUrl: string;
  status: MilestoneStatus;
  failedChecks: string[];
  updatedAt: string;
}

export interface ProgressRepository {
  recordBlock(userId: string, lessonId: string, blockId: string): Promise<CompletionRecord>;
  listCompletions(userId: string): Promise<CompletionRecord[]>;
  recordAttempt(
    userId: string,
    exerciseId: string,
    passed: boolean,
    codeHash: string,
    lessonId: string,
    blockId: string,
  ): Promise<AttemptRecord>;
  listAttempts(userId: string): Promise<AttemptRecord[]>;
  consumeRunQuota(userId: string): Promise<boolean>;
  getMilestone(userId: string, milestoneId: string): Promise<MilestoneRecord | null>;
  upsertMilestone(record: MilestoneRecord & { userId: string }): Promise<MilestoneRecord>;
  listMilestones(userId: string): Promise<MilestoneRecord[]>;
  resetProgress(userId: string): Promise<void>;
  deleteAllUserData(userId: string): Promise<void>;
}

export interface RepoVerifier {
  verify(repoUrl: string, milestone: Milestone): Promise<VerifyOutcome>;
}

export const GITHUB_REPO_URL_RE = /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+?\/?$/;

export function isValidRepoUrl(url: string): boolean {
  return GITHUB_REPO_URL_RE.test(url.trim());
}
