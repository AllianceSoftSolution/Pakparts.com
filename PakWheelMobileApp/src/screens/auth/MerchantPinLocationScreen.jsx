// import React from "react";
// import {
  
//   View,
//   Text,
//   StyleSheet,
//   TouchableOpacity,
//   ScrollView,
//   StatusBar,
//   ImageBackground,
// } from "react-native";
// import { Ionicons } from "@expo/vector-icons";
// import { SafeAreaView } from "react-native-safe-area-context";
// import LogoHeader from "../../components/common/LogoHeader";

// const MerchantPinLocationScreen = ({navigation}) => {
//   const handleUseCurrentLocation = () => {
//     console.log("Use Current Location pressed");
//   };

//   const handleConfirmLocation = () => {
//     navigation.navigate('MerchantUploadDocumentsScreen');
//     console.log("Confirm Location pressed");
//   };

//   return (
//     <SafeAreaView style={styles.safeArea}>
//       <StatusBar barStyle="dark-content" />
//       <View style={styles.root}>
//         {/* Progress bar (step 4 – first 3 filled, 4th current) */}
//         <View style={styles.progressRow}>
//           <View style={[styles.progressSegment, styles.progressActive]} />
//           <View style={[styles.progressSegment, styles.progressActive]} />
//           <View style={[styles.progressSegment, styles.progressActive]} />
//           <View
//             style={[
//               styles.progressSegment,
//               styles.progressActiveSecondary,
//             ]}
//           />
//         </View>

//         <ScrollView
//           style={{ flex: 1 }}
//           contentContainerStyle={styles.scrollContent}
//           showsVerticalScrollIndicator={false}
//         >
//           {/* Logo */}
//           <View style={styles.logoWrapper}>
//            <LogoHeader/>
//           </View>

//           {/* Heading */}
//           <Text style={styles.title}>Pin Your Location</Text>
//           <Text style={styles.subtitle}>
//             Set your shop&apos;s exact location on the map
//           </Text>

//           {/* Map card */}
//           <View style={styles.mapCard}>
//             <ImageBackground
//               source={{
//                 uri:
//                   "https://images.pexels.com/photos/1252500/pexels-photo-1252500.jpeg?auto=compress&cs=tinysrgb&w=1200",
//               }}
//               style={styles.mapImage}
//               imageStyle={styles.mapImageInner}
//             >
//               <View style={styles.dragPill}>
//                 <Ionicons
//                   name="move-outline"
//                   size={16}
//                   color="#0D1210"
//                   style={{ marginRight: 6 }}
//                 />
//                 <Text style={styles.dragPillText}>Drag to adjust</Text>
//               </View>
//             </ImageBackground>
//           </View>

//           {/* Use Current Location button */}
//           <TouchableOpacity
//             style={styles.useLocationButton}
//             activeOpacity={0.85}
//             onPress={handleUseCurrentLocation}
//           >
//             <Text style={styles.useLocationText}>Use Current Location</Text>
//           </TouchableOpacity>

//           {/* Helper text */}
//           <Text style={styles.helperText}>
//             Your shop location helps customers find you easily in search
//             results and on the map.
//           </Text>

//           <View style={{ height: 32 }} />
//         </ScrollView>

//         {/* Bottom main button */}
//         <View style={styles.bottomContainer}>
//           <TouchableOpacity
//             style={styles.confirmButton}
//             activeOpacity={0.9}
//             onPress={handleConfirmLocation}
//           >
//             <Text style={styles.confirmButtonText}>Confirm Location</Text>
//           </TouchableOpacity>
//         </View>
//       </View>
//     </SafeAreaView>
//   );
// };

// export default MerchantPinLocationScreen;

// const styles = StyleSheet.create({
//   safeArea: {
//     flex: 1,
//     backgroundColor: "#FFFFFF",
//   },
//   root: {
//     flex: 1,
//     backgroundColor: "#FFFFFF",
//   },

//   // Progress bar
//   progressRow: {
//     flexDirection: "row",
//     alignItems: "center",
//     paddingHorizontal: 16,
//     paddingTop: 6,
//     paddingBottom: 4,
//   },
//   progressSegment: {
//     flex: 1,
//     height: 4,
//     borderRadius: 2,
//     backgroundColor: "#D9E2DC",
//     marginRight: 4,
//   },
//   progressActive: {
//     backgroundColor: "#DC2626", // red for completed steps
//   },
//   progressActiveSecondary: {
//     backgroundColor: "#7B8880", // current step / darker grey
//   },

