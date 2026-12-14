'use client';

import * as React from 'react';
import { getApiBaseUrl } from './api/config';
import { getAuthToken } from './api/interceptors';

export interface AdminRealtimeEvent {
  entity: string;
  action: 'created' | 'updated' | 'deleted' | 'reordered' | 'bulk';
  id?: string;
  slug?: string;
  updatedAt: string;
  actorId?: string;
  meta?: Record<string, any>;
}

type Listener = (event: AdminRealtimeEvent) => void;

interface RealtimeContextValue {
  isConnected: boolean;
  lastEvent: AdminRealtimeEvent | null;
  subscribe: (entities: string[], listener: Listener) => () => void;
}

const RealtimeContext = React.createContext<RealtimeContextValue>({
  isConnected: false,
  lastEvent: null,
  subscribe: () => () => {},
});

export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const [isConnected, setIsConnected] = React.useState(false);
  const [lastEvent, setLastEvent] = React.useState<AdminRealtimeEvent | null>(null);
  const subscribersRef = React.useRef<Set<{ entities: Set<string>; listener: Listener }>>(new Set());

  const subscribe = React.useCallback((entities: string[], listener: Listener) => {
    const entry = {
      entities: new Set(entities),
      listener,
    };
    subscribersRef.current.add(entry);
    return () => {
      subscribersRef.current.delete(entry);
    };
  }, []);

  React.useEffect(() => {
    if (typeof window === 'undefined' || typeof EventSource === 'undefined') return;

    let es: EventSource | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let disposed = false;
    let attempt = 0;

    const connect = () => {
      if (disposed) return;
      const token = getAuthToken();
      if (!token) return;

      const streamUrl = `${getApiBaseUrl()}/events/stream?token=${encodeURIComponent(token)}`;
      es = new EventSource(streamUrl);

      es.onopen = () => {
        attempt = 0;
        setIsConnected(true);
      };

      const handlePayload = (raw: string) => {
        try {
          const parsed = JSON.parse(raw) as AdminRealtimeEvent & { type?: string };
          if (!parsed || parsed.type === 'ping' || !parsed.entity) return;

          setLastEvent(parsed);
          subscribersRef.current.forEach((sub) => {
            if (sub.entities.size === 0 || sub.entities.has('*') || sub.entities.has(parsed.entity)) {
              try {
                sub.listener(parsed);
              } catch {
                // Ignore subscriber callback errors
              }
            }
          });
        } catch {
          // Ignore malformed event payloads
        }
      };

      es.addEventListener('admin-update', (ev: MessageEvent) => handlePayload(ev.data));
      es.onmessage = (ev: MessageEvent) => handlePayload(ev.data);

      es.onerror = () => {
        setIsConnected(false);
        if (es) {
          es.close();
          es = null;
        }
        if (!disposed) {
          attempt = Math.min(attempt + 1, 5);
          const delay = Math.min(1500 * Math.pow(1.5, attempt - 1), 15000);
          reconnectTimer = setTimeout(connect, delay);
        }
      };
    };

    connect();

    return () => {
      disposed = true;
      setIsConnected(false);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (es) es.close();
    };
  }, []);

  const value = React.useMemo(
    () => ({ isConnected, lastEvent, subscribe }),
    [isConnected, lastEvent, subscribe],
  );

  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
}

export function useRealtime() {
  return React.useContext(RealtimeContext);
}

export function useRealtimeEvent(
  entities: string | string[],
  callback: (event: AdminRealtimeEvent) => void,
) {
  const { subscribe } = useRealtime();
  const callbackRef = React.useRef(callback);
  React.useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  const entitiesKey = Array.isArray(entities) ? entities.join(',') : entities;

  React.useEffect(() => {
    const list = entitiesKey.split(',').map((s) => s.trim()).filter(Boolean);
    return subscribe(list, (ev) => callbackRef.current(ev));
  }, [entitiesKey, subscribe]);
}
