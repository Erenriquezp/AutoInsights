import { useCallback, useEffect, useState } from 'react';

export type Resource<T> =
  | { status: 'loading'; data?: undefined; error?: undefined; retry: () => void }
  | { status: 'error'; data?: undefined; error: unknown; retry: () => void }
  | { status: 'ready'; data: T; error?: undefined; retry: () => void };

/**
 * Load data for a component. `deps` restarts the request; `retry` repeats it.
 * A pass with `enabled = false` stays in "loading" without calling the API.
 */
export function useApi<T>(load: () => Promise<T>, deps: (string | undefined)[], enabled = true): Resource<T> {
  const [attempt, setAttempt] = useState(0);
  // a result carries the request it answers: with other deps it is not shown, not even for a frame
  const request = JSON.stringify([deps, attempt]);
  const [result, setResult] = useState<{ request: string; status: 'error' | 'ready'; data?: T; error?: unknown } | null>(null);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    load().then(
      (data) => active && setResult({ request, status: 'ready', data }),
      (error: unknown) => active && setResult({ request, status: 'error', error }),
    );
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request, enabled]);

  if (!enabled || result?.request !== request) return { status: 'loading', retry };
  return { status: result.status, data: result.data, error: result.error, retry } as Resource<T>;
}
