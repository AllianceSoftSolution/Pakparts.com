import { View, Text, Image, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

export default function Header({navigation, showText = true }) {
  const { t } = useTranslation();
  return (
    <View style={styles.container}>
      <Image
        source={require('../../../../../assets/images/landingScreenTopLogo.png')}
        style={styles.logo}
      />
     {showText && <Text style={styles.subtitle}>{t('home.tagline')}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginBottom: 16,
  },
  logo: {
    width: 165,
    height: 70,
    resizeMode: 'contain',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#000',
  },
});
