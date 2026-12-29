// import React, { useState } from 'react';
// import {
//   View,
//   Text,
//   StyleSheet,
//   TouchableOpacity,
//   Image,
//   StatusBar,
//   ActivityIndicator,
//   Alert,
//   Linking,
//   Platform,
// } from 'react-native';
// import { SafeAreaView } from 'react-native-safe-area-context';
// export default function LocationPermissionScreen({ navigation }) {
//   const [loading, setLoading] = useState(false);

//   const handleAllow = async () => {
//     setLoading(true);
//     try {
  
//       // Request foreground location permission
//       const locRes = await Location.requestForegroundPermissionsAsync();
//       const locGranted = locRes.status === 'granted';

//       // If permission granted, proceed
//       if (locGranted) {
//         navigation.navigate('WifiPermissionScreen');
//       } else {
//         // If both denied, ask user to open settings
//         Alert.alert(
//           'Permissions required',
//           'Please enable location in app settings to get the best experience.',
//           [
//             { text: 'Open settings', onPress: () => Linking.openSettings() },
//             { text: 'Cancel', style: 'cancel' },
//           ]
//         );
//       }
//     } catch (err) {
//       console.error(err);
//       Alert.alert('Error', 'Something went wrong while requesting permission.');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleSkip = () => {
//       navigation.navigate('Home');
//   };

//   return (
//     <SafeAreaView style={styles.safe}>
//       <StatusBar barStyle="dark-content" backgroundColor="#fff" />
//       <View style={styles.container}>
//         <View style={styles.top}>
//           {/* Replace the image path with your asset */}
//           <Image
//             source={require('../../../assets/images/LocationPermissionImage.png')}
//             style={styles.image}
//           />

//           <Text style={styles.title}>Permission Needed</Text>

//           <Text style={styles.subtitle}>
//             To serve your user experience we need permissions
//             {'\n'}from location service and notifications.
//           </Text>
//         </View>

//         <View style={styles.bottom}>
//           <TouchableOpacity
//             style={styles.skipBtn}
//             onPress={handleSkip}
//             disabled={loading}
//             activeOpacity={0.85}
//           >
//             <Text style={styles.skipText}>Skip This Step</Text>
//           </TouchableOpacity>

//           <TouchableOpacity
//             style={[styles.allowBtn, loading && { opacity: 0.9 }]}
//             onPress={handleAllow}
//             disabled={loading}
//             activeOpacity={0.85}
//           >
//             {loading ? (
//               <ActivityIndicator color="#fff" />
//             ) : (
//               <Text style={styles.allowText}>Allow Location</Text>
//             )}
//           </TouchableOpacity>
//         </View>
//       </View>
//     </SafeAreaView>
//   );
// }

// const styles = StyleSheet.create({
//   safe: { flex: 1, backgroundColor: '#FFFFFF' },
//   container: { flex: 1, paddingHorizontal: 24, justifyContent: 'space-between' },

//   top: {
//     alignItems: 'center',
//     marginTop: Platform.OS === 'ios' ? 80 : 60,
//   },

//   image: {
//     width: 120,
//     height: 120,
//     resizeMode: 'contain',
//     marginBottom: 24,
//   },

//   title: {
//     fontSize: 20,
//     fontWeight: '700',
//     color: '#0D1210',
//     marginBottom: 8,
//   },

//   subtitle: {
//     textAlign: 'center',
//     color: '#6F6F6F',
//     lineHeight: 22,
//     paddingHorizontal: 10,
//   },

//   bottom: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     marginBottom: Platform.OS === 'ios' ? 36 : 24,
//   },

//   skipBtn: {
//     flex: 1,
//     height: 54,
//     borderRadius: 10,
//     borderWidth: 1,
//     borderColor: '#0D1210',
//     backgroundColor: '#FFFFFF',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginRight: 12,
//   },

//   allowBtn: {
//     flex: 1,
//     height: 54,
//     borderRadius: 10,
//     backgroundColor: '#0B0B0B',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginLeft: 12,
//   },

//   skipText: {
//     color: '#0D1210',
//     fontSize: 15,
//   },

//   allowText: {
//     color: '#FFFFFF',
//     fontSize: 15,
//     fontWeight: '500',
//   },
// });


// src/screens/LocationPermissionScreen.jsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  StatusBar,
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';

// ✅ Storage key for location
const LOCATION_STORAGE_KEY = 'spareparts:user_location:v1';
const LOCATION_PERMISSION_KEY = 'spareparts:location_permission:v1';

/**
 * Save user location to AsyncStorage
 */
