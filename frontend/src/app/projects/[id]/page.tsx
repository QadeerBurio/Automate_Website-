'use client';
import Link from 'next/link';
import { use, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import type { Project, Task } from '@/types';
import { Badge, Button, Card, Empty, ErrorText, Field, fmtDate, Input } from '@/components/ui';
import { ProjectForm } from '@/components/projects/ProjectForm';
import { ActivityList } from '@/components/activity/ActivityList';
import type { ActivityEvent } from '@/hooks/useRealtime';

export default function ProjectDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const project = useQuery({ queryKey: ['project', id], queryFn: () => api<Project>(`/projects/${id}`) });
  const history = useQuery({ queryKey: ['project-history', id], queryFn: () => api<{ tasks: Task[]; activity: ActivityEvent[] }>(`/projects/${id}/history`) });
  const p = project.data;
  return (
    <div className="space-y-6">
      <ErrorText error={project.error} />
      {p && (
        <>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold">{p.name}</h1>
              <p className="text-sm text-muted">{p.description}</p>
            </div>
            <div className="flex gap-2">
              <Link href={`/tasks?new=1&projectId=${id}`}>
                <Button>New task</Button>
              </Link>
              <Button variant="ghost" onClick={() => setEditing(!editing)}>
                {editing ? 'Close' : 'Edit settings'}
              </Button>
            </div>
          </div>
          {editing ? (
            <Card title="Settings">
              <ProjectForm
                initial={p}
                submitLabel="Save"
                onSubmit={async (body) => {
                  await api(`/projects/${id}`, { method: 'PATCH', body });
                  setEditing(false);
                  await qc.invalidateQueries({ queryKey: ['project', id] });
                }}
              />
            </Card>
          ) : (
            <Card title="Configuration">
              <dl className="grid gap-x-6 gap-y-2 text-sm md:grid-cols-3">
                {[
                  ['Repository', p.repositoryUrl || '—'],
                  ['Default branch', p.defaultBranch],
                  ['Execution', p.executionMode],
                  ['Local workspace', p.localWorkspace || '—'],
                  ['Test', p.configuration.testCommand || 'auto-detect'],
                  ['Build', p.configuration.buildCommand || 'auto-detect'],
                  ['Merge mode', p.configuration.mergeMode ?? 'manual'],
                  ['Repair attempts', String(p.configuration.maxRepairAttempts ?? 3)],
                  ['Stack', p.technologyStack.join(', ') || '—'],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs text-muted">{k}</dt>
                    <dd className="truncate">{v}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          )}
          <Secrets projectId={id} keys={p.secretKeys ?? []} />
          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="Task history">
              {!history.data?.tasks.length ? (
                <Empty>No tasks yet.</Empty>
              ) : (
                <ul className="divide-y divide-line text-sm">
                  {history.data.tasks.map((t) => (
                    <li key={t._id} className="flex items-center justify-between gap-2 py-2">
                      <Link href={`/tasks/${t._id}`} className="truncate hover:underline">
                        {t.title}
                      </Link>
                      <span className="flex shrink-0 items-center gap-2">
                        <span className="text-xs text-muted">{fmtDate(t.createdAt)}</span>
                        <Badge value={t.status} />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card title="Activity">
              <ActivityList events={(history.data?.activity ?? []).slice(0, 30)} />
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function Secrets({ projectId, keys }: { projectId: string; keys: string[] }) {
  const qc = useQueryClient();
  const [k, setK] = useState('');
  const [v, setV] = useState('');
  const save = useMutation({
    mutationFn: (secrets: { key: string; value?: string }[]) => api(`/projects/${projectId}/secrets`, { method: 'PUT', body: { secrets } }),
    onSuccess: () => {
      setK('');
      setV('');
      void qc.invalidateQueries({ queryKey: ['project', projectId] });
    },
  });
  const existing = keys.map((key) => ({ key }));
  return (
    <Card title="Environment secrets">
      <p className="mb-3 text-xs text-muted">Encrypted at rest. Values are never shown again and are given to check commands only — never to agent sessions.</p>
      <div className="mb-3 flex flex-wrap gap-2">
        {keys.length === 0 && <span className="text-sm text-muted">None</span>}
        {keys.map((key) => (
          <span key={key} className="flex items-center gap-2 rounded border border-line px-2 py-1 font-mono text-xs">
            {key}
            <button className="text-red-300" onClick={() => save.mutate(existing.filter((e) => e.key !== key))} aria-label={`Remove ${key}`}>
              ×
            </button>
          </span>
        ))}
      </div>
      <div className="grid gap-2 md:grid-cols-[1fr_2fr_auto]">
        <Field label="Key">
          <Input value={k} onChange={(e) => setK(e.target.value.toUpperCase())} placeholder="DATABASE_URL" />
        </Field>
        <Field label="Value">
          <Input type="password" value={v} onChange={(e) => setV(e.target.value)} autoComplete="off" />
        </Field>
        <div className="flex items-end">
          <Button disabled={!k || !v || save.isPending} onClick={() => save.mutate([...existing.filter((e) => e.key !== k), { key: k, value: v }])}>
            Save
          </Button>
        </div>
      </div>
      <ErrorText error={save.error} />
    </Card>
  );
}
