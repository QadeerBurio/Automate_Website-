import type { CheckResult, ExecutionOutcome, ReviewResult, TaskPlan, TaskStatus } from '@devos/shared';

export interface Project {
  _id: string;
  name: string;
  description: string;
  repositoryUrl: string;
  defaultBranch: string;
  executionMode: 'local' | 'cloud';
  localWorkspace: string;
  machineId?: string;
  technologyStack: string[];
  configuration: Record<string, unknown> & {
    mergeMode?: 'manual' | 'automatic';
    testCommand?: string;
    buildCommand?: string;
    lintCommand?: string;
    typecheckCommand?: string;
    installCommand?: string;
    instructions?: string;
    model?: string;
    maxRepairAttempts?: number;
    maxConcurrentTasks?: number;
    trustRepoSettings?: boolean;
    requireCi?: boolean;
  };
  agentPermissions: Record<string, string>;
  secretKeys?: string[];
  updatedAt: string;
}

export interface Task {
  _id: string;
  projectId: string | { _id: string; name: string; repositoryUrl?: string; defaultBranch?: string };
  title: string;
  description: string;
  priority: string;
  status: TaskStatus;
  statusMessage?: string;
  executionMode: 'local' | 'cloud';
  assignedAgents: string[];
  plan?: TaskPlan;
  retryCount: number;
  branchName?: string;
  pullRequestUrl?: string;
  pullRequestNumber?: number;
  ciState: string;
  executor?: string;
  result?: ExecutionOutcome & { merge?: { merged: boolean; sha?: string; blockers?: string[] } };
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
}

export interface Execution {
  _id: string;
  taskId: string | { _id: string; title: string; status?: string; projectId?: { name: string } };
  agentType: string;
  status: string;
  sessionId?: string;
  executor?: string;
  logs: string[];
  usage: { inputTokens?: number; outputTokens?: number; costUsd?: number; durationMs?: number };
  error?: string;
  startedAt: string;
  completedAt?: string;
}

export interface Approval {
  _id: string;
  taskId: { _id: string; title: string; pullRequestUrl?: string; status: string } | string;
  action: string;
  reason?: string;
  status: 'pending' | 'approved' | 'rejected';
  comment?: string;
  createdAt: string;
  decidedAt?: string;
}

export interface Report {
  _id: string;
  taskId: string;
  status: string;
  summary: string;
  markdown?: string;
  changedFiles: string[];
  testResults: CheckResult[];
  reviewResults?: ReviewResult;
  usage: { inputTokens: number; outputTokens: number; costUsd: number; durationMs: number };
  errors: string[];
  generatedAt: string;
}

export interface Machine {
  _id: string;
  name: string;
  status: 'online' | 'offline';
  platform?: string;
  agentVersion?: string;
  latestAgentVersion?: string;
  updateAvailable?: boolean;
  maxConcurrent: number;
  allowedRoots: string[];
  lastSeenAt?: string;
}

export const projectName = (p: Task['projectId']) => (typeof p === 'string' ? p : p?.name);
