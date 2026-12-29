// Shared pull-to-refresh helper.
//   const { refreshing, onRefresh } = useRefresh(() => loadData({ force: true }));
//   <ScrollView refreshControl={<RefreshControl {...REFRESH_COLORS} refreshing={refreshing} onRefresh={onRefresh} />} />
// - ignores pulls while a refresh is already running (no double fetches)
// - keeps the spinner visible for at least MIN_VISIBLE_MS: when the fetch answers
//   instantly (cache / fast API) iOS otherwise snaps the spinner away before it is seen
// - always clears the spinner (even if the fetch throws)
import { useCallback, useEffect, useRef, useState } from 'react';

// Same colours as the existing Profile / Notifications refresh controls.
// colors/progressBackgroundColor = Android, tintColor = iOS.
export const REFRESH_COLORS = {
  colors: ['#0E7A43'],
  tintColor: '#0E7A43',
  progressBackgroundColor: '#FFFFFF',
};

const MIN_VISIBLE_MS = 600;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export default function useRefresh(refreshFn, { minDuration = MIN_VISIBLE_MS } = {}) {
  const [refreshing, setRefreshing] = useState(false);
  const busy = useRef(false);
  const mounted = useRef(true);
  const fnRef = useRef(refreshFn);
  fnRef.current = refreshFn;

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const onRefresh = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setRefreshing(true);
    const started = Date.now();
    try {
      await fnRef.current?.();
    } catch (err) {
      console.warn('[refresh] failed:', err?.message || err);
    } finally {
      const left = minDuration - (Date.now() - started);
      if (left > 0) await wait(left);
      busy.current = false;
      if (mounted.current) setRefreshing(false);
    }
  }, [minDuration]);

  return { refreshing: refreshing === true, onRefresh };
}
