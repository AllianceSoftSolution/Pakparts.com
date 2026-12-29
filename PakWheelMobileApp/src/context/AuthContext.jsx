// src/context/AuthContext.jsx
import React, { createContext, useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as AppleAuthentication from 'expo-apple-authentication';
import { loginUser, googleLoginUser, appleLoginUser } from '../api/auth.api';
import { getMyProfile } from '../api/user.api';
import {
  clearLocalPushTokenCache,
  syncExpoPushTokenWithBackend,
  unregisterPushTokenFromBackend,
} from '../services/pushTokenService';
import { cancelAllReviewReminders } from '../services/reviewReminderService';

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // ✅ Computed property for authentication status
  const isAuthenticated = !!user;

  const persistSession = async (data) => {
    if (data.token) {
      await AsyncStorage.setItem('authToken', data.token);
    }
    if (data.user) {
      await AsyncStorage.setItem('authUser', JSON.stringify(data.user));
      setUser(data.user);
      // Register Expo push token after auth so tray pushes can reach this device
      syncExpoPushTokenWithBackend({ force: true }).catch(() => {});
      return data.user;
    }
    throw new Error('Invalid login response.');
  };

  // Restore auth state on app start
  useEffect(() => {
    const restoreAuth = async () => {
      try {
        const storedUser = await AsyncStorage.getItem('authUser');
        const token = await AsyncStorage.getItem('authToken');
        
        if (storedUser && token) {
          setUser(JSON.parse(storedUser));
          
          // Optional: Verify token is still valid by fetching fresh profile
          try {
            const response = await getMyProfile();
            if (response.user) {
              setUser(response.user);
              await AsyncStorage.setItem('authUser', JSON.stringify(response.user));
            }
            syncExpoPushTokenWithBackend().catch(() => {});
          } catch (profileError) {
            // Token might be expired, clear auth
            console.warn('Token expired, clearing auth state');
            await AsyncStorage.removeItem('authToken');
            await AsyncStorage.removeItem('authUser');
            await clearLocalPushTokenCache();
            setUser(null);
          }
        }
      } catch (e) {
        console.warn('Failed to restore auth state', e);
      } finally {
        setAuthLoading(false);
      }
    };

    restoreAuth();
  }, []);

  // ✅ Real login: call backend, store token + user, update context
  const login = async (email, password) => {
    const data = await loginUser({ email, password });
    return persistSession(data);
  };

  // ✅ Google Sign-In — receives user info fetched by Login.jsx via expo-auth-session
  const loginWithGoogle = async ({ googleId, email, fullName, avatar }) => {
    if (!googleId || !email) throw new Error('Google Sign-In did not return required user info.');

    const data = await googleLoginUser({ googleId, email, fullName, avatar });
    return persistSession(data);
  };

  // ✅ Apple Sign-In (iOS only) — triggered directly from Login.jsx
  const loginWithApple = async () => {
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
    });

    const fullName = [
      credential.fullName?.givenName,
      credential.fullName?.familyName,
    ]
      .filter(Boolean)
      .join(' ');

    const data = await appleLoginUser({
      appleId: credential.user,
      email: credential.email,
      fullName: fullName || undefined,
    });

    return persistSession(data);
  };

  // ✅ Logout: clear state and storage
  const logout = async () => {
    setUser(null);
    // Stop this device receiving the account's pushes / pending review prompts.
    // Bounded so a slow network never blocks logout.
    await Promise.race([
      unregisterPushTokenFromBackend(),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ]).catch(() => {});
    cancelAllReviewReminders().catch(() => {});
    try {
      await AsyncStorage.removeItem('authToken');
      await AsyncStorage.removeItem('authUser');
      await clearLocalPushTokenCache();
    } catch (e) {
      console.warn('Failed to clear auth storage', e);
    }
  };

  // ✅ Refresh user data from backend
  const refreshUser = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem('authToken');
      
      if (!token) {
        console.warn('No token found, cannot refresh user');
        return null;
      }

      const response = await getMyProfile();
      
      if (response.user) {
        setUser(response.user);
        await AsyncStorage.setItem('authUser', JSON.stringify(response.user));
        return response.user;
      }
      
      return null;
    } catch (error) {
      console.error('Failed to refresh user:', error.message);
      
      // If unauthorized, logout user
      if (error.message.includes('401') || error.message.includes('Authentication')) {
        await logout();
      }
      
      return null;
    }
  }, []);

  // ✅ Update user locally (after profile edit)
  const updateUser = useCallback(async (updatedUserData) => {
    try {
      const newUser = { ...user, ...updatedUserData };
      setUser(newUser);
      await AsyncStorage.setItem('authUser', JSON.stringify(newUser));
      return newUser;
    } catch (error) {
      console.error('Failed to update user locally:', error);
      throw error;
    }
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        isAuthenticated,
        login,
        loginWithGoogle,
        loginWithApple,
        logout,
        refreshUser,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}