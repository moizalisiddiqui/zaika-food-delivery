import { useCallback, useEffect, useState } from 'react';
export function useFetch(fn, deps = []) {
  const [state, set] = useState({ data: null, loading: true, error: null });
  const load = useCallback(async (silent) => {
    if (!silent) set((s) => ({ ...s, loading: true }));
    try { set({ data: await fn(), loading: false, error: null }); } catch (e) { set({ data: null, loading: false, error: e.message }); }
  }, deps); // eslint-disable-line
  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load, setData: (d) => set((s) => ({ ...s, data: typeof d === 'function' ? d(s.data) : d })) };
}
