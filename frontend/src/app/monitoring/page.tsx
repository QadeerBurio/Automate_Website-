'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import type { ActivityEvent } from '@/hooks/useRealtime';
import type { Project } from '@/types';
import { ActivityList } from '@/components/activity/ActivityList';
import { Card, ErrorText, Field, Input, Select } from '@/components/ui';

const EVENT_TYPES = [
  'task.created',
  'task.status',
  'exec.agent_started',
  'exec.agent_finished',
  'exec.tool_use',
  'exec.tool_denied',
  'exec.command',
  'exec.check',
  'exec.git',
  'exec.error',
  'approval.decided',
  'github.pr',
  'github.merge',
  'auth.login',
];

export default function MonitoringPage() {
  const [f, setF] = useState({ projectId: '', taskId: '', agentId: '', eventType: '', from: '', to: '' });
  const projects = useQuery({ queryKey: ['projects'], queryFn: () => api<Project[]>('/projects') });
  const qs = new URLSearchParams(Object.fromEntries(Object.entries(f).filter(([, v]) => v))).toString();
  const { data = [], error } = useQuery({ queryKey: ['activity', qs], queryFn: () => api<ActivityEvent[]>(`/activity?${qs}&limit=500`), refetchInterval: 10_000 });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Activity &amp; audit log</h1>
      <Card title="Filters">
        <div className="grid gap-3 md:grid-cols-6">
          <Field label="Project">
            <Select value={f.projectId} onChange={set('projectId')}>
              <option value="">All</option>
              {projects.data?.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Task id">
            <Input value={f.taskId} onChange={set('taskId')} />
          </Field>
          <Field label="Agent">
            <Select value={f.agentId} onChange={set('agentId')}>
              <option value="">All</option>
              {['planning', 'coding', 'debugging', 'testing', 'reviewing', 'documentation'].map((a) => (
                <option key={a}>{a}</option>
              ))}
            </Select>
          </Field>
          <Field label="Event">
            <Select value={f.eventType} onChange={set('eventType')}>
              <option value="">All</option>
              {EVENT_TYPES.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </Select>
          </Field>
          <Field label="From">
            <Input type="datetime-local" value={f.from} onChange={set('from')} />
          </Field>
          <Field label="To">
            <Input type="datetime-local" value={f.to} onChange={set('to')} />
          </Field>
        </div>
      </Card>
      <ErrorText error={error} />
      <Card title={`${data.length} events`}>
        <ActivityList events={data} />
      </Card>
    </div>
  );
}
