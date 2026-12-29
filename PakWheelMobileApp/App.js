import { useEffect } from 'react';
import { AppState } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AuthProvider } from './src/context/AuthContext';
import { LanguageProvider } from './src/context/LanguageContext';
import RootNavigator from './src/navigation/RootNavigator';
import {
  incrementNotificationBadge,
  refreshNotificationBadge,
} from './src/services/notificationBadgeService';
import {
  ensureAndroidNotificationChannel,
  ensureNotificationPermissions,
  syncExpoPushTokenWithBackend,
} from './src/services/pushTokenService';
import { handleNotificationResponse } from './src/services/notificationNavigation';
import { cancelLegacyReviewReminders } from './src/services/reviewReminderService';
// Initialize i18n (must be imported before any component that uses useTranslation)
import './src/i18n';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true, // SDK < 53 name; kept for older runtimes
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export default function App() {
  useEffect(() => {
    let pollingTimer = null;
    let handledInitialResponse = false;

    const startBadgePolling = () => {
      if (pollingTimer) return;
      pollingTimer = setInterval(() => {
        refreshNotificationBadge();
      }, 10000);
    };

    const stopBadgePolling = () => {
      if (!pollingTimer) return;
      clearInterval(pollingTimer);
      pollingTimer = null;
    };

    const bootstrap = async () => {
      // Drop review prompts stacked up by older versions (one per Directions tap).
      cancelLegacyReviewReminders();
      await ensureNotificationPermissions();
      await ensureAndroidNotificationChannel();
      await syncExpoPushTokenWithBackend();

      // Cold-start: user tapped a notification while the app was killed
      try {
        const lastResponse = await Notifications.getLastNotificationResponseAsync();
        if (lastResponse && !handledInitialResponse) {
          handledInitialResponse = true;
          // Wait briefly so navigation container can mount
          setTimeout(() => handleNotificationResponse(lastResponse), 500);
        }
      } catch {
        // ignore
      }
    };

    bootstrap();

    const receiveSubscription = Notifications.addNotificationReceivedListener(() => {
      incrementNotificationBadge();
      setTimeout(() => {
        refreshNotificationBadge();
      }, 1000);
    });

    const responseSubscription = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        handleNotificationResponse(response);
      }
    );

    const appStateSubscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        refreshNotificationBadge();
        syncExpoPushTokenWithBackend();
        startBadgePolling();
      } else {
        stopBadgePolling();
      }
    });

    refreshNotificationBadge();
    startBadgePolling();

    return () => {
      stopBadgePolling();
      receiveSubscription.remove();
      responseSubscription.remove();
      appStateSubscription.remove();
    };
  }, []);

  return (
    <LanguageProvider>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </LanguageProvider>
  );
}
