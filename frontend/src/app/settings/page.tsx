'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, useAuth } from '@/services/api';
import type { Machine } from '@/types';
import { Badge, Button, Card, Empty, ErrorText, Field, fmtDate, Input, Select } from '@/components/ui';

export default function SettingsPage() {
  const user = useAuth((s) => s.user);
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Settings</h1>
      <Machines />
      {user?.role === 'admin' && <Users />}
    </div>
  );
}

function Machines() {
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const machines = useQuery({ queryKey: ['machines'], queryFn: () => api<Machine[]>('/machines') });
  const create = useMutation({
    mutationFn: () => api<{ token: string }>('/machines', { body: { name } }),
    onSuccess: (r) => {
      setToken(r.token);
      setName('');
      void qc.invalidateQueries({ queryKey: ['machines'] });
    },
  });
  const revoke = useMutation({ mutationFn: (id: string) => api(`/machines/${id}`, { method: 'DELETE' }), onSuccess: () => qc.invalidateQueries({ queryKey: ['machines'] }) });
  return (
    <Card title="Local machines">
      <p className="mb-3 text-sm text-muted">Register each PC that runs the local agent. The token is shown once; put it in the agent&apos;s DEVOS_MACHINE_TOKEN.</p>
      <div className="mb-4 flex gap-2">
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Machine name, e.g. office-pc" className="max-w-xs" />
        <Button disabled={!name || create.isPending} onClick={() => create.mutate()}>
          Register machine
        </Button>
      </div>
      {token && (
        <div className="mb-4 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
          <div className="mb-1 font-medium">Copy this token now — it will not be shown again:</div>
          <code className="block break-all font-mono text-xs">{token}</code>
        </div>
      )}
      <ErrorText error={create.error ?? revoke.error ?? machines.error} />
      {!machines.data?.length ? (
        <Empty>No machines registered.</Empty>
      ) : (
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted">
            <tr>
              <th className="pb-2">Name</th>
              <th className="pb-2">Status</th>
              <th className="pb-2">Platform</th>
              <th className="pb-2">Allowed roots</th>
              <th className="pb-2">Last seen</th>
              <th />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {machines.data.map((m) => (
              <tr key={m._id}>
                <td className="py-2">{m.name}</td>
                <td className="py-2">
                  <Badge value={m.status} />
                </td>
                <td className="py-2 text-muted">
                  {m.platform ?? '—'}
                  {m.agentVersion && <span className="ml-1 font-mono text-xs">v{m.agentVersion}</span>}
                  {m.updateAvailable && <Badge value={`update ${m.latestAgentVersion}`} className="ml-1" />}
                </td>
                <td className="py-2 font-mono text-xs">{m.allowedRoots.join('; ') || '—'}</td>
                <td className="py-2 text-muted">{fmtDate(m.lastSeenAt)}</td>
                <td className="py-2 text-right">
                  <Button variant="ghost" className="text-xs" onClick={() => confirm(`Revoke ${m.name}?`) && revoke.mutate(m._id)}>
                    Revoke
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}

function Users() {
  const qc = useQueryClient();
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'developer' });
  const users = useQuery({ queryKey: ['users'], queryFn: () => api<{ id: string; name: string; email: string; role: string }[]>('/users') });
  const create = useMutation({
    mutationFn: () => api('/users', { body: f }),
    onSuccess: () => {
      setF({ name: '', email: '', password: '', role: 'developer' });
      void qc.invalidateQueries({ queryKey: ['users'] });
    },
  });
  return (
    <Card title="Users">
      <ul className="mb-4 divide-y divide-line text-sm">
        {users.data?.map((u) => (
          <li key={u.id} className="flex justify-between py-1.5">
            <span>
              {u.name} <span className="text-muted">{u.email}</span>
            </span>
            <Badge value={u.role} />
          </li>
        ))}
      </ul>
      <div className="grid gap-2 md:grid-cols-5">
        <Field label="Name">
          <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </Field>
        <Field label="Email">
          <Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        </Field>
        <Field label="Password (12+)">
          <Input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete="new-password" />
        </Field>
        <Field label="Role">
          <Select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
            <option value="developer">developer</option>
            <option value="viewer">viewer</option>
            <option value="admin">admin</option>
          </Select>
        </Field>
        <div className="flex items-end">
          <Button disabled={create.isPending} onClick={() => create.mutate()}>
            Add user
          </Button>
        </div>
      </div>
      <ErrorText error={create.error} />
    </Card>
  );
}
