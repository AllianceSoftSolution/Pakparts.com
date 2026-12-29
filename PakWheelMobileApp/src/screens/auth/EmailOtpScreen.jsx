import React, { useEffect, useRef, useState } from 'react';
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
  Modal,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { verifyOtpRequest, forgotPasswordRequest } from '../../api/auth.api';
import { useTranslation } from 'react-i18next';


const OTP_LENGTH = 6; // matches the Figma image (six boxes)

export default function EmailOtpScreen({ navigation, route }) {
  const { t } = useTranslation();
  const email = route?.params?.email || 'example@gmail.com';
  const [code, setCode] = useState(Array(OTP_LENGTH).fill(''));
  const inputs = useRef([]);

  useEffect(() => {
    // autofocus first input when screen mounts
    setTimeout(() => {
      inputs.current[0]?.focus();
    }, 300);
  }, []);

  const isComplete = code.every((d) => d !== '');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [showResendModal, setShowResendModal] = useState(false);

  const handleChange = (text, idx) => {
    if (!text) {
      // cleared value
      const next = [...code];
      next[idx] = '';
      setCode(next);
      return;
    }

    // keep digits only
    const sanitized = text.replace(/\D/g, '');
    if (sanitized.length === 1) {
      const next = [...code];
      next[idx] = sanitized;
      setCode(next);
      // focus next
      if (idx < OTP_LENGTH - 1) {
        inputs.current[idx + 1]?.focus();
      } else {
        inputs.current[idx]?.blur();
      }
    } else if (sanitized.length > 1) {
      // user pasted multiple digits: fill from current index onward
      const chars = sanitized.split('');
      const next = [...code];
      for (let i = idx; i < OTP_LENGTH && chars.length > 0; i++) {
        next[i] = chars.shift();
      }
      setCode(next);
      // focus after last filled
      const firstEmpty = next.findIndex((c) => c === '');
      if (firstEmpty !== -1) {
        inputs.current[firstEmpty]?.focus();
      } else {
        inputs.current[OTP_LENGTH - 1]?.blur();
      }
    }
  };

  const handleKeyPress = ({ nativeEvent }, idx) => {
    if (nativeEvent.key === 'Backspace') {
      if (code[idx] === '') {
        if (idx > 0) {
          // move to previous and clear it
          const prevIndex = idx - 1;
          const next = [...code];
          next[prevIndex] = '';
          setCode(next);
          inputs.current[prevIndex]?.focus();
        }
      } else {
        // just clear current
        const next = [...code];
        next[idx] = '';
        setCode(next);
      }
    }
  };

  const handleVerify = async () => {
    if (!isComplete || loading) return;
    const otp = code.join('');
    setError('');
    try {
      setLoading(true);
      await verifyOtpRequest(email, otp);
      navigation.navigate('PasswordResetScreen', { email, otp });
    } catch (err) {
      setError(err.message || t('auth.otp.error'));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resending) return;
    setError('');
    try {
      setResending(true);
      await forgotPasswordRequest(email);
      setCode(Array(OTP_LENGTH).fill(''));
      setTimeout(() => inputs.current[0]?.focus(), 100);
    } catch (err) {
      setError(err.message || t('auth.otp.resend_error'));
    } finally {
      setResending(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        {/* Back button */}
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation?.goBack?.()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather name="chevron-left" size={26} color="#0B0B0B" />
        </TouchableOpacity>

        <View style={styles.content}>
          <Text style={styles.title}>{t('auth.otp.title')}</Text>

          <Text style={styles.subtitle}>
            {t('auth.otp.subtitle', { email })}
          </Text>

          {/* OTP boxes */}
          <View style={styles.otpContainer}>
            {Array.from({ length: OTP_LENGTH }).map((_, idx) => (
              <View key={idx} style={styles.otpBox}>
                <TextInput
                  ref={(ref) => (inputs.current[idx] = ref)}
                  value={code[idx]}
                  onChangeText={(text) => handleChange(text, idx)}
                  onKeyPress={(e) => handleKeyPress(e, idx)}
                  keyboardType={Platform.OS === 'ios' ? 'number-pad' : 'numeric'}
                  maxLength={1}
                  placeholder="-"
                  placeholderTextColor="#C7C7CC"
                  textContentType="oneTimeCode"
                  textAlign="center"
                  style={styles.otpInput}
                  returnKeyType={idx === OTP_LENGTH - 1 ? 'done' : 'next'}
                  selectionColor="#0E7A43"
                />
              </View>
            ))}
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          {/* Verify button (disabled until OTP complete) */}
          <TouchableOpacity
            style={[styles.actionBtn, (!isComplete || loading) && styles.actionBtnDisabled]}
            activeOpacity={0.85}
            onPress={handleVerify}
            disabled={!isComplete || loading}
          >
            {loading
              ? <ActivityIndicator color="#fff" />
              : <Text style={[styles.actionText, !isComplete && styles.actionTextDisabled]}>{t('auth.otp.verify_button')}</Text>
            }
          </TouchableOpacity>

          {/* Resend link */}
          <View style={styles.resendRow}>
            <Text style={styles.resendText}>{t('auth.otp.resend_text')} </Text>
            <TouchableOpacity
              onPress={() => setShowResendModal(true)}
              disabled={resending}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              {resending
                ? <ActivityIndicator size="small" color="#0E7A43" />
                : <Text style={styles.resendLink}>Resend email</Text>
              }
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>

      {/* Resend Confirmation Modal */}
      <Modal visible={showResendModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Resend OTP</Text>
            <Text style={styles.modalBody}>
              We'll send a new code to{' '}
              <Text style={styles.modalEmail}>{email}</Text>
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setShowResendModal(false)}
                style={styles.modalCancelBtn}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => { setShowResendModal(false); handleResend(); }}
                style={styles.modalConfirmBtn}
                disabled={resending}
              >
                <Text style={styles.modalConfirmText}>Send Again</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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

  emailLink: {
    color: '#0E7A43',
    fontSize: 14,
  },

  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 28,
  },

  otpBox: {
    width: 52,
    height: 52,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 6,
  },

  otpInput: {
    fontSize: 20,
    color: '#000000',
    width: '100%',
    height: '100%',
    padding: 0,
  },

  actionBtn: {
    height: 54,
    borderRadius: 10,
    backgroundColor: '#0B0B0B',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
     marginVertical:40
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

  resendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 8,
  },

  resendText: {
    fontSize: 13,
    color: '#7A7A7A',
    
  },

  resendLink: {
    fontSize: 13,
    color: '#0E7A43',
    marginLeft: 4,
    textDecorationLine:'underline'
  },

  errorText: {
    color: '#EF4444',
    fontSize: 13,
    marginBottom: 12,
    textAlign: 'center',
  },

  /* ---- Resend Modal ---- */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  modalBox: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#0D1210',
    marginBottom: 10,
  },
  modalBody: {
    fontSize: 14,
    color: '#4A5850',
    lineHeight: 22,
    marginBottom: 24,
  },
  modalEmail: {
    fontWeight: '600',
    color: '#0D1210',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  modalCancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 14,
    color: '#4A5850',
    fontWeight: '500',
  },
  modalConfirmBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#0E7A43',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalConfirmText: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '600',
  },
});