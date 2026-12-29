import { View, Image, StyleSheet } from 'react-native';

export default function LogoHeader() {
  return (
    <View style={styles.container}>
      <Image
        source={require('../../../assets/images/landingScreenTopLogo.png')}
        style={styles.logo}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 20,
  },
  logo: {
    width: 170,
    height: 72,
    resizeMode: 'contain',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#000',
  },
});