async function saveUserLocation(locationData) {
  try {
    const dataToStore = {
      latitude: locationData.latitude,
      longitude: locationData.longitude,
      accuracy: locationData.accuracy || null,
      altitude: locationData.altitude || null,
      timestamp: Date.now(),
      source: 'device', // 'device' or 'default'
    };
    await AsyncStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(dataToStore));
    return dataToStore;
  } catch (error) {
    console.error('Error saving location:', error);
    return null;
  }
}

/**
 * Save permission status
 */
async function savePermissionStatus(status) {
  try {
    await AsyncStorage.setItem(LOCATION_PERMISSION_KEY, JSON.stringify({
      status,
      timestamp: Date.now(),
    }));
  } catch (error) {
    console.error('Error saving permission status:', error);
  }
}

/**
 * Get stored user location
 */
export async function getUserLocation() {
  try {
    const stored = await AsyncStorage.getItem(LOCATION_STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      // Check if location is not too old (24 hours)
      const isExpired = Date.now() - (parsed.timestamp || 0) > 24 * 60 * 60 * 1000;
      if (!isExpired) {
        return parsed;
      }
    }
    return null;
  } catch (error) {
    console.error('Error getting stored location:', error);
    return null;
  }
}

/**
 * Default location (Dubai) - used when permission denied
 */
const DEFAULT_LOCATION = {
  latitude: 25.276987,
  longitude: 55.296249,
  accuracy: null,
  altitude: null,
  timestamp: Date.now(),
  source: 'default',
};

