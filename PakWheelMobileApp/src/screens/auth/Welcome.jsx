import { View, Text, Image, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';

export default function Welcome({ navigation }) {
  const { t } = useTranslation();
  // Animation values
  const logoAnim = useRef(new Animated.Value(0)).current;
  const titleAnim = useRef(new Animated.Value(0)).current;
  const locationAnim = useRef(new Animated.Value(0)).current;
  const buttonAnim = useRef(new Animated.Value(0)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.stagger(180, [
      Animated.timing(logoAnim, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),
      Animated.timing(titleAnim, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),
      Animated.timing(locationAnim, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),
      Animated.timing(buttonAnim, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <View style={styles.container}>
      {/* Background */}
      <Image
        source={require("../../../assets/images/car.png")}
        style={styles.backgroundImage}
      />

      {/* White Overlay */}
      <View style={styles.overlay} />

      {/* Main Content */}
      <View style={styles.content}>
        {/* Logo */}
        <Animated.Image
          source={require("../../../assets/images/landingScreenTopLogo.png")}
          style={[
            styles.logo,
            {
              opacity: logoAnim,
              transform: [
                {
                  translateY: logoAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-20, 0],
                  }),
                },
              ],
            },
          ]}
        />

        {/* Title */}
        <Animated.Text
          style={[
            styles.title,
            {
              opacity: titleAnim,
              transform: [
                {
                  translateY: titleAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [20, 0],
                  }),
                },
              ],
            },
          ]}
        >
          {t('welcome.title')}
        </Animated.Text>

        {/* Location */}
        <Animated.View
          style={[
            styles.locationRow,
            {
              opacity: locationAnim,
              transform: [
                {
                  scale: locationAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.9, 1],
                  }),
                },
              ],
            },
          ]}
        >
          <Ionicons name="location-sharp" size={22} color="#0E7A43" />
          <Text style={styles.locationText}>{t('welcome.find_text')}</Text>
        </Animated.View>
      </View>

      {/* Button */}
      <View style={styles.buttonContent}>
        <Animated.View
          style={{
            width: '100%',
            opacity: buttonAnim,
            transform: [
              {
                translateY: buttonAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [30, 0],
                }),
              },
              { scale: buttonScale },
            ],
          }}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={styles.button}
            onPressIn={() =>
              Animated.spring(buttonScale, {
                toValue: 0.96,
                useNativeDriver: true,
              }).start()
            }
            onPressOut={() =>
              Animated.spring(buttonScale, {
                toValue: 1,
                friction: 4,
                useNativeDriver: true,
              }).start()
            }
            onPress={() => navigation.navigate("LocationPermissionScreen")}
          >
            <Text style={styles.buttonText}>{t('welcome.button')}</Text>
          </TouchableOpacity>
        </Animated.View>
        <Text style={styles.creditText}>{t('common.developed_by')}</Text>
      </View>
    </View>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  backgroundImage: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 80,
    paddingHorizontal: 24,
    marginTop: 60,
  },
  creditText: {
    fontSize: 11,
    color: '#7B8880',
    textAlign: 'center',
    marginTop: 16,
    letterSpacing: 0.3,
  },
  buttonContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingVertical: 100,
    paddingHorizontal: 24,
  },
  logo: {
    width: 240,
    height: 102,
    resizeMode: 'contain',
    marginTop: 20,
  },
  location: {
    width: 220,
    height: 28,
    resizeMode: 'contain',
    // marginTop: 20,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  locationText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0D1210',
  },
  title: {
    textAlign: 'center',
    fontSize: 26,
    fontWeight: '600',
    color: '#0D1210',
    marginVertical: 16,
  },

  button: {
    width: '100%',
    backgroundColor: '#0E7A43',
    paddingVertical: 16,
    borderRadius: 10,
    marginBottom: 10,
  },
  buttonText: {
    color: '#fff',
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
  },
});