'use client';
import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import type { Project, Task } from '@/types';
import { Badge, Button, Card, Empty, ErrorText, Select } from '@/components/ui';

interface Run {
  id: number;
  name: string;
  status: string;
  conclusion: string | null;
  branch: string;
  url: string;
}

export default function GithubPage() {
  const status = useQuery({ queryKey: ['gh-status'], queryFn: () => api<{ configured: boolean }>('/github/status') });
  const projects = useQuery({ queryKey: ['projects'], queryFn: () => api<Project[]>('/projects') });
  const withRepo = (projects.data ?? []).filter((p) => p.repositoryUrl);
  const [pid, setPid] = useState('');
  const projectId = pid || withRepo[0]?._id || '';
  const enabled = Boolean(projectId && status.data?.configured);
  const branches = useQuery({ queryKey: ['gh-branches', projectId], queryFn: () => api<{ name: string; sha: string; protected: boolean }[]>(`/projects/${projectId}/github/branches`), enabled });
  const runs = useQuery({ queryKey: ['gh-runs', projectId], queryFn: () => api<Run[]>(`/projects/${projectId}/github/runs`), enabled, refetchInterval: 30_000 });
  const deployments = useQuery({ queryKey: ['gh-deploy', projectId], queryFn: () => api<{ id: number; environment: string; ref: string; createdAt: string }[]>(`/projects/${projectId}/github/deployments`), enabled });
  const prs = useQuery({ queryKey: ['tasks', 'prs', projectId], queryFn: () => api<Task[]>(`/tasks?projectId=${projectId}`), enabled: Boolean(projectId) });
  const rerun = useMutation({ mutationFn: (runId: number) => api(`/projects/${projectId}/github/runs/${runId}/rerun`, { method: 'POST' }) });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">GitHub</h1>
        <Select value={projectId} onChange={(e) => setPid(e.target.value)} className="w-64">
          {withRepo.map((p) => (
            <option key={p._id} value={p._id}>
              {p.name}
            </option>
          ))}
        </Select>
      </div>
      {status.data && !status.data.configured && (
        <p className="rounded-md bg-amber-500/10 px-3 py-2 text-sm text-amber-200">
          The GitHub API is not configured on the server. Set GITHUB_APP_ID + GITHUB_APP_PRIVATE_KEY (recommended) or GITHUB_TOKEN. Branches are still pushed by the agents; PR creation and merging need the API.
        </p>
      )}
      {withRepo.length === 0 && <Empty>No project has a GitHub repository yet.</Empty>}
      <ErrorText error={branches.error ?? runs.error ?? rerun.error} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Pull requests from tasks">
          {!prs.data?.filter((t) => t.pullRequestUrl).length ? (
            <Empty>None yet.</Empty>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {prs.data
                .filter((t) => t.pullRequestUrl)
                .map((t) => (
                  <li key={t._id} className="flex items-center justify-between gap-2 py-2">
                    <a href={t.pullRequestUrl} target="_blank" rel="noreferrer" className="truncate text-accent">
                      #{t.pullRequestNumber} {t.title}
                    </a>
                    <span className="flex gap-1">
                      <Badge value={`CI ${t.ciState}`} />
                      <Badge value={t.status} />
                    </span>
                  </li>
                ))}
            </ul>
          )}
        </Card>
        <Card title="Workflow runs">
          {!runs.data?.length ? (
            <Empty>No runs.</Empty>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {runs.data.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-2 py-2">
                  <a href={r.url} target="_blank" rel="noreferrer" className="truncate hover:underline">
                    {r.name} <span className="font-mono text-xs text-muted">{r.branch}</span>
                  </a>
                  <span className="flex items-center gap-2">
                    <Badge value={r.conclusion ?? r.status} />
                    {r.conclusion === 'failure' && (
                      <Button variant="ghost" className="px-2 py-0.5 text-xs" onClick={() => rerun.mutate(r.id)}>
                        Re-run failed
                      </Button>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Branches">
          <ul className="max-h-80 divide-y divide-line overflow-auto text-sm">
            {branches.data?.map((b) => (
              <li key={b.name} className="flex justify-between py-1.5 font-mono text-xs">
                <span>{b.name}</span>
                <span className="text-muted">
                  {b.sha.slice(0, 8)} {b.protected && '· protected'}
                </span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Deployments">
          {!deployments.data?.length ? (
            <Empty>No deployments.</Empty>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {deployments.data.map((d) => (
                <li key={d.id} className="flex justify-between py-1.5">
                  <span>{d.environment}</span>
                  <span className="font-mono text-xs text-muted">{d.ref}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
