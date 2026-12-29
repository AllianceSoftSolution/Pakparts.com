// src/navigation/RootNavigator.jsx
import React, { useContext } from 'react';
import { View, Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { AuthContext } from '../context/AuthContext';
import AuthNavigator from './AuthNavigator';
import UserNavigator from './UserNavigator';
import MerchantNavigator from './MerchantNavigator';
import { navigationRef } from '../screens/auth/Notifcations/NavigationService';

export default function RootNavigator() {
  const { user, authLoading } = useContext(AuthContext);

  if (authLoading) {
    // simple splash while we restore user from storage
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: '#fff',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text>Loading...</Text>
      </View>
    );
  }

  let role = (user?.role || '').toLowerCase();

  return (
    <NavigationContainer ref={navigationRef}>
      {!user ? (
        // not logged in -> full auth/onboarding flow
        <AuthNavigator />
      ) : role === 'merchant' ? (
        // logged in merchant -> merchant flow
        <MerchantNavigator />
      ) : (
        // logged in user (or any other role) -> user flow
        <UserNavigator />
      )}
    </NavigationContainer>
  );
}