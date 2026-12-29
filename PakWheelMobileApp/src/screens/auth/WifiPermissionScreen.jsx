// import  { useEffect, useState } from 'react';
// import {
//   View,
//   Text,
//   StyleSheet,
//   TouchableOpacity,
//   Image,
//   StatusBar,
//   ActivityIndicator,
//   Platform,
// } from 'react-native';
// import NetInfo from '@react-native-community/netinfo';
// import { Ionicons } from '@expo/vector-icons'; // fallback icon for top indicator
// import { SafeAreaView } from 'react-native-safe-area-context';
// const wifiAsset = require('../../../assets/images/WifiPermissionImage.png'); // <-- replace with your image
// const topIcon = require('../../../assets/images/notWifiIcon.png'); // <-- replace with your small icon

// export default function WifiOfflineScreen({ navigation, route }) {
//   const [isConnected, setIsConnected] = useState(null);
//   const [checking, setChecking] = useState(false);

//   useEffect(() => {
//     // subscribe to connectivity changes
//     const unsubscribe = NetInfo.addEventListener((state) => {
//       const connected =
//         Boolean(state.isConnected) &&
//         (state.isInternetReachable == null || Boolean(state.isInternetReachable));
//       setIsConnected(connected);

//       // if route asked to auto navigate when back online
//       if (connected && route?.params?.autoNavigateOnOnline) {
//         const dest = route?.params?.redirectTo ?? 'Home';
//         setTimeout(() => navigation?.replace?.(dest), 220);
//       }
//     });

//     // initial check
//     NetInfo.fetch().then((state) => {
//       const connected =
//         Boolean(state.isConnected) &&
//         (state.isInternetReachable == null || Boolean(state.isInternetReachable));
//       setIsConnected(connected);
//     });

//     return unsubscribe;
//   }, [navigation, route]);

//   const handleRefresh = async () => {

//     navigation.navigate('Home');
//     // LOGIC TO CONNECT WIFI

//     setChecking(true);
//     try {
//       const state = await NetInfo.fetch();
//       const connected =
//         Boolean(state.isConnected) &&
//         (state.isInternetReachable == null || Boolean(state.isInternetReachable));
//       setIsConnected(connected);
//       setChecking(false);

//       if (connected) {
//         // navigate or show success depending on your flow
//         if (route?.params?.autoNavigateOnOnline) {
//           const dest = route?.params?.redirectTo ?? 'Home';
//           navigation?.replace?.(dest);
//         } else {
//           // you can replace alert with your own behavior
//           // e.g. navigation.replace('Home')
//         }
//       } else {
//         // remain on screen, maybe show toast
//       }
//     } catch (err) {
//       setChecking(false);
//       console.warn('Network check error', err);
//     }
//   };

//   return (
//     <SafeAreaView style={styles.safe}>
//       <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
//       <View style={styles.container}>
//         {/* Top offline label (centered near top) */}
//         <View style={styles.top}>
//           {topIcon ? (
//               <Image source={topIcon} style={styles.topIcon} />
//             ) : (
//               <Ionicons name="wifi" size={14} color={stylesVariables.offlineRed} />
//             )}
//             <Text style={styles.topText}>Your device is offline</Text>  
//         </View>

//         {/* Main centered content */}
//         <View style={styles.content}>
//           {wifiAsset ? (
//             <Image source={wifiAsset} style={styles.wifiImage} />
//           ) : (
//             <Ionicons name="wifi" size={140} color="#9A9A9A" style={styles.wifiFallback} />
//           )}

//           <Text style={styles.title}>Unable to connect</Text>

//           <Text style={styles.subtitle}>
//             Please check your network or Wi‑Fi connection{'\n'}and try again.
//           </Text>
//         </View>

//         {/* Bottom - Refresh button */}
//         <View style={styles.footer}>
//           <TouchableOpacity
//             style={[styles.refreshBtn, checking && { opacity: 0.8 }]}
//             activeOpacity={0.85}
//             onPress={handleRefresh}
//             disabled={checking}
//           >
//             {checking ? (
//               <ActivityIndicator color={stylesVariables.accentBlue} />
//             ) : (
//               <Text style={styles.refreshText}>Refresh</Text>
//             )}
//           </TouchableOpacity>
//         </View>
//       </View>
//     </SafeAreaView>
//   );
// }

