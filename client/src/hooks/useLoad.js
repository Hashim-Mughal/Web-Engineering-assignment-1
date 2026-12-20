import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api.js';

// Loads data from the API and tracks its state: loading, error or data.
// Pass null to load nothing. Call reload() after a change. If the path changes, the new data is fetched automatically.
export function useLoad(path) {
  const [state, setState] = useState({ loading: true, error: '', data: null });
  const latest = useRef(0);   // ignore answers that arrive after a newer request was sent

  const reload = useCallback(async () => {
    const mine = ++latest.current;
    if (!path) return setState({ loading: false, error: '', data: null });
    setState((old) => ({ ...old, loading: true, error: '' }));
    try {
      const data = await api('GET', path);
      if (mine === latest.current) setState({ loading: false, error: '', data });
    } catch (err) {
      if (mine === latest.current) setState({ loading: false, error: err.message, data: null });
    }
  }, [path]);

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a counter, not an element, so the newest value is wanted
    return () => { latest.current++; };
  }, [reload]);

  return { ...state, reload };
}
