'use client';
import Link from 'next/link';
import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { AGENT_TYPES, TASK_STATUSES } from '@devos/shared';
import { api } from '@/services/api';
import { projectName, type Project, type Task } from '@/types';
import { Badge, Button, Card, Empty, ErrorText, Field, fmtDate, Select, Textarea, Input } from '@/components/ui';

export default function TasksPage() {
  return (
    <Suspense>
      <TasksInner />
    </Suspense>
  );
}

function TasksInner() {
  const sp = useSearchParams();
  const [creating, setCreating] = useState(sp.get('new') === '1');
  const [status, setStatus] = useState('');
  const [projectId, setProjectId] = useState(sp.get('projectId') ?? '');
  const projects = useQuery({ queryKey: ['projects'], queryFn: () => api<Project[]>('/projects') });
  const qs = new URLSearchParams({ ...(status ? { status } : {}), ...(projectId ? { projectId } : {}) }).toString();
  const tasks = useQuery({ queryKey: ['tasks', qs], queryFn: () => api<Task[]>(`/tasks?${qs}`), refetchInterval: 15_000 });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Tasks</h1>
        <Button onClick={() => setCreating(!creating)}>{creating ? 'Close' : 'New task'}</Button>
      </div>
      {creating && <NewTask projects={projects.data ?? []} defaultProject={projectId} />}
      <Card
        actions={
          <>
            <Select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="w-48 py-1">
              <option value="">All projects</option>
              {projects.data?.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </Select>
            <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-48 py-1">
              <option value="">All statuses</option>
              {TASK_STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
          </>
        }
        title="All tasks"
      >
        <ErrorText error={tasks.error} />
        {!tasks.data?.length ? (
          <Empty>No tasks.</Empty>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted">
              <tr>
                <th className="pb-2">Task</th>
                <th className="pb-2">Project</th>
                <th className="pb-2">Status</th>
                <th className="pb-2">Priority</th>
                <th className="pb-2">Mode</th>
                <th className="pb-2">PR</th>
                <th className="pb-2">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {tasks.data.map((t) => (
                <tr key={t._id}>
                  <td className="max-w-md py-2">
                    <Link href={`/tasks/${t._id}`} className="block truncate font-medium hover:underline">
                      {t.title}
                    </Link>
                    {t.statusMessage && <div className="truncate text-xs text-muted">{t.statusMessage}</div>}
                  </td>
                  <td className="py-2 text-muted">{projectName(t.projectId)}</td>
                  <td className="py-2">
                    <Badge value={t.status} />
                  </td>
                  <td className="py-2">{t.priority}</td>
                  <td className="py-2">{t.executionMode}</td>
                  <td className="py-2">
                    {t.pullRequestUrl ? (
                      <a href={t.pullRequestUrl} target="_blank" rel="noreferrer" className="text-accent">
                        #{t.pullRequestNumber}
                      </a>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="py-2 text-muted">{fmtDate(t.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

const DEFAULT_AGENTS = ['planning', 'coding', 'debugging', 'testing', 'reviewing'];

function NewTask({ projects, defaultProject }: { projects: Project[]; defaultProject: string }) {
  const router = useRouter();
  const [f, setF] = useState({ projectId: defaultProject || '', title: '', description: '', priority: 'normal', executionMode: '', approvalLevel: 'default', agents: DEFAULT_AGENTS });
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const t = await api<Task>('/tasks', {
        body: {
          projectId: f.projectId,
          title: f.title.trim() || undefined,
          description: f.description,
          priority: f.priority,
          executionMode: f.executionMode || undefined,
          approvalLevel: f.approvalLevel,
          assignedAgents: f.agents,
        },
      });
      router.push(`/tasks/${t._id}`);
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };
  return (
    <Card title="New task">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 md:grid-cols-4">
          <Field label="Project">
            <Select required value={f.projectId} onChange={(e) => setF({ ...f, projectId: e.target.value })}>
              <option value="">Select…</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Priority">
            <Select value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })}>
              {['low', 'normal', 'high', 'urgent'].map((p) => (
                <option key={p}>{p}</option>
              ))}
            </Select>
          </Field>
          <Field label="Execution">
            <Select value={f.executionMode} onChange={(e) => setF({ ...f, executionMode: e.target.value })}>
              <option value="">Project default</option>
              <option value="local">Local</option>
              <option value="cloud">Cloud</option>
            </Select>
          </Field>
          <Field label="Approval">
            <Select value={f.approvalLevel} onChange={(e) => setF({ ...f, approvalLevel: e.target.value })}>
              <option value="default">Project policy</option>
              <option value="always">Always ask before merge</option>
            </Select>
          </Field>
        </div>
        <Field label="Title (optional)">
          <Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Derived from the instruction if blank" />
        </Field>
        <Field label="Instruction">
          <Textarea
            required
            minLength={5}
            value={f.description}
            onChange={(e) => setF({ ...f, description: e.target.value })}
            placeholder="Add user authentication using JWT, create login and registration APIs, add validation, test all endpoints…"
          />
        </Field>
        <div>
          <div className="mb-1 text-xs font-medium text-muted">Agents</div>
          <div className="flex flex-wrap gap-3 text-sm">
            {AGENT_TYPES.map((a) => (
              <label key={a} className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={f.agents.includes(a)}
                  disabled={a === 'planning' || a === 'coding'}
                  onChange={(e) => setF({ ...f, agents: e.target.checked ? [...f.agents, a] : f.agents.filter((x) => x !== a) })}
                />
                {a}
              </label>
            ))}
          </div>
        </div>
        <ErrorText error={error} />
        <Button type="submit" disabled={busy}>
          Create &amp; start
        </Button>
      </form>
    </Card>
  );
}
