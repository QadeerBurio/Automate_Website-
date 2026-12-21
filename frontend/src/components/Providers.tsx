'use client';
import { useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { usePathname } from 'next/navigation';
import { Shell } from './Shell';

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 10_000, retry: 1, refetchOnWindowFocus: false } } }));
  const path = usePathname();
  return <QueryClientProvider client={client}>{path === '/login' ? children : <Shell>{children}</Shell>}</QueryClientProvider>;
}