// /* Small constants so it's easier to change */
// const stylesVariables = {
//   bg: '#FFFFFF',
//   title: '#0D1210',
//   subtitle: '#6F6F6F',
//   accentBlue: '#0E7A43',
//   offlineRed: '#E85A3D',
//   border: '#0D1210',
// };

// const styles = StyleSheet.create({
//   safe: { flex: 1, backgroundColor: stylesVariables.bg },
//   container: {
//     flex: 1,
//     paddingHorizontal: 24,
//     justifyContent: 'space-between',
//   },


//   // top wifi icon

//    top: {
//     alignSelf: 'center',
//     marginTop: Platform.OS === 'ios' ? 30 : 18,
//     marginBottom: 6,
//     flexDirection: 'row',
//     alignItems: 'center',
//   },

//   // Top small offline indicator, centered just below status bar
//   topRow: {
//     alignSelf: 'center',
//     marginTop: Platform.OS === 'ios' ? 18 : 14,
//     marginBottom: 8,
//     flexDirection: 'row',
//     alignItems: 'center',
//   },
//   topIcon: {
//     width: 16,
//     height: 16,
//     resizeMode: 'contain',
//     marginRight: 8,
//     tintColor: stylesVariables.offlineRed,
//   },
//   topText: {
//     color: stylesVariables.offlineRed,
//     fontSize: 14,
//     fontWeight: '500',
//   },

//   // Center content block
//   content: {
//     flex: 1,
//     top: -120,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   wifiImage: {
//     width: 140, // adjust to match your exported asset size
//     height: 140,
//     resizeMode: 'contain',
//     marginBottom: 28,
//   },
//   wifiFallback: {
//     marginBottom: 28,
//     opacity: 0.9,
//   },

//   title: {
//     fontSize: 20,
//     fontWeight: '700',
//     color: stylesVariables.title,
//     marginTop: 8,
//     marginBottom: 8,
//   },

//   subtitle: {
//     textAlign: 'center',
//     color: stylesVariables.subtitle,
//     fontSize: 14,
//     lineHeight: 20,
//     marginHorizontal: 24,
//   },

//   // Footer area with the rounded outlined Refresh button
//   footer: {
//     paddingBottom: Platform.OS === 'ios' ? 36 : 24,
//     alignItems: 'center',
//   },
//   refreshBtn: {
//     width: '100%', // matches relative width in Figma; tweak if needed
//     height: 48,
//     borderRadius: 10,
//     borderWidth: 1,
//     borderColor: stylesVariables.border,
//     backgroundColor: '#0B0B0B',
//     justifyContent: 'center',
//     alignItems: 'center',
//     paddingHorizontal: 14,
//     // subtle shadow to match Figma (iOS)
//     ...Platform.select({
//       ios: {
//         shadowColor: '#000',
//         shadowOffset: { width: 0, height: 1 },
//         shadowOpacity: 0.05,
//         shadowRadius: 2,
//       },
//       android: {
//         elevation: 1,
//       },
//     }),
//   },
//   refreshText: {
//     color: stylesVariables.bg,
//     fontSize: 15,
//     fontWeight: '500',
//   },
// });


// WifiPermissionScreen.jsx
import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  StatusBar,
  ActivityIndicator,
  Platform,
  Linking,
  AppState,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import NetInfo from '@react-native-community/netinfo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import wifiImageAsset from '../../../assets/images/WifiPermissionImage.png';
// Storage key
const NETWORK_CHECK_KEY = 'spareparts:network_check:v1';

/**
 * Save network status to AsyncStorage
 */
async function saveNetworkStatus(status, type = null) {
  try {
    const data = {
      status,
      type,
      timestamp: Date.now(),
    };
    await AsyncStorage.setItem(NETWORK_CHECK_KEY, JSON.stringify(data));
    return data;
  } catch (error) {
    console.error('Error saving network status:', error);
    return null;
  }
}

/**
 * Check network connectivity safely
 */
