'use client';
import { useEffect } from 'react';
import { io, type Socket } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';
import { create } from 'zustand';
import { SOCKET_EVENTS } from '@devos/shared';
import { API_URL, useAuth } from '@/services/api';

export interface ActivityEvent {
  _id: string;
  projectId?: string;
  taskId?: string;
  agentId?: string;
  eventType: string;
  message: string;
  metadata?: Record<string, unknown>;
  timestamp: string;
}

interface LiveState {
  connected: boolean;
  events: ActivityEvent[];
  push: (e: ActivityEvent) => void;
  setConnected: (c: boolean) => void;
}

/** Last 1000 live events, shared by every page. */
export const useLive = create<LiveState>((set) => ({
  connected: false,
  events: [],
  push: (e) => set((s) => ({ events: [e, ...s.events].slice(0, 1000) })),
  setConnected: (connected) => set({ connected }),
}));

let socket: Socket | null = null;

/** One socket per tab; keeps React Query caches fresh from server pushes. */
export function useRealtime(): void {
  const token = useAuth((s) => s.token);
  const qc = useQueryClient();
  useEffect(() => {
    if (!token) return;
    socket = io(`${API_URL}/dashboard`, { auth: { token }, transports: ['websocket'] });
    const live = useLive.getState();
    socket.on('connect', () => live.setConnected(true));
    socket.on('disconnect', () => live.setConnected(false));
    socket.on(SOCKET_EVENTS.activity, (e: ActivityEvent) => {
      live.push(e);
      if (e.eventType.startsWith('exec.agent') || e.eventType === 'task.status') void qc.invalidateQueries({ queryKey: ['agents'] });
    });
    socket.on(SOCKET_EVENTS.taskUpdated, (t: { _id: string }) => {
      void qc.invalidateQueries({ queryKey: ['tasks'] });
      void qc.invalidateQueries({ queryKey: ['task', t._id] });
      void qc.invalidateQueries({ queryKey: ['overview'] });
      void qc.invalidateQueries({ queryKey: ['approvals'] });
    });
    socket.on(SOCKET_EVENTS.machineUpdated, () => void qc.invalidateQueries({ queryKey: ['machines'] }));
    socket.on(SOCKET_EVENTS.notification, (n: { title: string; message: string }) => {
      void qc.invalidateQueries({ queryKey: ['notifications'] });
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.hidden) {
        new Notification(n.title, { body: n.message });
      }
    });
    return () => {
      socket?.close();
      socket = null;
    };
  }, [token, qc]);
}
