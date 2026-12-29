import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { I18nManager } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import en from './locales/en.json';
import ar from './locales/ar.json';

const LANGUAGE_STORAGE_KEY = 'appLanguage';

const resources = {
  en: { translation: en },
  ar: { translation: ar },
};

// Synchronous init — language will be updated from AsyncStorage asynchronously
i18n.use(initReactI18next).init({
  resources,
  lng: 'en',
  fallbackLng: 'en',
  compatibilityJSON: 'v4',
  interpolation: {
    escapeValue: false,
  },
});

/**
 * Load persisted language from AsyncStorage and apply it.
 * Call this early in App startup (before first render if possible).
 */
export async function loadSavedLanguage() {
  try {
    const savedLang = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (savedLang && savedLang !== i18n.language) {
      const isRTL = savedLang === 'ar';
      I18nManager.allowRTL(isRTL);
      I18nManager.forceRTL(isRTL);
      await i18n.changeLanguage(savedLang);
    }
  } catch {
    // Keep startup resilient
  }
}

/**
 * Change app language and persist to AsyncStorage.
 * Returns true if a layout direction (RTL/LTR) change occurred and a restart is needed.
 */
export async function changeAppLanguage(lang) {
  const isRTL = lang === 'ar';
  const rtlChanged = I18nManager.isRTL !== isRTL;

  await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  I18nManager.allowRTL(isRTL);
  I18nManager.forceRTL(isRTL);
  await i18n.changeLanguage(lang);

  return rtlChanged;
}

export { LANGUAGE_STORAGE_KEY };
export default i18n;
