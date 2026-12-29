// Read / deleted state for broadcast notifications.
// - Always stored locally (works for guests and offline; same keys as before).
// - For logged-in users also synced to the backend per user
//   (POST /api/notifications/read-bulk | delete-bulk). Shared records are never deleted.
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../api/axios';
import { refreshNotificationBadge } from './notificationBadgeService';

export const STORAGE_KEYS = {
  READ_NOTIFICATIONS: 'readNotificationIds',
  DELETED_NOTIFICATIONS: 'deletedNotificationIds',
};
const MAX_LOCAL = 1000;
const SERVER_BATCH = 100;

const norm = (id) => (id === undefined || id === null ? '' : String(id));

async function readList(key) {
  try {
    const raw = await AsyncStorage.getItem(key);
    const v = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? v.map(norm).filter(Boolean) : [];
  } catch {
    return [];
  }
}

async function addToList(key, ids) {
  const cur = await readList(key);
  const set = new Set(cur);
  ids.map(norm).filter(Boolean).forEach((id) => set.add(id));
  const next = [...set].slice(-MAX_LOCAL);
  await AsyncStorage.setItem(key, JSON.stringify(next));
  return next;
}

export const getLocalReadIds = () => readList(STORAGE_KEYS.READ_NOTIFICATIONS);
export const getLocalDeletedIds = () => readList(STORAGE_KEYS.DELETED_NOTIFICATIONS);

async function syncServer(path, body) {
  try {
    const token = await AsyncStorage.getItem('authToken');
    if (!token) return true; // guest: local only
    await api.post(path, body, { timeout: 10000 });
    return true;
  } catch (err) {
    // 404 = older backend without these endpoints: local state still applies.
    if (err?.response?.status === 404) return true;
    console.warn('[notificationState] sync failed:', err?.message || err);
    return false;
  }
}

async function syncIds(path, ids) {
  const list = [...new Set(ids.map(norm).filter(Boolean))];
  let ok = true;
  for (let i = 0; i < list.length; i += SERVER_BATCH) {
    ok = (await syncServer(path, { ids: list.slice(i, i + SERVER_BATCH) })) && ok;
  }
  return ok;
}

/** Returns { readIds, synced } */
export async function markNotificationsRead(ids) {
  const readIds = await addToList(STORAGE_KEYS.READ_NOTIFICATIONS, ids);
  const synced = await syncIds('/api/notifications/read-bulk', ids);
  refreshNotificationBadge().catch(() => {});
  return { readIds, synced };
}

/** Mark all as read: ids = every id currently loaded (local), plus server "all". */
export async function markAllNotificationsRead(loadedIds = []) {
  const readIds = await addToList(STORAGE_KEYS.READ_NOTIFICATIONS, loadedIds);
  const synced = await syncServer('/api/notifications/read-bulk', { all: true });
  refreshNotificationBadge().catch(() => {});
  return { readIds, synced };
}

/** Per-user delete (hide). Returns { deletedIds, synced } */
export async function deleteNotificationsForMe(ids) {
  const deletedIds = await addToList(STORAGE_KEYS.DELETED_NOTIFICATIONS, ids);
  const synced = await syncIds('/api/notifications/delete-bulk', ids);
  refreshNotificationBadge().catch(() => {});
  return { deletedIds, synced };
}
