import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../context/LanguageContext';

export default function LanguageSwitcher({ style }) {
  const { t } = useTranslation();
  const { language, changeLanguage } = useLanguage();
  const [switching, setSwitching] = React.useState(false);

  const handleSwitch = async (lang) => {
    if (lang === language || switching) return;
    setSwitching(true);
    await changeLanguage(lang);
    setSwitching(false);
  };

  return (
    <View style={[styles.container, style]}>
      <TouchableOpacity
        style={[styles.option, language === 'en' && styles.activeOption]}
        onPress={() => handleSwitch('en')}
        disabled={switching}
        activeOpacity={0.7}
      >
        {switching && language !== 'en' ? (
          <ActivityIndicator size="small" color="#0E7A43" />
        ) : (
          <Text style={[styles.optionText, language === 'en' && styles.activeText]}>EN</Text>
        )}
      </TouchableOpacity>

      <View style={styles.divider} />

      <TouchableOpacity
        style={[styles.option, language === 'ar' && styles.activeOption]}
        onPress={() => handleSwitch('ar')}
        disabled={switching}
        activeOpacity={0.7}
      >
        {switching && language !== 'ar' ? (
          <ActivityIndicator size="small" color="#0E7A43" />
        ) : (
          <Text style={[styles.optionText, language === 'ar' && styles.activeText]}>عر</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF4F1',
    borderRadius: 20,
    padding: 2,
  },
  option: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 18,
    minWidth: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeOption: {
    backgroundColor: '#0E7A43',
  },
  optionText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#55625A',
  },
  activeText: {
    color: '#FFFFFF',
  },
  divider: {
    width: 1,
    height: 14,
    backgroundColor: '#C6D2CA',
    marginHorizontal: 2,
  },
});
