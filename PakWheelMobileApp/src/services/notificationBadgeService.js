import * as Notifications from 'expo-notifications';
import { Audio } from 'expo-av';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { API_BASE_URL } from '../config/api';

const STORAGE_KEYS = {
  READ_NOTIFICATIONS: 'readNotificationIds',
  DELETED_NOTIFICATIONS: 'deletedNotificationIds',
};

let unreadCount = 0;
let refreshPromise = null;
let initialized = false;
const subscribers = new Set();

// --- In-app notification sound ---
let notificationSound = null;

async function playNotificationSound() {
  try {
    // Only play when app is in foreground
    if (AppState.currentState !== 'active') return;

    // Unload previous sound if it exists
    if (notificationSound) {
      try { await notificationSound.unloadAsync(); } catch {}
      notificationSound = null;
    }

    const { sound } = await Audio.Sound.createAsync(
      require('../../assets/sounds/notification.wav'),
      { shouldPlay: true, volume: 1.0 }
    );
    notificationSound = sound;

    // Auto-unload after playback finishes
    sound.setOnPlaybackStatusUpdate((status) => {
      if (status.didJustFinish) {
        sound.unloadAsync().catch(() => {});
        notificationSound = null;
      }
    });
  } catch {
    // Sound is non-critical — fail silently.
  }
}

function emit() {
  subscribers.forEach((callback) => callback(unreadCount));
}

function normalizeId(id) {
  if (id === undefined || id === null) return '';
  return String(id);
}

async function parseStoredArray(key) {
  try {
    const raw = await AsyncStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((id) => normalizeId(id)).filter(Boolean);
  } catch {
    return [];
  }
}

async function fetchUnreadCountFromApi() {
  const token = await AsyncStorage.getItem('authToken');
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE_URL}/api/notifications?page=1&limit=100`, {
    headers,
  });

  if (!res.ok) {
    throw new Error('Unable to refresh notification badge count.');
  }

  const json = await res.json();
  const allNotifications = Array.isArray(json?.data) ? json.data : [];

  const [readIds, deletedIds] = await Promise.all([
    parseStoredArray(STORAGE_KEYS.READ_NOTIFICATIONS),
    parseStoredArray(STORAGE_KEYS.DELETED_NOTIFICATIONS),
  ]);

  const readSet = new Set(readIds);
  const deletedSet = new Set(deletedIds);

  return allNotifications.filter((notification) => {
    const id = normalizeId(notification?.id ?? notification?._id);
    if (!id) return false;
    // isRead (additive, logged-in users) comes from the server's per-user state.
    return notification?.isRead !== true && !readSet.has(id) && !deletedSet.has(id);
  }).length;
}

async function updateUnreadCount(nextCount, { silent = false } = {}) {
  const prevCount = unreadCount;
  unreadCount = Math.max(0, Number(nextCount) || 0);
  emit();

  // Play sound when count goes up (new notification arrived)
  if (!silent && unreadCount > prevCount) {
    playNotificationSound();
  }

  try {
    await Notifications.setBadgeCountAsync(unreadCount);
  } catch {
    // Non-critical on unsupported environments.
  }
}

export function subscribeToNotificationBadge(callback) {
  subscribers.add(callback);
  callback(unreadCount);
  return () => {
    subscribers.delete(callback);
  };
}

export function getNotificationBadgeCount() {
  return unreadCount;
}

export async function refreshNotificationBadge() {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const nextCount = await fetchUnreadCountFromApi();
      // First refresh after app launch should never play sound — it's just
      // loading the existing count, not a new notification.
      const isFirstLoad = !initialized;
      initialized = true;
      await updateUnreadCount(nextCount, { silent: isFirstLoad });
      return nextCount;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function incrementNotificationBadge() {
  const next = unreadCount + 1;
  await updateUnreadCount(next);
  return next;
}