//   scrollContent: {
//     paddingHorizontal: 16,
//     paddingTop: 16,
//     paddingBottom: 40,
//   },

//   // Logo
//   logoWrapper: {
//     alignItems: "center",
//     marginBottom: 18,
//   },
//   logoMain: {
//     fontSize: 26,
//     fontWeight: "700",
//     letterSpacing: 2,
//     color: "#0D1210",
//   },
//   logoSub: {
//     fontSize: 10,
//     letterSpacing: 2,
//     color: "#3E4A43",
//   },

//   // Heading
//   title: {
//     fontSize: 18,
//     fontWeight: "700",
//     color: "#0D1210",
//     textAlign: "center",
//     marginBottom: 4,
//   },
//   subtitle: {
//     fontSize: 13,
//     color: "#55625A",
//     textAlign: "center",
//     marginBottom: 20,
//   },

//   // Map
//   mapCard: {
//     borderRadius: 20,
//     overflow: "hidden",
//     marginBottom: 16,
//   },
//   mapImage: {
//     width: "100%",
//     height: undefined,
//     aspectRatio: 16 / 9,
//     justifyContent: "center",
//     alignItems: "center",
//   },
//   mapImageInner: {
//     borderRadius: 20,
//   },
//   dragPill: {
//     flexDirection: "row",
//     alignItems: "center",
//     backgroundColor: "#FFFFFF",
//     paddingHorizontal: 16,
//     paddingVertical: 8,
//     borderRadius: 999,
//     shadowColor: "#000",
//     shadowOpacity: 0.08,
//     shadowRadius: 8,
//     shadowOffset: { width: 0, height: 2 },
//     elevation: 3,
//   },
//   dragPillText: {
//     fontSize: 13,
//     color: "#0D1210",
//     fontWeight: "500",
//   },

//   // Use current location
//   useLocationButton: {
//     borderRadius: 10,
//     borderWidth: 1,
//     borderColor: "#0D1210",
//     paddingVertical: 12,
//     alignItems: "center",
//     backgroundColor: "#FFFFFF",
//     marginTop: 4,
//   },
//   useLocationText: {
//     fontSize: 14,
//     fontWeight: "600",
//     color: "#0D1210",
//   },

//   helperText: {
//     marginTop: 12,
//     fontSize: 12,
//     color: "#55625A",
//   },

//   // Bottom main button
//   bottomContainer: {
//     paddingHorizontal: 16,
//     paddingBottom: 24,
//   },
//   confirmButton: {
//     backgroundColor: "#0D1210",
//     borderRadius: 10,
//     paddingVertical: 14,
//     alignItems: "center",
//   },
//   confirmButtonText: {
//     fontSize: 14,
//     fontWeight: "600",
//     color: "#FFFFFF",
//   },
// });

// src/screens/Merchant/MerchantPinLocationScreen.jsx
import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import * as Location from 'expo-location';
import LogoHeader from "../../components/common/LogoHeader";
import { useTranslation } from "react-i18next";

// Default to Dubai if no location passed
const DEFAULT_REGION = {
  latitude: 25.2048,
  longitude: 55.2708,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};

