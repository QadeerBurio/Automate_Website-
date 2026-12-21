'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import type { Project } from '@/types';
import { Badge, Button, Card, Empty, ErrorText, fmtDate } from '@/components/ui';
import { ProjectForm } from '@/components/projects/ProjectForm';

export default function ProjectsPage() {
  const qc = useQueryClient();
  const [creating, setCreating] = useState(false);
  const { data = [], error } = useQuery({ queryKey: ['projects'], queryFn: () => api<Project[]>('/projects') });
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Projects</h1>
        <Button onClick={() => setCreating(!creating)}>{creating ? 'Close' : 'Add project'}</Button>
      </div>
      <ErrorText error={error} />
      {creating && (
        <Card title="New project">
          <ProjectForm
            submitLabel="Create project"
            onSubmit={async (body) => {
              await api('/projects', { body });
              setCreating(false);
              await qc.invalidateQueries({ queryKey: ['projects'] });
            }}
          />
        </Card>
      )}
      <Card>
        {data.length === 0 ? (
          <Empty>No projects yet. Add one to start assigning tasks.</Empty>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted">
              <tr>
                <th className="pb-2">Name</th>
                <th className="pb-2">Repository</th>
                <th className="pb-2">Mode</th>
                <th className="pb-2">Branch</th>
                <th className="pb-2">Merge</th>
                <th className="pb-2">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.map((p) => (
                <tr key={p._id}>
                  <td className="py-2">
                    <Link href={`/projects/${p._id}`} className="font-medium hover:underline">
                      {p.name}
                    </Link>
                  </td>
                  <td className="py-2 text-muted">{p.repositoryUrl?.replace('https://github.com/', '') || '—'}</td>
                  <td className="py-2">
                    <Badge value={p.executionMode} />
                  </td>
                  <td className="py-2 font-mono text-xs">{p.defaultBranch}</td>
                  <td className="py-2 text-muted">{p.configuration?.mergeMode ?? 'manual'}</td>
                  <td className="py-2 text-muted">{fmtDate(p.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
