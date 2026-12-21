'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, useAuth } from '@/services/api';
import { useLive, useRealtime } from '@/hooks/useRealtime';
import { cn, fmtDate } from './ui';

const NAV = [
  ['/dashboard', 'Overview'],
  ['/projects', 'Projects'],
  ['/tasks', 'Tasks'],
  ['/agents', 'Live agents'],
  ['/approvals', 'Approvals'],
  ['/monitoring', 'Activity logs'],
  ['/github', 'GitHub'],
  ['/reports', 'Reports'],
  ['/settings', 'Settings'],
] as const;

interface Note {
  _id: string;
  title: string;
  message: string;
  level: string;
  read: boolean;
  createdAt: string;
  taskId?: string;
}

export function Shell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const { token, user, logout } = useAuth();
  const [hydrated, setHydrated] = useState(false);
  const connected = useLive((s) => s.connected);
  useRealtime();

  useEffect(() => setHydrated(true), []);
  useEffect(() => {
    if (hydrated && !token) router.replace('/login');
  }, [hydrated, token, router]);

  if (!hydrated || !token) return null;
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 flex h-screen w-56 shrink-0 flex-col border-r border-line bg-panel">
        <div className="px-4 py-4">
          <div className="text-sm font-bold tracking-wide">Autonomous DevOS</div>
          <div className="mt-1 flex items-center gap-1.5 text-xs text-muted">
            <span className={cn('h-2 w-2 rounded-full', connected ? 'bg-emerald-400' : 'bg-zinc-500')} />
            {connected ? 'live' : 'offline'}
          </div>
        </div>
        <nav className="flex-1 space-y-0.5 px-2">
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} className={cn('block rounded-md px-3 py-2 text-sm', path.startsWith(href) ? 'bg-panel-2 text-text' : 'text-muted hover:bg-panel-2 hover:text-text')}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-line p-3 text-xs text-muted">
          <div className="truncate">{user?.email}</div>
          <div className="mt-1 flex justify-between">
            <span>{user?.role}</span>
            <button className="hover:text-text" onClick={() => logout()}>
              Sign out
            </button>
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1">
        <div className="flex justify-end border-b border-line px-6 py-2">
          <Notifications />
        </div>
        <div className="mx-auto max-w-7xl p-6">{children}</div>
      </main>
    </div>
  );
}

function Notifications() {
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();
  const { data = [] } = useQuery({ queryKey: ['notifications'], queryFn: () => api<Note[]>('/notifications') });
  const readAll = useMutation({ mutationFn: () => api('/notifications/read-all', { method: 'POST' }), onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }) });
  const unread = data.filter((n) => !n.read).length;
  return (
    <div className="relative">
      <button
        className="rounded-md border border-line px-3 py-1 text-sm hover:bg-panel-2"
        onClick={() => {
          setOpen(!open);
          if (typeof Notification !== 'undefined' && Notification.permission === 'default') void Notification.requestPermission();
        }}
      >
        Notifications {unread > 0 && <span className="ml-1 rounded bg-accent px-1.5 text-xs text-white">{unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-2 max-h-[70vh] w-96 overflow-auto rounded-xl border border-line bg-panel shadow-xl">
          <div className="flex justify-between border-b border-line px-3 py-2 text-xs">
            <span className="text-muted">Recent</span>
            <button className="text-accent" onClick={() => readAll.mutate()}>
              Mark all read
            </button>
          </div>
          {data.length === 0 && <p className="p-4 text-sm text-muted">Nothing yet.</p>}
          {data.map((n) => (
            <Link key={n._id} href={n.taskId ? `/tasks/${n.taskId}` : '#'} className={cn('block border-b border-line px-3 py-2 hover:bg-panel-2', !n.read && 'bg-panel-2/60')} onClick={() => setOpen(false)}>
              <div className={cn('text-sm font-medium', n.level === 'error' && 'text-red-300', n.level === 'warning' && 'text-amber-300', n.level === 'success' && 'text-emerald-300')}>{n.title}</div>
              <div className="truncate text-xs text-muted">{n.message}</div>
              <div className="text-[10px] text-muted">{fmtDate(n.createdAt)}</div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
