'use client';
import Link from 'next/link';
import { use, useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import { useLive, type ActivityEvent } from '@/hooks/useRealtime';
import { projectName, type Approval, type Execution, type Report, type Task } from '@/types';
import { Badge, Button, Card, Empty, ErrorText, fmtDate, fmtDuration, cn } from '@/components/ui';

interface Detail {
  task: Task;
  executions: Execution[];
  approvals: Approval[];
  report: Report | null;
  dependencies: { _id: string; title: string; status: string }[];
}

const ACTIVE = ['QUEUED', 'PLANNING', 'RUNNING', 'TESTING', 'REVIEWING', 'MERGING'];

export default function TaskDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const detail = useQuery({ queryKey: ['task', id], queryFn: () => api<Detail>(`/tasks/${id}`) });
  const history = useQuery({ queryKey: ['task-activity', id], queryFn: () => api<ActivityEvent[]>(`/tasks/${id}/activity`) });
  const live = useLive((s) => s.events);

  // Persisted history + live events received since, de-duplicated.
  const events = useMemo(() => {
    const map = new Map<string, ActivityEvent>();
    for (const e of history.data ?? []) map.set(e._id, e);
    for (const e of live) if (e.taskId === id) map.set(e._id, e);
    return [...map.values()].sort((a, b) => +new Date(a.timestamp) - +new Date(b.timestamp));
  }, [history.data, live, id]);

  const control = useMutation({
    mutationFn: (action: string) => api(`/tasks/${id}/${action}`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['task', id] }),
  });
  const decide = useMutation({
    mutationFn: ({ approvalId, approve }: { approvalId: string; approve: boolean }) => api(`/approvals/${approvalId}/${approve ? 'approve' : 'reject'}`, { method: 'POST', body: {} }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['task', id] }),
  });

  const d = detail.data;
  if (detail.error) return <ErrorText error={detail.error} />;
  if (!d) return null;
  const t = d.task;
  const outcome = t.result;
  const pending = d.approvals.find((a) => a.status === 'pending');
  const lastChecks = new Map((outcome?.checks ?? []).map((c) => [c.name, c]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs text-muted">{projectName(t.projectId)}</div>
          <h1 className="text-xl font-semibold">{t.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <Badge value={t.status} />
            {t.statusMessage && <span className="text-muted">{t.statusMessage}</span>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {t.status === 'PENDING' && <Button onClick={() => control.mutate('start')}>Start</Button>}
          {ACTIVE.includes(t.status) && (
            <Button variant="ghost" onClick={() => control.mutate('pause')}>
              Pause
            </Button>
          )}
          {t.status === 'PAUSED' && <Button onClick={() => control.mutate('resume')}>Resume</Button>}
          {['FAILED', 'NEEDS_ATTENTION'].includes(t.status) && <Button onClick={() => control.mutate('retry')}>Retry</Button>}
          {!['COMPLETED', 'CANCELLED'].includes(t.status) && (
            <Button variant="danger" onClick={() => confirm('Cancel this task?') && control.mutate('cancel')}>
              Cancel
            </Button>
          )}
        </div>
      </div>
      <ErrorText error={control.error ?? decide.error} />

      {pending && (
        <Card title="Approval required" className="border-amber-500/40">
          <p className="mb-3 text-sm">
            <b>{pending.action.replaceAll('_', ' ')}</b> — {pending.reason}
          </p>
          {outcome?.merge?.blockers?.length ? (
            <ul className="mb-3 list-inside list-disc text-xs text-muted">
              {outcome.merge.blockers.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          ) : null}
          <div className="flex gap-2">
            <Button onClick={() => decide.mutate({ approvalId: pending._id, approve: true })}>Approve</Button>
            <Button variant="ghost" onClick={() => decide.mutate({ approvalId: pending._id, approve: false })}>
              Reject
            </Button>
          </div>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Details">
          <dl className="space-y-2 text-sm">
            {[
              ['Priority', t.priority],
              ['Execution', `${t.executionMode}${t.executor ? ` · ${t.executor}` : ''}`],
              ['Branch', t.branchName ?? '—'],
              ['Retries', String(t.retryCount)],
              ['CI', t.ciState],
              ['Started', fmtDate(t.startedAt)],
              ['Completed', fmtDate(t.completedAt)],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3">
                <dt className="text-muted">{k}</dt>
                <dd className="truncate font-mono text-xs">{v}</dd>
              </div>
            ))}
            {t.pullRequestUrl && (
              <div className="flex justify-between">
                <dt className="text-muted">Pull request</dt>
                <dd>
                  <a className="text-accent" href={t.pullRequestUrl} target="_blank" rel="noreferrer">
                    #{t.pullRequestNumber}
                  </a>
                </dd>
              </div>
            )}
          </dl>
          {d.dependencies.length > 0 && (
            <div className="mt-4 border-t border-line pt-3 text-sm">
              <div className="mb-1 text-xs text-muted">Depends on</div>
              {d.dependencies.map((x) => (
                <Link key={x._id} href={`/tasks/${x._id}`} className="flex justify-between hover:underline">
                  <span className="truncate">{x.title}</span>
                  <Badge value={x.status} />
                </Link>
              ))}
            </div>
          )}
        </Card>
        <Card title="Agents" className="lg:col-span-2">
          {d.executions.length === 0 ? (
            <Empty>No agent has run yet.</Empty>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted">
                <tr>
                  <th className="pb-2">Agent</th>
                  <th className="pb-2">Status</th>
                  <th className="pb-2">Duration</th>
                  <th className="pb-2">Tokens in/out</th>
                  <th className="pb-2">Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {d.executions.map((e) => (
                  <tr key={e._id}>
                    <td className="py-1.5">{e.agentType}</td>
                    <td className="py-1.5">
                      <Badge value={e.status} />
                    </td>
                    <td className="py-1.5">{fmtDuration(e.usage?.durationMs)}</td>
                    <td className="py-1.5 tabular-nums">
                      {e.usage?.inputTokens ?? '—'} / {e.usage?.outputTokens ?? '—'}
                    </td>
                    <td className="py-1.5 tabular-nums">{e.usage?.costUsd != null ? `$${e.usage.costUsd.toFixed(4)}` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>

      <Card title="Instruction">
        <p className="whitespace-pre-wrap text-sm">{t.description}</p>
      </Card>

      {t.plan && (
        <Card title={`Plan · complexity ${t.plan.complexity} · risk ${t.plan.risk}`}>
          <p className="mb-3 text-sm">{t.plan.summary}</p>
          <ol className="mb-3 list-inside list-decimal space-y-1 text-sm">
            {t.plan.steps.map((s) => (
              <li key={s.id}>
                <span className="text-xs text-muted">[{s.agent}]</span> {s.title} — <span className="text-muted">{s.description}</span>
              </li>
            ))}
          </ol>
          <div className="grid gap-4 text-sm md:grid-cols-2">
            <div>
              <div className="text-xs text-muted">Acceptance criteria</div>
              <ul className="list-inside list-disc">{t.plan.acceptanceCriteria.map((a) => <li key={a}>{a}</li>)}</ul>
            </div>
            <div>
              <div className="text-xs text-muted">Expected files</div>
              <ul className="font-mono text-xs">{t.plan.expectedFiles.map((a) => <li key={a}>{a}</li>)}</ul>
            </div>
          </div>
        </Card>
      )}

      {outcome && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="Checks">
            <ul className="space-y-1 text-sm">
              {['install', 'lint', 'typecheck', 'test', 'build'].map((n) => {
                const c = lastChecks.get(n as never);
                return (
                  <li key={n} className="flex items-center justify-between">
                    <span>
                      {n} {c?.command && <span className="font-mono text-xs text-muted">({c.command})</span>}
                    </span>
                    <Badge value={c ? (c.status === 'skipped' ? 'not run' : c.status) : 'not run'} />
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 text-xs text-muted">Automatic repair attempts: {outcome.repairAttempts}</p>
            {outcome.checks
              .filter((c) => c.status === 'failed' || c.status === 'timeout')
              .slice(-1)
              .map((c) => (
                <pre key={c.name} className="mt-3 max-h-60 overflow-auto rounded bg-black/40 p-2 font-mono text-xs">
                  {c.outputTail}
                </pre>
              ))}
          </Card>
          <Card title={`Review${outcome.review ? ` · ${outcome.review.verdict}` : ''}`}>
            {!outcome.review ? (
              <Empty>Not run.</Empty>
            ) : (
              <>
                <p className="mb-2 text-sm">{outcome.review.summary}</p>
                <ul className="space-y-1 text-sm">
                  {outcome.review.findings.map((f, i) => (
                    <li key={i}>
                      <Badge value={f.severity} className={cn(f.severity === 'critical' && 'bg-red-500/20 text-red-300')} />{' '}
                      <span className="font-mono text-xs text-muted">
                        {f.file}
                        {f.line ? `:${f.line}` : ''}
                      </span>{' '}
                      {f.message}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Card>
        </div>
      )}

      <LiveLog events={events} />

      {d.report?.markdown && (
        <Card title="Final report">
          <pre className="font-mono text-xs leading-relaxed">{d.report.markdown}</pre>
        </Card>
      )}
    </div>
  );
}

function LiveLog({ events }: { events: ActivityEvent[] }) {
  const [follow, setFollow] = useState(true);
  const [hideChatter, setHideChatter] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const shown = hideChatter ? events.filter((e) => !['exec.agent_message', 'exec.tool_use'].includes(e.eventType)) : events;
  useEffect(() => {
    if (follow && ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [shown.length, follow]);
  return (
    <Card
      title="Live execution log"
      actions={
        <div className="flex gap-3 text-xs text-muted">
          <label className="flex items-center gap-1">
            <input type="checkbox" checked={hideChatter} onChange={(e) => setHideChatter(e.target.checked)} /> hide agent chatter
          </label>
          <label className="flex items-center gap-1">
            <input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} /> follow
          </label>
        </div>
      }
    >
      <div ref={ref} className="max-h-[32rem] overflow-auto rounded bg-black/40 p-3 font-mono text-xs leading-relaxed">
        {shown.length === 0 && <span className="text-muted">Waiting for events…</span>}
        {shown.map((e) => (
          <div key={e._id} className={cn(e.eventType === 'exec.error' && 'text-red-300', e.eventType === 'exec.tool_denied' && 'text-amber-300', e.eventType === 'task.status' && 'text-blue-300')}>
            <span className="text-muted">{new Date(e.timestamp).toLocaleTimeString()} </span>
            {e.agentId && <span className="text-muted">[{e.agentId}] </span>}
            <span className="text-muted">{e.eventType.replace('exec.', '')}: </span>
            <span className="whitespace-pre-wrap">{e.message}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}
