'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import type { Approval } from '@/types';
import { Badge, Button, Card, Empty, ErrorText, fmtDate, Select } from '@/components/ui';

export default function ApprovalsPage() {
  const qc = useQueryClient();
  const [status, setStatus] = useState('pending');
  const { data = [], error } = useQuery({ queryKey: ['approvals', status], queryFn: () => api<Approval[]>(`/approvals${status ? `?status=${status}` : ''}`) });
  const decide = useMutation({
    mutationFn: ({ id, approve }: { id: string; approve: boolean }) => api(`/approvals/${id}/${approve ? 'approve' : 'reject'}`, { method: 'POST', body: {} }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['approvals'] }),
  });
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Approvals</h1>
      <ErrorText error={error ?? decide.error} />
      <Card
        title="Sensitive operations"
        actions={
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-40 py-1">
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="">All</option>
          </Select>
        }
      >
        {data.length === 0 ? (
          <Empty>Nothing here.</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {data.map((a) => {
              const task = typeof a.taskId === 'object' ? a.taskId : null;
              return (
                <li key={a._id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <div className="font-medium">{a.action.replaceAll('_', ' ')}</div>
                    <div className="text-muted">{a.reason}</div>
                    {task && (
                      <div className="text-xs">
                        <Link href={`/tasks/${task._id}`} className="hover:underline">
                          {task.title}
                        </Link>
                        {task.pullRequestUrl && (
                          <a href={task.pullRequestUrl} target="_blank" rel="noreferrer" className="ml-2 text-accent">
                            view PR
                          </a>
                        )}
                      </div>
                    )}
                    <div className="text-xs text-muted">{fmtDate(a.createdAt)}</div>
                  </div>
                  {a.status === 'pending' ? (
                    <div className="flex gap-2">
                      <Button onClick={() => decide.mutate({ id: a._id, approve: true })} disabled={decide.isPending}>
                        Approve
                      </Button>
                      <Button variant="ghost" onClick={() => decide.mutate({ id: a._id, approve: false })} disabled={decide.isPending}>
                        Reject
                      </Button>
                    </div>
                  ) : (
                    <Badge value={a.status} />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
