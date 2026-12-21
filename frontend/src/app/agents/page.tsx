'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import { useLive } from '@/hooks/useRealtime';
import type { Execution } from '@/types';
import { Badge, Card, Empty, ErrorText, fmtDate, fmtDuration } from '@/components/ui';

interface AgentsResponse {
  agents: { _id: string; name: string; type: string; provider: string; model?: string; status: string; capabilities: string[] }[];
  running: (Execution & { taskId: { _id: string; title: string; status: string; branchName?: string; projectId?: { name: string } } })[];
}

export default function AgentsPage() {
  const { data, error } = useQuery({ queryKey: ['agents'], queryFn: () => api<AgentsResponse>('/agents'), refetchInterval: 10_000 });
  const recent = useQuery({ queryKey: ['executions'], queryFn: () => api<Execution[]>('/executions'), refetchInterval: 20_000 });
  const live = useLive((s) => s.events);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Live agent monitoring</h1>
      <ErrorText error={error} />
      <Card title={`Running now (${data?.running.length ?? 0})`}>
        {!data?.running.length ? (
          <Empty>No agent is running.</Empty>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {data.running.map((e) => {
              const last = live.find((x) => x.taskId === e.taskId?._id && x.agentId === e.agentType);
              return (
                <div key={e._id} className="rounded-lg border border-line bg-panel-2 p-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{e.agentType} agent</span>
                    <Badge value={e.taskId?.status ?? 'running'} />
                  </div>
                  <Link href={`/tasks/${e.taskId?._id}`} className="mt-1 block truncate hover:underline">
                    {e.taskId?.title}
                  </Link>
                  <dl className="mt-2 grid grid-cols-2 gap-1 text-xs text-muted">
                    <dt>Project</dt>
                    <dd className="text-text">{e.taskId?.projectId?.name}</dd>
                    <dt>Executor</dt>
                    <dd className="truncate text-text">{e.executor}</dd>
                    <dt>Workspace / branch</dt>
                    <dd className="truncate font-mono text-text">{e.taskId?.branchName}</dd>
                    <dt>Started</dt>
                    <dd className="text-text">{fmtDate(e.startedAt)}</dd>
                    <dt>Duration</dt>
                    <dd className="text-text">{fmtDuration(now - +new Date(e.startedAt))}</dd>
                  </dl>
                  <div className="mt-2 truncate rounded bg-black/40 px-2 py-1 font-mono text-xs">{last?.message ?? e.logs.at(-1) ?? 'starting…'}</div>
                  <details className="mt-2 text-xs">
                    <summary className="cursor-pointer text-muted">Tool history ({e.logs.length})</summary>
                    <pre className="mt-1 max-h-48 overflow-auto font-mono">{e.logs.slice(-50).join('\n')}</pre>
                  </details>
                </div>
              );
            })}
          </div>
        )}
      </Card>
      <Card title="Recent executions">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted">
            <tr>
              <th className="pb-2">Agent</th>
              <th className="pb-2">Task</th>
              <th className="pb-2">Status</th>
              <th className="pb-2">Started</th>
              <th className="pb-2">Duration</th>
              <th className="pb-2">Tokens</th>
              <th className="pb-2">Est. cost</th>
              <th className="pb-2">Error</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {recent.data?.map((e) => (
              <tr key={e._id}>
                <td className="py-1.5">{e.agentType}</td>
                <td className="max-w-xs truncate py-1.5">
                  {typeof e.taskId === 'object' && (
                    <Link href={`/tasks/${e.taskId._id}`} className="hover:underline">
                      {e.taskId.title}
                    </Link>
                  )}
                </td>
                <td className="py-1.5">
                  <Badge value={e.status} />
                </td>
                <td className="py-1.5 text-muted">{fmtDate(e.startedAt)}</td>
                <td className="py-1.5">{fmtDuration(e.usage?.durationMs)}</td>
                <td className="py-1.5 tabular-nums">{(e.usage?.inputTokens ?? 0) + (e.usage?.outputTokens ?? 0) || '—'}</td>
                <td className="py-1.5 tabular-nums">{e.usage?.costUsd != null ? `$${e.usage.costUsd.toFixed(4)}` : '—'}</td>
                <td className="max-w-xs truncate py-1.5 text-red-300">{e.error}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Card title="Agent catalogue">
        <div className="grid gap-3 md:grid-cols-3">
          {data?.agents.map((a) => (
            <div key={a._id} className="rounded-lg border border-line p-3 text-sm">
              <div className="font-medium">{a.name}</div>
              <div className="text-xs text-muted">
                {a.provider}
                {a.model ? ` · ${a.model}` : ''}
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {a.capabilities.map((c) => (
                  <span key={c} className="rounded bg-panel-2 px-1.5 py-0.5 text-xs">
                    {c}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
