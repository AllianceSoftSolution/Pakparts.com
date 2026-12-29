import {
  View,
  Text,
  StyleSheet,
  Image,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useState, useContext, useEffect } from 'react';
import { Feather, AntDesign } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import Constants from 'expo-constants';
import { AuthContext } from '../../context/AuthContext';
import { useTranslation } from 'react-i18next';

// Detect if running inside Expo Go — social auth requires a real dev/prod build
const IS_EXPO_GO = Constants.appOwnership === 'expo';

// Required for expo-auth-session to close the browser after redirect
WebBrowser.maybeCompleteAuthSession();

export default function Login({ navigation }) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [secure, setSecure] = useState(true);

  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState(null); // 'google' | 'apple' | null

  const { login, loginWithGoogle, loginWithApple } = useContext(AuthContext);

  // ─── Google OAuth — hook always called (rules of hooks), but only used in real builds ───
  const [_request, googleResponse, promptGoogleAsync] = Google.useAuthRequest({
    iosClientId: IS_EXPO_GO ? 'placeholder' : process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    androidClientId: IS_EXPO_GO ? 'placeholder' : process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  });

  // Handle response from Google browser redirect
  useEffect(() => {
    if (googleResponse?.type === 'success') {
      const accessToken = googleResponse.authentication?.accessToken;
      if (accessToken) fetchGoogleUserAndLogin(accessToken);
      else { setSocialLoading(null); setApiError(t('auth.login.google_signin_failed')); }
    } else if (googleResponse?.type === 'error' || googleResponse?.type === 'dismiss') {
      setSocialLoading(null);
    }
  }, [googleResponse]);

  const fetchGoogleUserAndLogin = async (accessToken) => {
    try {
      const res = await fetch('https://www.googleapis.com/userinfo/v2/me', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const userInfo = await res.json();
      await loginWithGoogle({
        googleId: userInfo.id,
        email: userInfo.email,
        fullName: userInfo.name || '',
        avatar: userInfo.picture || null,
      });
    } catch (err) {
      console.error(err);
      setApiError(err.message || 'Google Sign-In failed. Please try again.');
    } finally {
      setSocialLoading(null);
    }
  };

  const validate = () => {
    const nextErrors = {};

    if (!email.trim()) {
      nextErrors.email = t('auth.login.email_required');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = t('auth.login.email_invalid');
    }

    if (!password) {
      nextErrors.password = t('auth.login.password_required');
    } else if (password.length < 8) {
      nextErrors.password = t('auth.login.password_min_length');
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleLogin = async () => {
    if (loading) return;
    setApiError('');
    const isValid = validate();
    if (!isValid) return;

    try {
      setLoading(true);
      await login(email.trim(), password);
    } catch (err) {
      console.error(err);
      setApiError(err.message || t('auth.login.error'));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (socialLoading) return;
    setApiError('');
    if (IS_EXPO_GO) {
      setApiError(t('auth.login.google_signin_unavailable'));
      return;
    }
    setSocialLoading('google');
    // Opens browser — result handled in useEffect above
    await promptGoogleAsync();
  };

  const handleAppleLogin = async () => {
    if (socialLoading) return;
    setApiError('');
    if (IS_EXPO_GO) {
      setApiError(t('auth.login.apple_signin_unavailable'));
      return;
    }
    try {
      setSocialLoading('apple');
      await loginWithApple();
    } catch (err) {
      console.error(err);
      if (err.code !== 'ERR_REQUEST_CANCELED') {
        setApiError(err.message || 'Apple Sign-In failed. Please try again.');
      }
    } finally {
      setSocialLoading(null);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#fff' }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Logo */}
        <Image
          source={require('../../../assets/images/landingScreenTopLogo.png')}
          style={styles.logo}
        />

        {/* Headings */}
        <Text style={styles.title}>{t('auth.login.title')}</Text>
        <Text style={styles.subtitle}>{t('auth.login.subtitle')}</Text>

        {/* API error */}
        {apiError ? (
          <Text style={styles.errorTextTop}>{apiError}</Text>
        ) : null}

        {/* Email */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>{t('auth.login.email_label')}</Text>
          <View style={styles.inputWrapper}>
            <Feather
              name="mail"
              size={18}
              color="#9A9A9A"
              style={{ marginRight: 8 }}
            />
            <TextInput
              placeholder={t('auth.login.email_placeholder')}
              placeholderTextColor="#A0A0A0"
              style={styles.input}
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                setErrors((prev) => ({ ...prev, email: '' }));
              }}
            />
          </View>
          {errors.email ? (
            <Text style={styles.errorText}>{errors.email}</Text>
          ) : null}
        </View>

        {/* Password */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>{t('auth.login.password_label')}</Text>
          <View style={styles.inputWrapper}>
            <Feather
              name="lock"
              size={18}
              color="#9A9A9A"
              style={{ marginRight: 8 }}
            />
            <TextInput
              placeholder={t('auth.login.password_placeholder')}
              placeholderTextColor="#A0A0A0"
              style={styles.input}
              secureTextEntry={secure}
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                setErrors((prev) => ({ ...prev, password: '' }));
              }}
            />
            <TouchableOpacity
              onPress={() => setSecure(!secure)}
              hitSlop={10}
            >
              <Feather
                name={secure ? 'eye-off' : 'eye'}
                size={20}
                color="#9A9A9A"
              />
            </TouchableOpacity>
          </View>

          {errors.password ? (
            <Text style={styles.errorText}>{errors.password}</Text>
          ) : null}

          <TouchableOpacity
            onPress={() => navigation.navigate('ForgetPassword')}
            style={styles.forgotWrapper}
          >
            <Text style={styles.forgot}>{t('auth.login.forgot_password')}</Text>
          </TouchableOpacity>
        </View>

        {/* OR Divider */}
        <View style={styles.orRow}>
          <View style={styles.line} />
          <Text style={styles.orText}>Or</Text>
          <View style={styles.line} />
        </View>

        {/* Google Login */}
        <TouchableOpacity
          style={[styles.socialBtn, socialLoading === 'google' && styles.socialBtnDisabled]}
          activeOpacity={0.85}
          onPress={handleGoogleLogin}
          disabled={!!socialLoading}
        >
          {socialLoading === 'google' ? (
            <ActivityIndicator size="small" color="#000" />
          ) : (
            <Image
              source={require('../../../assets/images/google.png')}
              style={styles.socialIcon}
            />
          )}
          <Text style={styles.socialText}>Continue with Google</Text>
        </TouchableOpacity>

        {/* Apple Login — iOS only */}
        {Platform.OS === 'ios' && (
          <TouchableOpacity
            style={[styles.socialBtn, styles.appleBtnColors, socialLoading === 'apple' && styles.socialBtnDisabled]}
            activeOpacity={0.85}
            onPress={handleAppleLogin}
            disabled={!!socialLoading}
          >
            {socialLoading === 'apple' ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <AntDesign name="apple" size={20} color="#fff" style={{ marginRight: 10 }} />
            )}
            <Text style={[styles.socialText, { color: '#fff' }]}>Continue with Apple</Text>
          </TouchableOpacity>
        )}

        {/* Sign Up */}
        <View style={styles.signupRow}>
          <Text style={styles.signupText}>{t('auth.login.no_account')}</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Register')}>
            <Text style={styles.signupLink}> {t('auth.login.register_link')}</Text>
          </TouchableOpacity>
        </View>

        {/* <View style={styles.signupRow}>
          <Text style={styles.signupText}>
            Want to register as a Shop Owner?
          </Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('MerchantOnboardingScreen')}
          >
            <Text style={styles.signupLink}> Sign up</Text>
          </TouchableOpacity>
        </View> */}
      </ScrollView>

      {/* FIXED BOTTOM BUTTONS */}
      <View style={styles.fixedBottom}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.continueBtn}
          onPress={handleLogin}
          disabled={loading}
        >
          <Text style={styles.continueText}>
            {loading ? 'Please wait...' : 'Continue'}
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

/* ================= STYLES ================= */

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 24,
    paddingTop: 120,
    paddingBottom: 40,
    flexGrow: 1,
  },

  fixedBottom: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 24,
    paddingBottom: Platform.OS === 'ios' ? 30 : 26,
    backgroundColor: '#fff',
  },

  logo: {
    width: 180,
    height: 76,
    resizeMode: 'contain',
    alignSelf: 'center',
    marginBottom: 24,
  },

  title: {
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '600',
    color: '#0D1210',
  },

  subtitle: {
    textAlign: 'center',
    fontSize: 14,
    color: '#9A9A9A',
    marginTop: 6,
    marginBottom: 40,
  },

  inputGroup: {
    marginBottom: 22,
  },

  label: {
    fontSize: 14,
    color: '#0D1210',
    marginBottom: 6,
  },

  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 52,
    backgroundColor: '#FAFAFA',
  },

  input: {
    flex: 1,
    fontSize: 14,
    color: '#000',
  },

  forgotWrapper: {
    alignItems: 'flex-end',
    marginTop: 6,
  },

  forgot: {
    fontSize: 12,
    color: '#0E7A43',
  },

  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },

  line: {
    flex: 1,
    height: 1,
    backgroundColor: '#E5E5E5',
  },

  orText: {
    marginHorizontal: 10,
    fontSize: 12,
    color: '#9A9A9A',
  },

  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E5E5',
    height: 52,
    borderRadius: 10,
    backgroundColor: '#fff',
  },

  googleIcon: {
    width: 20,
    height: 20,
    marginRight: 10,
  },

  googleText: {
    fontSize: 14,
    color: '#000',
  },

  socialBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E5E5',
    height: 52,
    borderRadius: 10,
    backgroundColor: '#fff',
    marginBottom: 12,
  },

  appleBtnColors: {
    backgroundColor: '#000',
    borderColor: '#000',
  },

  socialBtnDisabled: {
    opacity: 0.6,
  },

  socialIcon: {
    width: 20,
    height: 20,
    marginRight: 10,
  },

  socialText: {
    fontSize: 14,
    color: '#000',
    fontWeight: '500',
  },

  signupRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 18,
  },

  signupText: {
    fontSize: 13,
    color: '#7A7A7A',
  },

  signupLink: {
    fontSize: 13,
    color: '#0E7A43',
    fontWeight: '500',
  },

  backBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#000',
    height: 52,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },

  backText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '500',
  },

  continueBtn: {
    flex: 1,
    backgroundColor: '#0E7A43',
    height: 52,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },

  continueText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },

  errorText: {
    marginTop: 4,
    fontSize: 12,
    color: '#DC2626',
  },

  errorTextTop: {
    marginBottom: 12,
    fontSize: 13,
    color: '#DC2626',
    textAlign: 'center',
  },
});