async function checkNetworkConnectivity() {
  try {
    const state = await NetInfo.fetch();
    
    const isConnected = Boolean(state.isConnected);
    const isInternetReachable = state.isInternetReachable;
    
    const hasInternet = isConnected && (isInternetReachable === true || isInternetReachable === null);
    
    return {
      isConnected: hasInternet,
      type: state.type,
      isWifi: state.type === 'wifi',
      isCellular: state.type === 'cellular',
    };
  } catch (error) {
    console.error('Network check error:', error);
    return {
      isConnected: false,
      type: 'unknown',
      isWifi: false,
      isCellular: false,
      error: error.message,
    };
  }
}

export default function WifiPermissionScreen({ navigation, route }) {
  const { t } = useTranslation();
  const [networkState, setNetworkState] = useState({
    isConnected: null,
    type: null,
    isWifi: false,
    isCellular: false,
  });
  const [checking, setChecking] = useState(true);
  const [retrying, setRetrying] = useState(false);
  const [imageError, setImageError] = useState(false);
  
  const appState = useRef(AppState.currentState);
  const unsubscribeRef = useRef(null);

  // ✅ Initial network check
  const performNetworkCheck = useCallback(async () => {
    try {
      setChecking(true);
      const result = await checkNetworkConnectivity();
      setNetworkState(result);
      
      if (result.isConnected && route?.params?.autoNavigateOnOnline) {
        const dest = route?.params?.redirectTo ?? 'Home';
        await saveNetworkStatus('connected', result.type);
        setTimeout(() => navigation?.replace?.(dest), 500);
      }
    } catch (error) {
      console.error('Network check failed:', error);
      setNetworkState({
        isConnected: false,
        type: 'unknown',
        isWifi: false,
        isCellular: false,
      });
    } finally {
      setChecking(false);
    }
  }, [navigation, route]);

  // ✅ Subscribe to network changes
  useEffect(() => {
    let isMounted = true;

    performNetworkCheck();

    try {
      unsubscribeRef.current = NetInfo.addEventListener((state) => {
        if (!isMounted) return;
        
        try {
          const isConnected = Boolean(state.isConnected) && 
            (state.isInternetReachable === true || state.isInternetReachable === null);
          
          setNetworkState({
            isConnected,
            type: state.type,
            isWifi: state.type === 'wifi',
            isCellular: state.type === 'cellular',
          });

          if (isConnected && route?.params?.autoNavigateOnOnline) {
            const dest = route?.params?.redirectTo ?? 'Home';
            saveNetworkStatus('connected', state.type).then(() => {
              navigation?.replace?.(dest);
            });
          }
        } catch (error) {
          console.error('Network listener error:', error);
        }
      });
    } catch (error) {
      console.error('NetInfo subscribe error:', error);
    }

    return () => {
      isMounted = false;
      try {
        unsubscribeRef.current?.();
      } catch (error) {
        console.error('Unsubscribe error:', error);
      }
    };
  }, [performNetworkCheck, navigation, route]);

  // ✅ Re-check when app comes to foreground
  useEffect(() => {
    let subscription;
    
    try {
      subscription = AppState.addEventListener('change', async (nextAppState) => {
        try {
          if (
            appState.current.match(/inactive|background/) &&
            nextAppState === 'active'
          ) {
            performNetworkCheck();
          }
          appState.current = nextAppState;
        } catch (error) {
          console.error('AppState change error:', error);
        }
      });
    } catch (error) {
      console.error('AppState listener error:', error);
    }

    return () => {
      try {
        subscription?.remove?.();
      } catch (error) {
        console.error('AppState cleanup error:', error);
      }
    };
  }, [performNetworkCheck]);

  // ✅ Handle refresh/retry
  const handleRefresh = useCallback(async () => {
    setRetrying(true);
    try {
      const result = await checkNetworkConnectivity();
      setNetworkState(result);

      if (result.isConnected) {
        await saveNetworkStatus('connected', result.type);
        navigation.replace('Home');
      }
    } catch (error) {
      console.error('Refresh failed:', error);
    } finally {
      setRetrying(false);
    }
  }, [navigation]);

  // ✅ Handle continue (when connected)
  const handleContinue = useCallback(async () => {
    try {
      await saveNetworkStatus('connected', networkState.type);
      navigation.replace('Home');
    } catch (error) {
      console.error('Continue error:', error);
      navigation.replace('Home');
    }
  }, [navigation, networkState.type]);

  // ✅ Handle skip
  const handleSkip = useCallback(async () => {
    try {
      await saveNetworkStatus('skipped', networkState.type);
      navigation.replace('Home');
    } catch (error) {
      console.error('Skip error:', error);
      navigation.replace('Home');
    }
  }, [navigation, networkState.type]);

  // ✅ Open device settings
  const openSettings = useCallback(() => {
    try {
      if (Platform.OS === 'ios') {
        Linking.openURL('App-Prefs:WIFI').catch(() => {
          Linking.openSettings().catch(() => {
            console.log('Could not open settings');
          });
        });
      } else {
        Linking.sendIntent('android.settings.WIFI_SETTINGS').catch(() => {
          Linking.openSettings().catch(() => {
            console.log('Could not open settings');
          });
        });
      }
    } catch (error) {
      console.error('Error opening settings:', error);
      Linking.openSettings().catch(() => {});
    }
  }, []);

  // ✅ Get connection type text
  const getConnectionTypeText = useCallback(() => {
    if (networkState.isWifi) return 'Connected via WiFi';
    if (networkState.isCellular) return 'Connected via Mobile Data';
    if (networkState.isConnected) return 'Connected';
    return 'No connection';
  }, [networkState]);

  // ✅ Handle image load error
  const handleImageError = useCallback(() => {
    console.log('WiFi image failed to load');
    setImageError(true);
  }, []);

  // ✅ Loading state
  if (checking && networkState.isConnected === null) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#0D1210" />
          <Text style={styles.loadingText}>{t('wifi.checking')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  // ✅ Connected state - BLACK THEME
  if (networkState.isConnected) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <View style={styles.container}>
          {/* Top connection indicator */}
          <View style={styles.top}>
            <View style={styles.connectedBadge}>
              <Ionicons name="wifi" size={16} color="#0D1210" />
              <Text style={styles.connectedText}>{getConnectionTypeText()}</Text>
            </View>
          </View>

          {/* Main content */}
          <View style={styles.content}>
            {/* ✅ Black checkmark icon */}
            <View style={styles.successIconContainer}>
              <Ionicons name="checkmark-circle" size={100} color="#0D1210" />
            </View>

            <Text style={styles.title}>{t('wifi.connected_title')}</Text>

            <Text style={styles.subtitle}>{t('wifi.connected_subtitle')}</Text>

            {/* Connection details */}
            <View style={styles.connectionDetails}>
              <View style={styles.detailRow}>
                <Ionicons 
                  name={networkState.isWifi ? "wifi" : "cellular"} 
                  size={20} 
                  color="#55625A" 
                />
                <Text style={styles.detailText}>
                  {networkState.isWifi ? t('wifi.wifi_type') : networkState.isCellular ? t('wifi.mobile_data') : t('wifi.network_type')}
                </Text>
              </View>
            </View>
          </View>

          {/* Footer button - BLACK */}
          <View style={styles.footerSingle}>
            <TouchableOpacity
              style={styles.continueBtn}
              activeOpacity={0.85}
              onPress={handleContinue}
            >
              <Text style={styles.continueBtnText}>{t('common.continue')}</Text>
              <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // ✅ Disconnected state - with WiFi image
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={styles.container}>
        {/* Top offline indicator */}
        <View style={styles.top}>
          <View style={styles.offlineBadge}>
            <Ionicons name="cloud-offline" size={16} color="#DC2626" />
            <Text style={styles.offlineText}>{t('wifi.offline_badge')}</Text>
          </View>
        </View>

        {/* Main content - WiFi IMAGE */}
        <View style={styles.content}>
          {/* ✅ WiFi image with fallback */}
          {!imageError ? (
            <Image 
              // source={require('../../../assets/images/WifiPermissionImage.png')}
              // source={{ uri: require('../../../assets/images/WifiPermissionImage.png')}}
              source={wifiImageAsset}
              width={100}
              style={styles.wifiImage}
              resizeMode="contain"
              onError={handleImageError}
            />
          ) : (
            <View style={styles.wifiIconFallback}>
              <Ionicons name="wifi" size={80} color="#C6D2CA" />
            </View>
          )}

          <Text style={styles.title}>{t('wifi.no_connection_title')}</Text>

          <Text style={styles.subtitle}>{t('wifi.no_connection_subtitle')}</Text>

          {/* Tips */}
          <View style={styles.tipsContainer}>
            <TipItem icon="wifi" text={t('wifi.tip_wifi')} />
            <TipItem icon="cellular" text={t('wifi.tip_mobile_data')} />
            <TipItem icon="airplane" text={t('wifi.tip_airplane')} />
          </View>
        </View>

        {/* Footer buttons */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.skipBtn}
            activeOpacity={0.85}
            onPress={handleSkip}
          >
            <Text style={styles.skipBtnText}>{t('common.skip')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingsBtn}
            activeOpacity={0.85}
            onPress={openSettings}
          >
            <Ionicons name="settings-outline" size={18} color="#29342E" />
            <Text style={styles.settingsBtnText}>{t('common.settings')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.refreshBtn, retrying && styles.refreshBtnDisabled]}
            activeOpacity={0.85}
            onPress={handleRefresh}
            disabled={retrying}
          >
            {retrying ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="refresh" size={18} color="#FFFFFF" />
                <Text style={styles.refreshBtnText}>{t('common.retry')}</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

// ✅ Tip item component
function TipItem({ icon, text }) {
  return (
    <View style={styles.tipItem}>
      <Ionicons name={icon} size={18} color="#55625A" />
      <Text style={styles.tipText}>{text}</Text>
    </View>
  );
}

// ✅ Styles - BLACK THEME
const styles = StyleSheet.create({
  safe: { 
    flex: 1, 
    backgroundColor: '#FFFFFF' 
  },
  container: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },

  // Loading state
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 14,
    color: '#55625A',
  },

  // Top indicator
  top: {
    alignItems: 'center',
    marginTop: Platform.OS === 'ios' ? 20 : 16,
    marginBottom: 10,
  },
  offlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  offlineText: {
    marginLeft: 8,
    color: '#DC2626',
    fontSize: 13,
    fontWeight: '600',
  },
  // ✅ Connected badge - BLACK theme
  connectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF4F1',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  connectedText: {
    marginLeft: 8,
    color: '#0D1210',
    fontSize: 13,
    fontWeight: '600',
  },

  // Main content
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -40,
  },

  // ✅ WiFi image - fixed sizing
  wifiImage: {
    width: 180,
    height: 180,
    marginBottom: 28,
  },

  // ✅ Fallback icon if image fails
  wifiIconFallback: {
    width: 180,
    height: 180,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 28,
  },

  successIconContainer: {
    marginBottom: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0D1210',
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
    color: '#55625A',
    fontSize: 15,
    lineHeight: 22,
    marginHorizontal: 20,
    marginBottom: 24,
  },

  // Tips
  tipsContainer: {
    alignSelf: 'stretch',
    backgroundColor: '#F5F8F6',
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  tipText: {
    marginLeft: 12,
    fontSize: 13,
    color: '#29342E',
    fontWeight: '500',
  },

  // Connection details
  connectionDetails: {
    backgroundColor: '#F5F8F6',
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
    alignSelf: 'stretch',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailText: {
    marginLeft: 10,
    fontSize: 14,
    color: '#29342E',
    fontWeight: '500',
  },

  // Footer
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: Platform.OS === 'ios' ? 30 : 24,
    gap: 10,
  },
  footerSingle: {
    paddingBottom: Platform.OS === 'ios' ? 30 : 24,
  },
  skipBtn: {
    flex: 0.8,
    height: 50,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#D9E2DC',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  skipBtnText: {
    color: '#55625A',
    fontSize: 15,
    fontWeight: '600',
  },
  settingsBtn: {
    flex: 1,
    height: 50,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#D9E2DC',
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  settingsBtnText: {
    color: '#29342E',
    fontSize: 14,
    fontWeight: '600',
  },
  // ✅ Refresh button - BLACK
  refreshBtn: {
    flex: 1,
    height: 50,
    borderRadius: 12,
    backgroundColor: '#0D1210',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  refreshBtnDisabled: {
    opacity: 0.7,
  },
  refreshBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  // ✅ Continue button - BLACK
  continueBtn: {
    width: '100%',
    height: 54,
    borderRadius: 12,
    backgroundColor: '#0D1210',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  continueBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});