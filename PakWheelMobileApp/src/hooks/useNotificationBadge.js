import { useState, useCallback, useEffect } from 'react';
import {
  getNotificationBadgeCount,
  refreshNotificationBadge,
  subscribeToNotificationBadge,
} from '../services/notificationBadgeService';

export default function useNotificationBadge() {
  const [unreadCount, setUnreadCount] = useState(getNotificationBadgeCount());

  const refreshBadge = useCallback(async () => {
    try {
      await refreshNotificationBadge();
    } catch {
      // Badge is non-critical — fail silently
    }
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeToNotificationBadge(setUnreadCount);
    refreshBadge();
    return unsubscribe;
  }, [refreshBadge]);

  return { unreadCount, refreshBadge };
}
