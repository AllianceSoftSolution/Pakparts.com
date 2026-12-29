import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { forgotPasswordRequest } from '../../api/auth.api';
import { useTranslation } from 'react-i18next';

export default function ForgotPasswordScreen({ navigation }) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSendOtp = async () => {
    if (loading) return;
    setError('');
    const trimmed = email.trim();
    if (!trimmed) { setError(t('auth.forgot_password.email_required')); return; }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) { setError(t('auth.forgot_password.email_invalid')); return; }

    try {
      setLoading(true);
      await forgotPasswordRequest(trimmed);
      navigation.navigate('EmailOtpScreen', { email: trimmed });
    } catch (err) {
      setError(err.message || t('auth.forgot_password.error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        {/* Back button (top-left) */}
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation?.goBack?.()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather name="chevron-left" size={26} color="#0B0B0B" />
        </TouchableOpacity>

        <View style={styles.content}>
          <Text style={styles.title}>{t('auth.forgot_password.title')}</Text>
          <Text style={styles.subtitle}>
            {t('auth.forgot_password.subtitle')}
          </Text>

          {/* Label row with small mail icon */}
          <View style={styles.labelRow}>
            <View style={styles.iconBox}>
              <Feather name="mail" size={12} color="#0E7A43" />
            </View>
            <Text style={styles.labelText}>{t('auth.forgot_password.email_label')}</Text>
          </View>

          {/* Email input */}
          <View style={styles.inputWrapper}>
            <TextInput
              value={email}
              onChangeText={(t) => { setEmail(t); setError(''); }}
              placeholder={t('auth.forgot_password.email_placeholder')}
              placeholderTextColor="#C7C7CC"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
              underlineColorAndroid="transparent"
            />
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          {/* Reset button */}
          <TouchableOpacity
            style={[styles.actionBtn, loading && { opacity: 0.7 }]}
            activeOpacity={0.85}
            onPress={handleSendOtp}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.actionText}>{t('auth.forgot_password.button')}</Text>
            }
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/* ======= Styles ======= */

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  container: { flex: 1 },
  backBtn: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 14 : 10,
    left: 14,
    zIndex: 10,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 70, // pushes content below the back button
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

  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },

  iconBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#D9E2DC',
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },

  labelText: {
    fontSize: 14,
    color: '#0D1210',
  },

  inputWrapper: {
    height: 52,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    justifyContent: 'center',
    marginBottom: 36,
  },

  input: {
    fontSize: 14,
    color: '#000000',
    height: '100%',
  },

  actionBtn: {
    height: 54,
    borderRadius: 10,
    backgroundColor: '#0B0B0B',
    justifyContent: 'center',
    alignItems: 'center',
    // Full width with the same horizontal padding as container
    marginHorizontal: 0,
    marginVertical:40
  },

  actionText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '500',
  },

  errorText: {
    color: '#EF4444',
    fontSize: 13,
    marginBottom: 12,
    marginTop: -20,
  },
});