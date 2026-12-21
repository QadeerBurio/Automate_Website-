'use client';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '@/services/api';
import { Badge, Card, Empty, ErrorText, Stat } from '@/components/ui';
import type { ActivityEvent } from '@/hooks/useRealtime';
import { ActivityList } from '@/components/activity/ActivityList';

interface Overview {
  projects: number;
  activeProjects: number;
  runningAgents: number;
  completedTasks: number;
  failedTasks: number;
  pendingApprovals: number;
  pullRequests: number;
  successRate: number | null;
  statusCounts: Record<string, number>;
  daily: { _id: string; runs: number; succeeded: number; failed: number; cost: number }[];
  recent: ActivityEvent[];
}

export default function DashboardPage() {
  const { data, error } = useQuery({ queryKey: ['overview'], queryFn: () => api<Overview>('/dashboard/overview'), refetchInterval: 30_000 });
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Overview</h1>
      <ErrorText error={error} />
      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
            <Stat label="Projects" value={data.projects} />
            <Stat label="Active projects" value={data.activeProjects} />
            <Stat label="Running agents" value={data.runningAgents} />
            <Stat label="Completed tasks" value={data.completedTasks} />
            <Stat label="Failed / attention" value={data.failedTasks} />
            <Stat label="Pending approvals" value={<Link href="/approvals">{data.pendingApprovals}</Link>} />
            <Stat label="Pull requests" value={data.pullRequests} />
            <Stat label="Success rate" value={data.successRate == null ? '—' : `${Math.round(data.successRate * 100)}%`} hint="completed vs failed" />
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            <Card title="Agent runs per day (14 days)" className="lg:col-span-2">
              {data.daily.length === 0 ? (
                <Empty>No agent runs yet.</Empty>
              ) : (
                <div className="h-64" role="img" aria-label="Agent runs per day, succeeded and failed">
                  <ResponsiveContainer>
                    <BarChart data={data.daily}>
                      <CartesianGrid stroke="#252a36" vertical={false} />
                      <XAxis dataKey="_id" stroke="#8a93a6" fontSize={11} tickLine={false} />
                      <YAxis stroke="#8a93a6" fontSize={11} allowDecimals={false} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={{ background: '#12151c', border: '1px solid #252a36', fontSize: 12 }} cursor={{ fill: '#ffffff08' }} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="succeeded" name="Succeeded" stackId="a" fill="#4f9d7e" />
                      <Bar dataKey="failed" name="Failed" stackId="a" fill="#c4626a" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>
            <Card title="Tasks by status">
              {Object.keys(data.statusCounts).length === 0 ? (
                <Empty>No tasks yet.</Empty>
              ) : (
                <ul className="space-y-2">
                  {Object.entries(data.statusCounts).map(([s, n]) => (
                    <li key={s} className="flex items-center justify-between">
                      <Badge value={s} />
                      <span className="tabular-nums">{n}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
          <Card title="Recent activity" actions={<Link className="text-xs text-accent" href="/monitoring">All logs</Link>}>
            <ActivityList events={data.recent} />
          </Card>
        </>
      )}
    </div>
  );
}

