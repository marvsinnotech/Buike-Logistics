export interface RealtimeSyncEvent {
  scope: 'public' | 'customer' | 'admin';
  table: string;
  appointmentDate?: string | null;
  timestamp: number;
}

export function subscribePublicRealtime(
  onSync: (event: RealtimeSyncEvent) => void
): () => void {
  if (typeof window === 'undefined' || typeof EventSource === 'undefined') {
    return () => {};
  }

  let closed = false;
  let hasConnectedOnce = false;
  let source: EventSource | null = null;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;

  const scheduleSync = (event: RealtimeSyncEvent) => {
    if (closed) return;
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      if (!closed) onSync(event);
    }, 150);
  };

  source = new EventSource('/api/realtime/public');

  source.addEventListener('connected', () => {
    if (hasConnectedOnce) {
      scheduleSync({
        scope: 'public',
        table: 'reconnect',
        timestamp: Date.now(),
      });
    }
    hasConnectedOnce = true;
  });

  source.addEventListener('sync', (rawEvent) => {
    try {
      const parsed = JSON.parse((rawEvent as MessageEvent).data) as RealtimeSyncEvent;
      scheduleSync(parsed);
    } catch {
      // Ignore malformed SSE frame
    }
  });

  return () => {
    closed = true;
    if (debounceTimer) clearTimeout(debounceTimer);
    source?.close();
  };
}

export function subscribeAuthenticatedRealtime(
  endpoint: '/api/realtime/customer' | '/api/realtime/admin',
  accessToken: string,
  onSync: (event: RealtimeSyncEvent) => void
): () => void {
  if (typeof window === 'undefined' || !accessToken) {
    return () => {};
  }

  const scope: 'customer' | 'admin' =
    endpoint === '/api/realtime/admin' ? 'admin' : 'customer';

  let closed = false;
  let hasConnectedOnce = false;
  let retryCount = 0;
  let controller: AbortController | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;

  const scheduleSync = (event: RealtimeSyncEvent) => {
    if (closed) return;
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      if (!closed) onSync(event);
    }, 150);
  };

  const connect = async () => {
    if (closed) return;
    controller = new AbortController();

    try {
      const response = await fetch(endpoint, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'text/event-stream',
        },
        signal: controller.signal,
      });

      if (response.status === 401 || response.status === 403) {
        return;
      }

      if (!response.ok || !response.body) {
        throw new Error(`Stream connection failed (${response.status})`);
      }

      retryCount = 0;
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (!closed) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');

        let boundaryIndex = buffer.indexOf('\n\n');
        while (boundaryIndex !== -1) {
          const frame = buffer.slice(0, boundaryIndex);
          buffer = buffer.slice(boundaryIndex + 2);
          boundaryIndex = buffer.indexOf('\n\n');

          if (!frame.trim() || frame.startsWith(':')) continue;

          let eventType = 'message';
          const dataLines: string[] = [];

          for (const line of frame.split('\n')) {
            if (line.startsWith('event:')) {
              eventType = line.slice(6).trim();
            } else if (line.startsWith('data:')) {
              dataLines.push(line.slice(5).trim());
            }
          }

          if (dataLines.length === 0) continue;
          const rawData = dataLines.join('\n');

          if (eventType === 'connected') {
            if (hasConnectedOnce) {
              scheduleSync({
                scope,
                table: 'reconnect',
                timestamp: Date.now(),
              });
            }
            hasConnectedOnce = true;
          } else if (eventType === 'sync') {
            try {
              const parsed = JSON.parse(rawData) as RealtimeSyncEvent;
              scheduleSync(parsed);
            } catch {
              // Ignore malformed JSON frame
            }
          }
        }
      }

      if (!closed) {
        throw new Error('Realtime stream ended');
      }
    } catch {
      if (closed || controller.signal.aborted) return;
      const delayMs = Math.min(15000, 2000 * Math.pow(2, retryCount));
      retryCount += 1;
      reconnectTimer = setTimeout(connect, delayMs);
    }
  };

  connect();

  return () => {
    closed = true;
    if (reconnectTimer) clearTimeout(reconnectTimer);
    if (debounceTimer) clearTimeout(debounceTimer);
    controller?.abort();
  };
}
