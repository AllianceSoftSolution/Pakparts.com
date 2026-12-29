import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { I18nManager, Alert } from 'react-native';
import i18n, { changeAppLanguage, loadSavedLanguage } from '../i18n';

export const LanguageContext = createContext({
  language: 'en',
  isRTL: false,
  isLoading: true,
  changeLanguage: async () => {},
});

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState('en');
  const [isRTL, setIsRTL] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      await loadSavedLanguage();
      setLanguage(i18n.language || 'en');
      setIsRTL(I18nManager.isRTL);
      setIsLoading(false);
    })();
  }, []);

  const changeLanguage = useCallback(async (lang) => {
    const rtlChanged = await changeAppLanguage(lang);
    setLanguage(lang);
    setIsRTL(lang === 'ar');

    if (rtlChanged) {
      // RTL direction changed — show restart prompt
      Alert.alert(
        lang === 'ar' ? 'إعادة تشغيل مطلوبة' : 'Restart Required',
        lang === 'ar'
          ? 'يرجى إعادة تشغيل التطبيق لتطبيق تغيير اتجاه اللغة بشكل كامل.'
          : 'Please restart the app to fully apply the language direction change.',
        [{ text: lang === 'ar' ? 'موافق' : 'OK' }]
      );
    }
  }, []);

  return (
    <LanguageContext.Provider value={{ language, isRTL, isLoading, changeLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
