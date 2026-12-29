import React, { useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import useNotificationBadge from '../hooks/useNotificationBadge';

export default function NotificationBell({ navigation, size = 22, style }) {
  const { unreadCount, refreshBadge } = useNotificationBadge();

  useFocusEffect(
    useCallback(() => {
      refreshBadge();
    }, [refreshBadge])
  );

  return (
    <TouchableOpacity
      style={[styles.iconBtn, style]}
      onPress={() => navigation?.navigate?.('NotificationScreen')}
      activeOpacity={0.8}
    >
      <View>
        <Image
          source={require('../../assets/images/notification-bell.png')}
          style={[styles.actionIcon, { width: size, height: size }]}
        />
        {unreadCount > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {unreadCount > 99 ? '99+' : unreadCount}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  iconBtn: {
    marginLeft: 10,
  },
  actionIcon: {
    tintColor: '#0D1210',
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#E53E3E',
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  badgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '700',
  },
});