const MerchantPinLocationScreen = ({ navigation, route }) => {
  const { t } = useTranslation();
  // Retrieve accumulated data from previous screens
  const { merchantData, shopData } = route.params || {};

  // Initial location from Google Places (if available)
  const initialRegion = shopData?.location?.coordinates 
    ? {
        latitude: shopData.location.coordinates[1],
        longitude: shopData.location.coordinates[0],
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      }
    : DEFAULT_REGION;

  const mapRef = useRef(null);
  const [region, setRegion] = useState(initialRegion);
  const [loadingLocation, setLoadingLocation] = useState(false);

  // Handle map drag complete
  const handleRegionChangeComplete = (newRegion) => {
    setRegion(newRegion);
  };

  const handleUseCurrentLocation = async () => {
    setLoadingLocation(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t('merchant.pin_location.permission_denied_title'), t('merchant.pin_location.permission_denied_message'));
        setLoadingLocation(false);
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      const newRegion = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      };

      setRegion(newRegion);
      mapRef.current?.animateToRegion(newRegion, 1000);
    } catch (error) {
      Alert.alert(t('common.error'), t('merchant.pin_location.fetch_location_failed'));
    } finally {
      setLoadingLocation(false);
    }
  };

  const handleConfirmLocation = () => {
    // Update shopData with the FINAL pinned location
    const finalShopData = {
      ...shopData,
      location: {
        type: "Point",
        coordinates: [region.longitude, region.latitude], // GeoJSON order: [lng, lat]
        formattedAddress: shopData?.location?.formattedAddress || "Pinned Location"
      }
    };

    navigation.navigate('MerchantUploadDocumentsScreen', {
      merchantData,
      shopData: finalShopData,
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.root}>
        {/* Progress bar */}
        <View style={styles.progressRow}>
          <View style={[styles.progressSegment, styles.progressActive]} />
          <View style={[styles.progressSegment, styles.progressActive]} />
          <View style={[styles.progressSegment, styles.progressActive]} />
          <View style={[styles.progressSegment, styles.progressActiveSecondary]} />
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.logoWrapper}>
            <LogoHeader />
          </View>

          <Text style={styles.title}>{t('merchant.pin_location.title')}</Text>
          <Text style={styles.subtitle}>
            {t('merchant.pin_location.subtitle')}
          </Text>

          {/* Map Container */}
          <View style={styles.mapCard}>
            <MapView
              ref={mapRef}
              provider={PROVIDER_GOOGLE}
              style={styles.map}
              initialRegion={initialRegion}
              region={region}
              onRegionChangeComplete={handleRegionChangeComplete}
            >
              {/* Marker stays centered */}
            </MapView>
            
            {/* Fixed Marker Overlay */}
            <View style={styles.markerFixed}>
              <Ionicons name="location" size={40} color="#DC2626" />
            </View>

            {/* Drag Pill Overlay */}
            <View style={styles.dragPill}>
              <Ionicons
                name="move-outline"
                size={16}
                color="#0D1210"
                style={{ marginRight: 6 }}
              />
              <Text style={styles.dragPillText}>{t('merchant.pin_location.drag_hint')}</Text>
            </View>
          </View>

          {/* Use Current Location Button */}
          <TouchableOpacity
            style={styles.useLocationButton}
            activeOpacity={0.85}
            onPress={handleUseCurrentLocation}
            disabled={loadingLocation}
          >
            {loadingLocation ? (
              <ActivityIndicator size="small" color="#0D1210" />
            ) : (
              <Text style={styles.useLocationText}>{t('merchant.pin_location.use_current')}</Text>
            )}
          </TouchableOpacity>

          <Text style={styles.helperText}>
            Your shop location helps customers find you easily in search results and on the map.
          </Text>

          <View style={{ height: 32 }} />
        </ScrollView>

        {/* Bottom Button */}
        <View style={styles.bottomContainer}>
          <TouchableOpacity
            style={styles.confirmButton}
            activeOpacity={0.9}
            onPress={handleConfirmLocation}
          >
            <Text style={styles.confirmButtonText}>{t('merchant.pin_location.confirm')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default MerchantPinLocationScreen;

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  root: { flex: 1, backgroundColor: "#FFFFFF" },
  progressRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingTop: 6, paddingBottom: 4 },
  progressSegment: { flex: 1, height: 4, borderRadius: 2, backgroundColor: "#D9E2DC", marginRight: 4 },
  progressActive: { backgroundColor: "#DC2626" },
  progressActiveSecondary: { backgroundColor: "#7B8880" },
  scrollContent: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 40 },
  logoWrapper: { alignItems: "center", marginBottom: 18 },
  title: { fontSize: 18, fontWeight: "700", color: "#0D1210", textAlign: "center", marginBottom: 4 },
  subtitle: { fontSize: 13, color: "#55625A", textAlign: "center", marginBottom: 20 },
  
  // Map Styling
  mapCard: {
    height: 300,
    width: '100%',
    borderRadius: 20,
    overflow: "hidden",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#D9E2DC',
    position: 'relative',
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  markerFixed: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginLeft: -20,
    marginTop: -40,
    zIndex: 10,
  },
  dragPill: {
    position: 'absolute',
    top: 16,
    alignSelf: 'center',
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  dragPillText: { fontSize: 13, color: "#0D1210", fontWeight: "500" },

  useLocationButton: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#0D1210",
    paddingVertical: 12,
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    marginTop: 4,
  },
  useLocationText: { fontSize: 14, fontWeight: "600", color: "#0D1210" },
  helperText: { marginTop: 12, fontSize: 12, color: "#55625A" },
  bottomContainer: { paddingHorizontal: 16, paddingBottom: 24 },
  confirmButton: { backgroundColor: "#0D1210", borderRadius: 10, paddingVertical: 14, alignItems: "center" },
  confirmButtonText: { fontSize: 14, fontWeight: "600", color: "#FFFFFF" },
});