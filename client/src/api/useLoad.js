import { useCallback, useEffect, useState } from 'react';
import { api } from './client.js';

/**
 * Loads `path` and loads it again whenever it changes. The previous request is aborted, so a
 * slow old response can never replace a newer one. Old data stays visible while reloading.
 */
export function useLoad(path) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState((previous) => ({ ...previous, loading: true }));
    api
      .get(path, controller.signal)
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((error) => {
        if (error.name !== 'AbortError') setState({ data: null, error, loading: false });
      });
    return () => controller.abort();
  }, [path, version]);

  const reload = useCallback(() => setVersion((current) => current + 1), []);
  return { ...state, reload };
}
