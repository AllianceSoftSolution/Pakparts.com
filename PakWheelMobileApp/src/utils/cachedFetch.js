// Small stale-while-revalidate helpers for public home-screen lists.
import AsyncStorage from '@react-native-async-storage/async-storage';

const PREFIX = 'cache:v1:';

export async function readCache(key) {
  try {
    const raw = await AsyncStorage.getItem(PREFIX + key);
    if (!raw) return null;
    const v = JSON.parse(raw);
    return v && Array.isArray(v.data) ? v.data : null;
  } catch {
    return null;
  }
}

export async function writeCache(key, data) {
  try {
    await AsyncStorage.setItem(PREFIX + key, JSON.stringify({ at: Date.now(), data }));
  } catch {
    // ignore
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * GET JSON with a per-attempt timeout and a retry on network/timeout/5xx
 * (a cold serverless start can occasionally stall the first request).
 */
export async function fetchJsonWithRetry(url, { timeoutMs = 12000, retries = 1, signal } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const ctrl = new AbortController();
    const onAbort = () => ctrl.abort();
    if (signal) {
      if (signal.aborted) throw Object.assign(new Error('Aborted'), { name: 'AbortError' });
      signal.addEventListener('abort', onAbort);
    }
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const err = new Error(json?.message || `Request failed: ${res.status}`);
        err.status = res.status;
        throw err;
      }
      return json;
    } catch (e) {
      if (signal?.aborted) throw Object.assign(new Error('Aborted'), { name: 'AbortError' });
      lastErr = e?.name === 'AbortError' ? new Error('Request timed out') : e;
      if (lastErr.status && lastErr.status < 500) throw lastErr; // don't retry 4xx
      if (attempt < retries) await sleep(600 * (attempt + 1));
    } finally {
      clearTimeout(timer);
      if (signal) signal.removeEventListener('abort', onAbort);
    }
  }
  throw lastErr;
}
