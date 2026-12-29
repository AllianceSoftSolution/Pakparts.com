import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './locales/en.json';
import ar from './locales/ar.json';

const LANGUAGE_STORAGE_KEY = 'adminLanguage';

const resources = {
  en: { translation: en },
  ar: { translation: ar },
};

const savedLang = localStorage.getItem(LANGUAGE_STORAGE_KEY) || 'en';

// Apply RTL direction on init
const applyDirection = (lang) => {
  const isRTL = lang === 'ar';
  document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
  document.documentElement.lang = lang;
};

applyDirection(savedLang);

i18n.use(initReactI18next).init({
  resources,
  lng: savedLang,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

/**
 * Change admin panel language and persist to localStorage.
 */
export function changeAdminLanguage(lang) {
  localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  i18n.changeLanguage(lang);
  applyDirection(lang);
}

export { LANGUAGE_STORAGE_KEY };
export default i18n;
