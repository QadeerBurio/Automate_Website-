'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, useAuth, type SessionUser } from '@/services/api';
import { Button, ErrorText, Field, Input } from '@/components/ui';

export default function LoginPage() {
  const router = useRouter();
  const setSession = useAuth((s) => s.setSession);
  const [initialised, setInitialised] = useState<boolean | null>(null);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ initialised: boolean }>('/auth/status').then((r) => setInitialised(r.initialised), setError);
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ token: string; user: SessionUser }>(initialised ? '/auth/login' : '/auth/bootstrap', {
        body: initialised ? { email: form.email, password: form.password } : form,
      });
      setSession(res.token, res.user);
      router.replace('/dashboard');
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-xl border border-line bg-panel p-6">
        <div>
          <h1 className="text-lg font-semibold">Autonomous DevOS</h1>
          <p className="text-sm text-muted">{initialised === false ? 'Create the first administrator account.' : 'Sign in to continue.'}</p>
        </div>
        {initialised === false && (
          <Field label="Name">
            <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
        )}
        <Field label="Email">
          <Input type="email" required autoComplete="username" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        <Field label="Password" hint={initialised === false ? 'At least 12 characters.' : undefined}>
          <Input type="password" required autoComplete={initialised ? 'current-password' : 'new-password'} minLength={initialised ? 1 : 12} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        <ErrorText error={error} />
        <Button type="submit" className="w-full justify-center" disabled={busy || initialised === null}>
          {initialised === false ? 'Create admin' : 'Sign in'}
        </Button>
      </form>
    </div>
  );
}
