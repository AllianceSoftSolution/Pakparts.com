import { AppState, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { registerPushToken, unregisterPushToken } from '../api/auth.api';

const LAST_PUSH_TOKEN_KEY = 'spareparts:lastExpoPushToken';

const getProjectId = () =>
  Constants.expoConfig?.extra?.eas?.projectId ||
  Constants.easConfig?.projectId ||
  null;

/**
 * Ensure Android notification channel exists (must match backend channelId: 'default').
 */
export async function ensureAndroidNotificationChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('default', {
    name: 'Pak Parts',
    importance: Notifications.AndroidImportance.MAX,
    showBadge: true,
    sound: 'default',
    enableVibrate: true,
    vibrationPattern: [0, 250, 250, 250],
  });
}

/**
 * Request notification permissions (alert/sound/badge).
 * Returns true when granted.
 */
export async function ensureNotificationPermissions() {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowSound: true,
        allowBadge: true,
      },
    });
    finalStatus = status;
  }

  return finalStatus === 'granted';
}

/**
 * Get Expo push token for this device (dev/prod builds; limited in Expo Go).
 */
export async function getExpoPushToken() {
  const projectId = getProjectId();
  if (!projectId) {
    throw new Error('Missing EAS projectId for Expo push token.');
  }

  const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
  return tokenData?.data || null;
}

/**
 * Sync Expo push token with backend for the logged-in user.
 * Safe to call repeatedly; skips when not authenticated, permission denied, or token unchanged.
 */
export async function syncExpoPushTokenWithBackend({ force = false } = {}) {
  try {
    if (!AppState.currentState || AppState.currentState !== 'active') return false;

    const authToken = await AsyncStorage.getItem('authToken');
    if (!authToken) return false;

    const granted = await ensureNotificationPermissions();
    if (!granted) return false;

    await ensureAndroidNotificationChannel();

    const expoPushToken = await getExpoPushToken();
    if (!expoPushToken) return false;

    if (!force) {
      const last = await AsyncStorage.getItem(LAST_PUSH_TOKEN_KEY);
      if (last === expoPushToken) return true;
    }

    await registerPushToken(expoPushToken);
    await AsyncStorage.setItem(LAST_PUSH_TOKEN_KEY, expoPushToken);
    return true;
  } catch (err) {
    console.warn('[pushTokenService] sync failed:', err?.message || err);
    return false;
  }
}

/**
 * Detach this device's push token from the logged-in account (call on logout,
 * BEFORE the auth token is removed). Without this the device kept receiving the
 * logged-out account's pushes, and after another login it received both.
 */
export async function unregisterPushTokenFromBackend() {
  try {
    const authToken = await AsyncStorage.getItem('authToken');
    if (!authToken) return false;
    const last = await AsyncStorage.getItem(LAST_PUSH_TOKEN_KEY);
    await unregisterPushToken(last || undefined);
    return true;
  } catch (err) {
    console.warn('[pushTokenService] unregister failed:', err?.message || err);
    return false;
  }
}

/**
 * Clear locally cached push token marker (call on logout).
 * Backend token clear is handled separately when supported.
 */
export async function clearLocalPushTokenCache() {
  try {
    await AsyncStorage.removeItem(LAST_PUSH_TOKEN_KEY);
  } catch {
    // ignore
  }
}