export default function LocationPermissionScreen({ navigation }) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState(null);
  const [checkingPermission, setCheckingPermission] = useState(true);

  // ✅ Check current permission status on mount
  useEffect(() => {
    checkCurrentPermission();
  }, []);

  const checkCurrentPermission = async () => {
    try {
      setCheckingPermission(true);
      const { status } = await Location.getForegroundPermissionsAsync();
      setPermissionStatus(status);

      // If already granted, get location and proceed
      if (status === 'granted') {
        await getAndSaveLocation();
        // navigation.replace('WifiPermissionScreen');
        navigation.replace('Home');
      }
    } catch (error) {
      console.error('Error checking permission:', error);
    } finally {
      setCheckingPermission(false);
    }
  };

  const getAndSaveLocation = async () => {
    try {
      // Get current position with timeout
      const location = await Promise.race([
        Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        }),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Location timeout')), 15000)
        ),
      ]);

      if (location?.coords) {
        const savedLocation = await saveUserLocation({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          accuracy: location.coords.accuracy,
          altitude: location.coords.altitude,
        });
        console.log('Location saved:', savedLocation);
        return savedLocation;
      }
    } catch (error) {
      console.error('Error getting location:', error);
      
      // Try last known location as fallback
      try {
        const lastKnown = await Location.getLastKnownPositionAsync();
        if (lastKnown?.coords) {
          const savedLocation = await saveUserLocation({
            latitude: lastKnown.coords.latitude,
            longitude: lastKnown.coords.longitude,
            accuracy: lastKnown.coords.accuracy,
            altitude: lastKnown.coords.altitude,
          });
          console.log('Last known location saved:', savedLocation);
          return savedLocation;
        }
      } catch (fallbackError) {
        console.error('Error getting last known location:', fallbackError);
      }
    }
    return null;
  };

  const handleAllow = async () => {
    setLoading(true);
    try {
      // Request foreground location permission
      const { status, canAskAgain } = await Location.requestForegroundPermissionsAsync();
      
      // Save permission status
      await savePermissionStatus(status);
      setPermissionStatus(status);

      if (status === 'granted') {
        // Permission granted - get and save location
        await getAndSaveLocation();
        // navigation.replace('WifiPermissionScreen');
         navigation.replace('Home');
      } else if (status === 'denied' && !canAskAgain) {
        // Permission permanently denied - guide to settings
        Alert.alert(
          t('permission.location.required_title'),
          t('permission.location.required_message'),
          [
            {
              text: t('permission.location.open_settings'),
              onPress: () => {
                if (Platform.OS === 'ios') {
                  Linking.openURL('app-settings:');
                } else {
                  Linking.openSettings();
                }
              },
            },
            {
              text: t('permission.location.continue_without'),
              style: 'cancel',
              onPress: () => {
                saveUserLocation(DEFAULT_LOCATION);
                // navigation.replace('WifiPermissionScreen');
                 navigation.replace('Home');
              },
            },
          ]
        );
      } else {
        // Permission denied but can ask again
        Alert.alert(
          t('permission.location.needed_title'),
          t('permission.location.needed_message'),
          [
            {
              text: t('permission.location.try_again'),
              onPress: () => handleAllow(),
            },
            {
              text: t('common.skip'),
              style: 'cancel',
              onPress: handleSkip,
            },
          ]
        );
      }
    } catch (error) {
      console.error('Permission request error:', error);
      
      // Handle specific errors
      if (error.code === 'ERR_LOCATION_SETTINGS_UNSATISFIED') {
        Alert.alert(
          t('permission.location.services_disabled_title'),
          t('permission.location.services_disabled_message'),
          [
            {
              text: t('permission.location.open_settings'),
              onPress: () => Linking.openSettings(),
            },
            {
              text: t('common.skip'),
              style: 'cancel',
              onPress: handleSkip,
            },
          ]
        );
      } else {
        Alert.alert(
          t('common.error'),
          t('permission.location.error_message'),
          [
            { text: t('common.retry'), onPress: handleAllow },
            { text: t('common.skip'), style: 'cancel', onPress: handleSkip },
          ]
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = async () => {
    try {
      // Save default location when skipping
      await saveUserLocation(DEFAULT_LOCATION);
      await savePermissionStatus('skipped');
      // navigation.replace('Home');
      // navigation.replace('WifiPermissionScreen');
       navigation.replace('Home');
      
    } catch (error) {
      console.error('Error during skip:', error);
      // Navigate anyway
      // navigation.replace('Home');
      // navigation.replace('WifiPermissionScreen');
       navigation.replace('Home');

    }
  };

  // Show loading while checking initial permission
  if (checkingPermission) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#0B0B0B" />
          <Text style={styles.loadingText}>{t('permission.location.checking')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <View style={styles.container}>
        <View style={styles.top}>
          {/* Location Image */}
          <View style={styles.imageContainer}>
            <Image
              source={require('../../../assets/images/LocationPermissionImage.png')}
              style={styles.image}
              resizeMode="contain"
            />
          </View>

          <Text style={styles.title}>{t('permission.location.title')}</Text>

          <Text style={styles.subtitle}>
            {t('permission.location.subtitle')}
          </Text>

          {/* Benefits list */}
          <View style={styles.benefitsList}>
            <BenefitItem icon="📍" text={t('permission.location.benefit_1')} />
            <BenefitItem icon="🚗" text={t('permission.location.benefit_2')} />
            <BenefitItem icon="🗺️" text={t('permission.location.benefit_3')} />
          </View>
        </View>

        <View style={styles.bottom}>
          <TouchableOpacity
            style={styles.skipBtn}
            onPress={handleSkip}
            disabled={loading}
            activeOpacity={0.85}
          >
            <Text style={styles.skipText}>{t('permission.location.skip')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.allowBtn, loading && styles.allowBtnLoading]}
            onPress={handleAllow}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.allowText}>{t('permission.location.allow')}</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

// Benefit item component
function BenefitItem({ icon, text }) {
  return (
    <View style={styles.benefitItem}>
      <Text style={styles.benefitIcon}>{icon}</Text>
      <Text style={styles.benefitText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { 
    flex: 1, 
    backgroundColor: '#FFFFFF' 
  },
  container: { 
    flex: 1, 
    paddingHorizontal: 24, 
    justifyContent: 'space-between' 
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#55625A',
  },

  top: {
    alignItems: 'center',
    marginTop: Platform.OS === 'ios' ? 60 : 40,
  },

  imageContainer: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#EFF4F1',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 28,
  },
  image: {
    width: 80,
    height: 80,
  },

  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0D1210',
    marginBottom: 12,
    textAlign: 'center',
  },

  subtitle: {
    textAlign: 'center',
    color: '#55625A',
    fontSize: 15,
    lineHeight: 24,
    paddingHorizontal: 20,
    marginBottom: 24,
  },

  benefitsList: {
    alignSelf: 'stretch',
    paddingHorizontal: 20,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#F5F8F6',
    borderRadius: 12,
  },
  benefitIcon: {
    fontSize: 18,
    marginRight: 12,
  },
  benefitText: {
    fontSize: 14,
    color: '#29342E',
    fontWeight: '500',
  },

  bottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },

  skipBtn: {
    flex: 1,
    height: 54,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#D9E2DC',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  allowBtn: {
    flex: 1,
    height: 54,
    borderRadius: 12,
    backgroundColor: '#0D1210',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,

    // Shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  allowBtnLoading: {
    opacity: 0.8,
  },

  skipText: {
    color: '#55625A',
    fontSize: 15,
    fontWeight: '600',
  },

  allowText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },

});