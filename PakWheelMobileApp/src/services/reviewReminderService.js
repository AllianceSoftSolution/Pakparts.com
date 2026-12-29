// "How was your visit?" local reminder after tapping Directions.
//
// Previously every Directions tap scheduled a brand-new local notification
// (20 min later) with no identifier, no dedupe, no "already reviewed" check and
// no cancellation — so customers who had already reviewed a shop (the backend
// rejects a second review) kept getting the same review prompt again and again,
// one per tap, even after logging out. This service makes it idempotent.
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n from '../i18n';
import api from '../api/axios';

export const REVIEW_REMINDER_TYPE = 'REVIEW_REMINDER';
const DELAY_SECONDS = 20 * 60;
const COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // at most one reminder per shop per week
const KEY_REVIEWED = 'reviewReminder:reviewedShopIds';
const KEY_LAST = 'reviewReminder:lastScheduledAt';

const idFor = (shopId) => `review-reminder-${shopId}`;

const readJson = async (key, fallback) => {
  try {
    const raw = await AsyncStorage.getItem(key);
    const v = raw ? JSON.parse(raw) : fallback;
    return v && typeof v === 'object' ? v : fallback;
  } catch {
    return fallback;
  }
};

/** Remember that this user reviewed the shop and cancel any pending reminder for it. */
export async function markShopReviewed(shopId) {
  if (!shopId) return;
  const id = String(shopId);
  try {
    const list = await readJson(KEY_REVIEWED, []);
    if (Array.isArray(list) && !list.includes(id)) {
      await AsyncStorage.setItem(KEY_REVIEWED, JSON.stringify([...list, id].slice(-500)));
    }
  } catch {
    // ignore
  }
  await cancelReviewReminder(id);
}

export async function cancelReviewReminder(shopId) {
  if (!shopId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(idFor(shopId));
  } catch {
    // ignore
  }
}

/** Cancel every pending review reminder (logout) and forget local review markers. */
export async function cancelAllReviewReminders() {
  try {
    const all = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      (all || [])
        .filter((n) => n?.content?.data?.type === REVIEW_REMINDER_TYPE || String(n?.identifier || '').startsWith('review-reminder-'))
        .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier).catch(() => {}))
    );
  } catch {
    // ignore
  }
  try {
    await AsyncStorage.multiRemove([KEY_REVIEWED, KEY_LAST]);
  } catch {
    // ignore
  }
}

const alreadyReviewed = async (shopId) => {
  const list = await readJson(KEY_REVIEWED, []);
  if (Array.isArray(list) && list.includes(String(shopId))) return true;
  try {
    // Additive endpoint; older backends return 404 -> treat as "unknown" (not reviewed).
    const res = await api.get(`/api/reviews/shop/${shopId}/mine`, { timeout: 6000 });
    if (res?.data?.reviewed) {
      await markShopReviewed(shopId);
      return true;
    }
  } catch {
    // network / old backend: fall through
  }
  return false;
};

/**
 * Schedule (at most one) review reminder for a shop. Never prompts for permission
 * and never throws — Directions must not depend on it.
 */
export async function scheduleReviewReminder({ user, shopId, shopName }) {
  try {
    if (!shopId || !user || user.role !== 'user') return false; // customers only
    const token = await AsyncStorage.getItem('authToken');
    if (!token) return false;

    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') return false;

    const id = String(shopId);
    const last = await readJson(KEY_LAST, {});
    if (last[id] && Date.now() - Number(last[id]) < COOLDOWN_MS) return false;

    if (await alreadyReviewed(id)) return false;

    // Same identifier => replaces any pending reminder instead of stacking another one.
    await Notifications.cancelScheduledNotificationAsync(idFor(id)).catch(() => {});
    await Notifications.scheduleNotificationAsync({
      identifier: idFor(id),
      content: {
        title: i18n.t('review_reminder.title'),
        body: i18n.t('review_reminder.body', { shop: shopName || i18n.t('shop_review.shop_fallback') }),
        sound: 'default',
        data: { type: REVIEW_REMINDER_TYPE, shopId: id, shopName: shopName || '', userId: String(user._id || user.id || '') },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes?.TIME_INTERVAL || 'timeInterval',
        seconds: DELAY_SECONDS,
        repeats: false,
        channelId: 'default',
      },
    });
    await AsyncStorage.setItem(KEY_LAST, JSON.stringify({ ...last, [id]: Date.now() }));
    return true;
  } catch (err) {
    console.warn('[reviewReminder] schedule failed:', err?.message || err);
    return false;
  }
}

/**
 * One-time cleanup for reminders scheduled by older app versions (no identifier,
 * one per Directions tap). Runs on launch; keeps at most nothing from the legacy batch.
 */
export async function cancelLegacyReviewReminders() {
  try {
    const all = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      (all || [])
        .filter((n) => n?.content?.data?.type === REVIEW_REMINDER_TYPE && !String(n?.identifier || '').startsWith('review-reminder-'))
        .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier).catch(() => {}))
    );
  } catch {
    // ignore
  }
}
