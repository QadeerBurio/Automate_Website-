'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import type { Machine, Project } from '@/types';
import { Button, ErrorText, Field, Input, Select, Textarea } from '@/components/ui';

const OPS = [
  'merge_default_branch',
  'push_task_branch',
  'create_pull_request',
  'deploy_production',
  'delete_database',
  'run_destructive_command',
] as const;

/** Create/edit form for a project. Only sends fields the API accepts. */
export function ProjectForm({ initial, onSubmit, submitLabel }: { initial?: Partial<Project>; onSubmit: (body: Record<string, unknown>) => Promise<unknown>; submitLabel: string }) {
  const machines = useQuery({ queryKey: ['machines'], queryFn: () => api<Machine[]>('/machines') });
  const c = initial?.configuration ?? {};
  const [f, setF] = useState({
    name: initial?.name ?? '',
    description: initial?.description ?? '',
    repositoryUrl: initial?.repositoryUrl ?? '',
    defaultBranch: initial?.defaultBranch ?? 'main',
    executionMode: initial?.executionMode ?? 'local',
    localWorkspace: initial?.localWorkspace ?? '',
    machineId: initial?.machineId ?? '',
    technologyStack: (initial?.technologyStack ?? []).join(', '),
    model: (c.model as string) ?? '',
    instructions: (c.instructions as string) ?? '',
    installCommand: (c.installCommand as string) ?? '',
    lintCommand: (c.lintCommand as string) ?? '',
    typecheckCommand: (c.typecheckCommand as string) ?? '',
    testCommand: (c.testCommand as string) ?? '',
    buildCommand: (c.buildCommand as string) ?? '',
    maxRepairAttempts: String(c.maxRepairAttempts ?? 3),
    maxConcurrentTasks: String(c.maxConcurrentTasks ?? 1),
    mergeMode: (c.mergeMode as string) ?? 'manual',
    requireCi: c.requireCi ?? true,
    trustRepoSettings: c.trustRepoSettings ?? false,
    permissions: { ...(initial?.agentPermissions ?? {}) } as Record<string, string>,
  });
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const opt = (s: string) => (s.trim() ? s.trim() : undefined);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onSubmit({
        name: f.name,
        description: f.description,
        repositoryUrl: f.repositoryUrl.trim(),
        defaultBranch: f.defaultBranch,
        executionMode: f.executionMode,
        localWorkspace: f.localWorkspace.trim(),
        machineId: f.machineId || null,
        technologyStack: f.technologyStack.split(',').map((s) => s.trim()).filter(Boolean),
        configuration: {
          model: opt(f.model),
          instructions: f.instructions,
          installCommand: opt(f.installCommand),
          lintCommand: opt(f.lintCommand),
          typecheckCommand: opt(f.typecheckCommand),
          testCommand: opt(f.testCommand),
          buildCommand: opt(f.buildCommand),
          maxRepairAttempts: Number(f.maxRepairAttempts),
          maxConcurrentTasks: Number(f.maxConcurrentTasks),
          mergeMode: f.mergeMode,
          requireCi: f.requireCi,
          trustRepoSettings: f.trustRepoSettings,
        },
        agentPermissions: Object.fromEntries(Object.entries(f.permissions).filter(([, v]) => v)),
      });
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Name">
          <Input required value={f.name} onChange={set('name')} />
        </Field>
        <Field label="Technology stack" hint="Comma separated">
          <Input value={f.technologyStack} onChange={set('technologyStack')} placeholder="Node.js, React Native" />
        </Field>
        <Field label="GitHub repository" hint="https://github.com/owner/repo">
          <Input value={f.repositoryUrl} onChange={set('repositoryUrl')} />
        </Field>
        <Field label="Default branch">
          <Input value={f.defaultBranch} onChange={set('defaultBranch')} />
        </Field>
        <Field label="Execution mode">
          <Select value={f.executionMode} onChange={set('executionMode')}>
            <option value="local">Local (my machine)</option>
            <option value="cloud">Cloud worker</option>
          </Select>
        </Field>
        <Field label="Local machine">
          <Select value={f.machineId} onChange={set('machineId')}>
            <option value="">—</option>
            {machines.data?.map((m) => (
              <option key={m._id} value={m._id}>
                {m.name} ({m.status})
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Local workspace path" hint="Absolute path of the repo on that machine; must be inside its allowed roots">
          <Input value={f.localWorkspace} onChange={set('localWorkspace')} placeholder="E:\\code\\my-app" />
        </Field>
        <Field label="Model" hint="Blank = server default">
          <Input value={f.model} onChange={set('model')} placeholder="claude-opus-5-5" />
        </Field>
      </div>
      <Field label="Description">
        <Textarea value={f.description} onChange={set('description')} className="min-h-16" />
      </Field>
      <Field label="Project instructions for agents">
        <Textarea value={f.instructions} onChange={set('instructions')} placeholder="Conventions, architecture notes, things agents must not touch…" />
      </Field>
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Install command" hint="Auto-detected from package.json if blank">
          <Input value={f.installCommand} onChange={set('installCommand')} placeholder="npm ci" />
        </Field>
        <Field label="Lint command">
          <Input value={f.lintCommand} onChange={set('lintCommand')} />
        </Field>
        <Field label="Typecheck command">
          <Input value={f.typecheckCommand} onChange={set('typecheckCommand')} />
        </Field>
        <Field label="Test command">
          <Input value={f.testCommand} onChange={set('testCommand')} />
        </Field>
        <Field label="Build command">
          <Input value={f.buildCommand} onChange={set('buildCommand')} />
        </Field>
        <Field label="Max repair attempts">
          <Input type="number" min={0} max={10} value={f.maxRepairAttempts} onChange={set('maxRepairAttempts')} />
        </Field>
        <Field label="Max concurrent tasks">
          <Input type="number" min={1} max={20} value={f.maxConcurrentTasks} onChange={set('maxConcurrentTasks')} />
        </Field>
        <Field label="Merge mode" hint="Automatic still needs merge_default_branch = automatic below">
          <Select value={f.mergeMode} onChange={set('mergeMode')}>
            <option value="manual">Manual approval</option>
            <option value="automatic">Automatic when all checks pass</option>
          </Select>
        </Field>
        <div className="space-y-2 pt-5 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={f.requireCi} onChange={(e) => setF({ ...f, requireCi: e.target.checked })} /> Require green CI
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={f.trustRepoSettings} onChange={(e) => setF({ ...f, trustRepoSettings: e.target.checked })} /> Trust repo .claude settings &amp; hooks
          </label>
        </div>
      </div>
      <div>
        <div className="mb-2 text-xs font-medium text-muted">Agent permissions (blank = platform default)</div>
        <div className="grid gap-3 md:grid-cols-3">
          {OPS.map((op) => (
            <Field key={op} label={op}>
              <Select value={f.permissions[op] ?? ''} onChange={(e) => setF({ ...f, permissions: { ...f.permissions, [op]: e.target.value } })}>
                <option value="">default</option>
                <option value="automatic">automatic</option>
                <option value="approval_required">approval required</option>
                <option value="forbidden">forbidden</option>
              </Select>
            </Field>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted">Production deploys, destructive commands and database deletion can never be made automatic.</p>
      </div>
      <ErrorText error={error} />
      <Button type="submit" disabled={busy}>
        {submitLabel}
      </Button>
    </form>
  );
}
