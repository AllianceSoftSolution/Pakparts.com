import { navigate } from '../screens/auth/Notifcations/NavigationService';
import { refreshNotificationBadge } from './notificationBadgeService';

/**
 * Handle a notification tap / cold-start response.
 * Supports ADMIN_NOTIFICATION (admin broadcast) and REVIEW_REMINDER (local schedule).
 */
export function handleNotificationResponse(response) {
  if (!response?.notification?.request?.content) return;

  const data = response.notification.request.content.data || {};
  refreshNotificationBadge();

  if (data.type === 'REVIEW_REMINDER') {
    navigate('ShopReviewScreen', {
      shopId: data.shopId,
      shopName: data.shopName,
    });
    return;
  }

  if (data.type === 'ADMIN_NOTIFICATION') {
    if (data.notificationId) {
      navigate('NotificationDetailScreen', {
        id: data.notificationId,
        notificationId: data.notificationId,
        title: response.notification.request.content.title,
        body: response.notification.request.content.body,
      });
    } else {
      navigate('NotificationScreen');
    }
  }
}
