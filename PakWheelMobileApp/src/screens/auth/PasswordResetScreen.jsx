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
import { resetPasswordRequest } from '../../api/auth.api';
import { useTranslation } from 'react-i18next';

export default function PasswordResetScreen({ navigation, route }) {
  const { t } = useTranslation();
  const { email, otp } = route?.params || {};
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [secure, setSecure] = useState(true);
  const [secureConfirm, setSecureConfirm] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const canUpdate = password.length >= 8 && confirmPassword.length > 0 && password === confirmPassword;

  const handleUpdate = async () => {
    if (!canUpdate || loading) return;
    setError('');
    try {
      setLoading(true);
      await resetPasswordRequest(email, otp, password);
      navigation?.navigate?.('PasswordResetSuccess', { email });
    } catch (err) {
      setError(err.message || t('auth.password_reset.error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        {/* Back */}
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation?.goBack?.()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather name="chevron-left" size={26} color="#0B0B0B" />
        </TouchableOpacity>

        <View style={styles.content}>
          <Text style={styles.title}>{t('auth.password_reset.title')}</Text>
          <Text style={styles.subtitle}>
            {t('auth.password_reset.subtitle')}
          </Text>

          {/* Password */}
          <View style={styles.labelRow}>
            <View style={styles.iconBox}>
              <Feather name="lock" size={12} color="#0E7A43" />
            </View>
            <Text style={styles.labelText}>{t('auth.password_reset.password_label')}</Text>
          </View>
          <View style={styles.inputWrapper}>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder={t('auth.password_reset.password_placeholder')}
              placeholderTextColor="#C7C7CC"
              secureTextEntry={secure}
              style={styles.input}
              autoCapitalize="none"
            />
            <TouchableOpacity onPress={() => setSecure((s) => !s)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Feather name={secure ? 'eye-off' : 'eye'} size={20} color="#9A9A9A" />
            </TouchableOpacity>
          </View>

          {/* Confirm Password */}
          <View style={[styles.labelRow, { marginTop: 8 }]}>
            <View style={styles.iconBox}>
              <Feather name="lock" size={12} color="#0E7A43" />
            </View>
            <Text style={styles.labelText}>{t('auth.password_reset.confirm_password_label')}</Text>
          </View>
          <View style={styles.inputWrapper}>
            <TextInput
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder={t('auth.password_reset.confirm_password_placeholder')}
              placeholderTextColor="#C7C7CC"
              secureTextEntry={secureConfirm}
              style={styles.input}
              autoCapitalize="none"
            />
            <TouchableOpacity onPress={() => setSecureConfirm((s) => !s)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Feather name={secureConfirm ? 'eye-off' : 'eye'} size={20} color="#9A9A9A" />
            </TouchableOpacity>
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          {/* Update button */}
          <TouchableOpacity
            style={[styles.actionBtn, (!canUpdate || loading) && styles.actionBtnDisabled]}
            activeOpacity={canUpdate ? 0.85 : 1}
            onPress={handleUpdate}
            disabled={!canUpdate || loading}
          >
            {loading
              ? <ActivityIndicator color="#fff" />
              : <Text style={[styles.actionText, !canUpdate && styles.actionTextDisabled]}>{t('auth.password_reset.button')}</Text>
            }
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/* ===== Styles ===== */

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
    paddingTop: 70,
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
    marginBottom: 24,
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
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    paddingHorizontal: 12,
    backgroundColor: '#fff',
    marginBottom: 18,
  },

  input: {
    flex: 1,
    fontSize: 14,
    color: '#000',
    paddingVertical: 0,
  },

  actionBtn: {
    height: 54,
    borderRadius: 10,
    backgroundColor: '#0B0B0B',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 60,
  },

  actionBtnDisabled: {
    backgroundColor: '#BDBDBD',
  },

  actionText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '500',
  },

  actionTextDisabled: {
    color: '#FFFFFF',
    opacity: 0.9,
  },

  errorText: {
    color: '#EF4444',
    fontSize: 13,
    marginBottom: 12,
  },
});