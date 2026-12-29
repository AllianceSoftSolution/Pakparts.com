import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

export default function PasswordResetSuccess({ navigation }) {
  const { t } = useTranslation();
  const goToLogin = () => {
    navigation.reset({
      index: 0,
      routes: [{ name: 'Login' }],
    });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

        <View style={styles.content}>
          <Text style={styles.title}>{t('auth.password_reset_success.title')}</Text>
          <Text style={styles.subtitle}>
            {t('auth.password_reset_success.subtitle')}
          </Text>

          {/* Continue to Login */}
          <TouchableOpacity
            style={styles.actionBtn}
            activeOpacity={0.85}
            onPress={goToLogin}
          >
            <Text style={styles.actionText}>{t('auth.password_reset_success.button')}</Text>
          </TouchableOpacity>
        </View>
    </SafeAreaView>
  );
}

/* ======= Styles ======= */

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 80,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#0D1210',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#9A9A9A',
    lineHeight: 20,
    marginBottom: 28,
  },
  actionBtn: {
    height: 54,
    borderRadius: 10,
    backgroundColor: '#0B0B0B',
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 40,
  },
  actionText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '500',
  },
});