'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import type { Report } from '@/types';
import { Badge, Card, Empty, ErrorText, fmtDate, fmtDuration, Select, Stat } from '@/components/ui';

interface Summary {
  period: { days: number };
  tasksCompleted: number;
  tasksFailed: number;
  filesModified: number;
  bugsDetected: number;
  repairsSucceeded: number;
  testsPassed: number;
  testsFailed: number;
  commits: number;
  pullRequests: number;
  merged: number;
  usage: { inputTokens: number; outputTokens: number; costUsd: number; durationMs: number };
  agentPerformance: { _id: string; runs: number; succeeded: number; avgDurationMs: number; inputTokens: number; outputTokens: number; costUsd: number }[];
}

export default function ReportsPage() {
  const [period, setPeriod] = useState('day');
  const summary = useQuery({ queryKey: ['summary', period], queryFn: () => api<Summary>(`/reports/summary?period=${period}`) });
  const reports = useQuery({ queryKey: ['reports'], queryFn: () => api<Report[]>('/reports') });
  const s = summary.data;
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Reports</h1>
        <Select value={period} onChange={(e) => setPeriod(e.target.value)} className="w-40">
          <option value="day">Daily</option>
          <option value="week">Weekly</option>
          <option value="month">Monthly</option>
        </Select>
      </div>
      <ErrorText error={summary.error ?? reports.error} />
      {s && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
            <Stat label="Tasks completed" value={s.tasksCompleted} />
            <Stat label="Tasks failed / attention" value={s.tasksFailed} />
            <Stat label="Files modified" value={s.filesModified} />
            <Stat label="Review findings" value={s.bugsDetected} />
            <Stat label="Auto-repairs that succeeded" value={s.repairsSucceeded} />
            <Stat label="Checks passed / failed" value={`${s.testsPassed} / ${s.testsFailed}`} />
            <Stat label="Pushes" value={s.commits} />
            <Stat label="Pull requests" value={s.pullRequests} />
            <Stat label="Merged" value={s.merged} />
            <Stat label="Tokens in / out" value={`${(s.usage.inputTokens / 1000).toFixed(1)}k / ${(s.usage.outputTokens / 1000).toFixed(1)}k`} />
            <Stat label="Estimated cost" value={`$${s.usage.costUsd.toFixed(2)}`} hint="as reported by Claude Code" />
            <Stat label="Agent time" value={fmtDuration(s.usage.durationMs)} />
          </div>
          <Card title="Agent performance">
            {s.agentPerformance.length === 0 ? (
              <Empty>No runs in this period.</Empty>
            ) : (
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-muted">
                  <tr>
                    <th className="pb-2">Agent</th>
                    <th className="pb-2">Runs</th>
                    <th className="pb-2">Success</th>
                    <th className="pb-2">Avg duration</th>
                    <th className="pb-2">Tokens</th>
                    <th className="pb-2">Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {s.agentPerformance.map((a) => (
                    <tr key={a._id}>
                      <td className="py-1.5">{a._id}</td>
                      <td className="py-1.5 tabular-nums">{a.runs}</td>
                      <td className="py-1.5 tabular-nums">{a.runs ? Math.round((a.succeeded / a.runs) * 100) : 0}%</td>
                      <td className="py-1.5">{fmtDuration(a.avgDurationMs)}</td>
                      <td className="py-1.5 tabular-nums">{a.inputTokens + a.outputTokens}</td>
                      <td className="py-1.5 tabular-nums">${a.costUsd.toFixed(4)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        </>
      )}
      <Card title="Task reports">
        {!reports.data?.length ? (
          <Empty>No reports yet.</Empty>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {reports.data.map((r) => (
              <li key={r._id} className="flex items-center justify-between gap-3 py-2">
                <Link href={`/tasks/${r.taskId}`} className="min-w-0 truncate hover:underline">
                  {r.summary}
                </Link>
                <span className="flex shrink-0 items-center gap-3 text-xs text-muted">
                  {r.changedFiles.length} files · ${r.usage?.costUsd?.toFixed(3) ?? '0'} · {fmtDate(r.generatedAt)}
                  <Badge value={r.status} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
