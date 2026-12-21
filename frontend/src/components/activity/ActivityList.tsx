'use client';
import Link from 'next/link';
import type { ActivityEvent } from '@/hooks/useRealtime';
import { Empty, fmtDate } from '@/components/ui';

export function ActivityList({ events }: { events: ActivityEvent[] }) {
  if (!events.length) return <Empty>No activity yet.</Empty>;
  return (
    <ul className="divide-y divide-line text-sm">
      {events.map((e) => (
        <li key={e._id} className="flex gap-3 py-2">
          <span className="w-40 shrink-0 text-xs text-muted">{fmtDate(e.timestamp)}</span>
          <span className="w-40 shrink-0 truncate font-mono text-xs text-muted">{e.eventType}</span>
          <span className="min-w-0 flex-1 truncate">
            {e.taskId ? (
              <Link href={`/tasks/${e.taskId}`} className="hover:underline">
                {e.message}
              </Link>
            ) : (
              e.message
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
