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
// import * as Notifications from 'expo-notifications';
// import { SafeAreaView } from 'react-native-safe-area-context';
// export default function NotificationPermissionScreen({ navigation }) {
//   const [loading, setLoading] = useState(false);

//   const handleAllow = async () => {
//     setLoading(true);
//     try {
//       // Request notification permission
//       const notifRes = await Notifications.requestPermissionsAsync();
//       const notifStatus = notifRes.status || notifRes.granted ? notifRes.status : null;
//       const notifGranted = notifStatus === 'granted' || notifStatus === 'provisional' || !!notifRes.granted;

//       // If notification allowed, try to get Expo push token (works on device)
//       if (notifGranted) {
//         try {
//           const tokenData = await Notifications.getExpoPushTokenAsync();
//           console.log('Expo push token:', tokenData.data);
//           // send token to your backend here if needed
//         } catch (e) {
//           console.warn('Unable to get push token (simulator?)', e);
//         }
//       }

//       // If at least one permission granted, proceed
//       if (notifGranted ) {
//         navigation.navigate('LocationPermissionScreen');
//       } else {
//         // If both denied, ask user to open settings
//         Alert.alert(
//           'Permissions required',
//           'Please enable notifications in app settings to get the best experience.',
//           [
//             { text: 'Open settings', onPress: () => Linking.openSettings() },
//             { text: 'Cancel', style: 'cancel' },
//           ]
//         );
//       }
//     } catch (err) {
//       console.error(err);
//       Alert.alert('Error', 'Something went wrong while requesting permissions.');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleSkip = () => {
//       navigation.navigate('WifiPermissionScreen');
//   };

//   return (
//     <SafeAreaView style={styles.safe}>
//       <StatusBar barStyle="dark-content" backgroundColor="#fff" />
//       <View style={styles.container}>
//         <View style={styles.top}>
//           {/* Replace the image path with your asset */}
//           <Image
//             source={require('../../../assets/images/NotificationPermissionImage.png')}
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
//               <Text style={styles.allowText}>Allow Notification</Text>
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

// screens/NotificationPermissionScreen.jsx
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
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
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { SafeAreaView } from 'react-native-safe-area-context';
import { syncExpoPushTokenWithBackend } from '../../services/pushTokenService';

// ✅ Check if running in Expo Go
const isExpoGo = Constants.appOwnership === 'expo';

export default function NotificationPermissionScreen({ navigation }) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [isPhysicalDevice, setIsPhysicalDevice] = useState(true);

  useEffect(() => {
    // Check if running on physical device
    setIsPhysicalDevice(Device.isDevice);
  }, []);

  const handleAllow = async () => {
    setLoading(true);
    try {
      // ✅ Check if on physical device
      if (!Device.isDevice) {
        console.log('Running on simulator - skipping push token');
        // Still request permission (works on simulator for local notifications)
        const { status } = await Notifications.requestPermissionsAsync();
        
        if (status === 'granted') {
          navigation.navigate('LocationPermissionScreen');
        } else {
          showPermissionAlert();
        }
        return;
      }

      // ✅ Check if in Expo Go (SDK 53+)
      if (isExpoGo) {
        console.log('Running in Expo Go - push notifications limited on Android');
        
        // Request permission anyway (for local notifications)
        const { status } = await Notifications.requestPermissionsAsync({
          ios: {
            allowAlert: true,
            allowSound: true,
            allowBadge: true,
          },
        });
        
        if (status === 'granted') {
          // Try sync (works on iOS Expo Go; may fail on Android Expo Go)
          await syncExpoPushTokenWithBackend({ force: true });
        }
        
        // Navigate forward regardless
        navigation.navigate('LocationPermissionScreen');
        return;
      }

      // ✅ Full flow for development builds / production
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync({
          ios: {
            allowAlert: true,
            allowSound: true,
            allowBadge: true,
          },
        });
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        showPermissionAlert();
        return;
      }

      // ✅ Get push token + register with backend (only works in dev build / production)
      const synced = await syncExpoPushTokenWithBackend({ force: true });
      if (!synced) {
        console.warn('Push token sync did not complete (will retry after login / AppState active)');
      }

      navigation.navigate('LocationPermissionScreen');

    } catch (err) {
      console.error('Notification permission error:', err);
      
      // ✅ Don't block user - let them continue
      Alert.alert(
        t('common.notice'),
        t('permission.notification.push_unavailable'),
        [
          { 
            text: t('common.continue'), 
            onPress: () => navigation.navigate('LocationPermissionScreen') 
          },
        ]
      );
    } finally {
      setLoading(false);
    }
  };

  const showPermissionAlert = () => {
    Alert.alert(
      t('permission.notification.disabled_title'),
      t('permission.notification.disabled_message'),
      [
        { 
          text: t('permission.notification.open_settings'), 
          onPress: () => Linking.openSettings() 
        },
        { 
          text: t('permission.notification.maybe_later'), 
          style: 'cancel',
          onPress: () => navigation.navigate('LocationPermissionScreen'),
        },
      ]
    );
  };

  const handleSkip = () => {
    navigation.navigate('WifiPermissionScreen');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <View style={styles.container}>
        <View style={styles.top}>
          <Image
            source={require('../../../assets/images/NotificationPermissionImage.png')}
            style={styles.image}
          />

          <Text style={styles.title}>{t('permission.notification.title')}</Text>

          <Text style={styles.subtitle}>{t('permission.notification.subtitle')}</Text>

          {/* ✅ Show info banner in Expo Go */}
          {isExpoGo && (
            <View style={styles.infoBanner}>
              <Text style={styles.infoBannerText}>
                ℹ️ Push notifications require a development build. 
                Local notifications will still work.
              </Text>
            </View>
          )}
        </View>

        <View style={styles.bottom}>
          <TouchableOpacity
            style={styles.skipBtn}
            onPress={handleSkip}
            disabled={loading}
            activeOpacity={0.85}
          >
            <Text style={styles.skipText}>{t('permission.notification.skip')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.allowBtn, loading && { opacity: 0.9 }]}
            onPress={handleAllow}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.allowText}>{t('permission.notification.allow')}</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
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

  top: {
    alignItems: 'center',
    marginTop: Platform.OS === 'ios' ? 80 : 60,
  },

  image: {
    width: 120,
    height: 120,
    resizeMode: 'contain',
    marginBottom: 24,
  },

  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0D1210',
    marginBottom: 8,
  },

  subtitle: {
    textAlign: 'center',
    color: '#6F6F6F',
    lineHeight: 22,
    paddingHorizontal: 10,
  },

  // ✅ Info banner for Expo Go
  infoBanner: {
    marginTop: 20,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  infoBannerText: {
    fontSize: 12,
    color: '#92400E',
    textAlign: 'center',
    lineHeight: 18,
  },

  bottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Platform.OS === 'ios' ? 36 : 24,
  },

  skipBtn: {
    flex: 1,
    height: 54,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#0D1210',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  allowBtn: {
    flex: 1,
    height: 54,
    borderRadius: 10,
    backgroundColor: '#0B0B0B',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },

  skipText: {
    color: '#0D1210',
    fontSize: 15,
  },

  allowText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '500',
  },
});