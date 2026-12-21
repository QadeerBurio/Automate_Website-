'use client';
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

/** Small shadcn-style primitives (hand-written; no generator dependency). */
export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export function Card({ title, actions, children, className }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-xl border border-line bg-panel', className)}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <h2 className="text-sm font-semibold">{title}</h2>
          <div className="flex gap-2">{actions}</div>
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function Button({ variant = 'primary', className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger' }) {
  return (
    <button
      {...p}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50',
        variant === 'primary' && 'bg-accent text-white hover:brightness-110',
        variant === 'ghost' && 'border border-line bg-panel-2 hover:bg-line',
        variant === 'danger' && 'bg-red-600/80 text-white hover:bg-red-600',
        className,
      )}
    />
  );
}

const field = 'w-full rounded-md border border-line bg-panel-2 px-3 py-2 text-sm outline-none focus:border-accent';
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cn(field, p.className)} />;
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={cn(field, 'min-h-28', p.className)} />;
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className={cn(field, p.className)} />;

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium text-muted">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted/80">{hint}</span>}
    </label>
  );
}

const STATUS_COLORS: Record<string, string> = {
  COMPLETED: 'bg-emerald-500/15 text-emerald-300',
  passed: 'bg-emerald-500/15 text-emerald-300',
  succeeded: 'bg-emerald-500/15 text-emerald-300',
  pass: 'bg-emerald-500/15 text-emerald-300',
  online: 'bg-emerald-500/15 text-emerald-300',
  approved: 'bg-emerald-500/15 text-emerald-300',
  FAILED: 'bg-red-500/15 text-red-300',
  failed: 'bg-red-500/15 text-red-300',
  fail: 'bg-red-500/15 text-red-300',
  timeout: 'bg-red-500/15 text-red-300',
  rejected: 'bg-red-500/15 text-red-300',
  CANCELLED: 'bg-zinc-500/15 text-zinc-300',
  NEEDS_ATTENTION: 'bg-amber-500/15 text-amber-300',
  WAITING_FOR_APPROVAL: 'bg-amber-500/15 text-amber-300',
  pending: 'bg-amber-500/15 text-amber-300',
  PAUSED: 'bg-zinc-500/15 text-zinc-300',
  offline: 'bg-zinc-500/15 text-zinc-300',
  skipped: 'bg-zinc-500/15 text-zinc-300',
};

export function Badge({ value, className }: { value: string; className?: string }) {
  return <span className={cn('inline-block rounded px-2 py-0.5 text-xs font-medium', STATUS_COLORS[value] ?? 'bg-accent/15 text-blue-200', className)}>{value.replaceAll('_', ' ')}</span>;
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="rounded-xl border border-line bg-panel p-4">
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted">{hint}</div>}
    </div>
  );
}

export function ErrorText({ error }: { error: unknown }) {
  if (!error) return null;
  return <p className="rounded-md bg-red-500/10 px-3 py-2 text-sm text-red-300">{error instanceof Error ? error.message : String(error)}</p>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-muted">{children}</p>;
}

export const fmtDate = (d?: string | Date | null) => (d ? new Date(d).toLocaleString() : '—');
export const fmtDuration = (ms?: number) => (ms == null ? '—' : ms < 60_000 ? `${Math.round(ms / 1000)}s` : `${Math.floor(ms / 60_000)}m ${Math.round((ms % 60_000) / 1000)}s`);
