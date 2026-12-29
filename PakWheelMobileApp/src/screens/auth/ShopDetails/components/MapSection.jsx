// src/screens/ShopDetails/components/MapSection.jsx
import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  Linking,
  Platform,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

// ✅ Safely import MapView with fallback
let MapView = null;
let Marker = null;

try {
  const Maps = require("react-native-maps");
  MapView = Maps.default || Maps.MapView;
  Marker = Maps.Marker;
} catch (error) {
  console.warn("react-native-maps not available:", error.message);
}

// ✅ Default coordinates (Dubai)
const DEFAULT_COORDS = {
  latitude: 25.276987,
  longitude: 55.296249,
};

// ✅ Default avatar
const DEFAULT_AVATAR = "https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=200";

const MapSection = ({ owner, shopName, coordinates, isVerified = false }) => {
  const [mapError, setMapError] = useState(false);
  const [mapLoading, setMapLoading] = useState(true);
  const [imageError, setImageError] = useState(false);

  // ✅ Safe coordinate extraction with validation
  const getValidCoordinates = () => {
    if (!coordinates) return DEFAULT_COORDS;

    const lat = Number(coordinates.latitude);
    const lng = Number(coordinates.longitude);

    // Validate coordinates are valid numbers and within range
    if (
      isNaN(lat) ||
      isNaN(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      console.warn("Invalid coordinates:", coordinates);
      return DEFAULT_COORDS;
    }

    return { latitude: lat, longitude: lng };
  };

  const { latitude, longitude } = getValidCoordinates();

  // ✅ Safe owner data extraction
  const ownerAvatar = owner?.avatar || DEFAULT_AVATAR;
  const displayName = shopName || "Shop";

  // ✅ Open location in maps app
  const openInMaps = () => {
    const label = encodeURIComponent(displayName);
    
    const url = Platform.select({
      ios: `maps:0,0?q=${latitude},${longitude}(${label})`,
      android: `geo:${latitude},${longitude}?q=${latitude},${longitude}(${label})`,
    });

    const webUrl = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;

    Linking.canOpenURL(url)
      .then((supported) => {
        if (supported) {
          return Linking.openURL(url);
        } else {
          return Linking.openURL(webUrl);
        }
      })
      .catch((err) => {
        console.error("Error opening maps:", err);
        Linking.openURL(webUrl);
      });
  };

  // ✅ Render fallback when MapView is not available or has error
  const renderFallbackMap = () => (
    <TouchableOpacity
      style={styles.fallbackContainer}
      onPress={openInMaps}
      activeOpacity={0.8}
    >
      <View style={styles.fallbackContent}>
        <Ionicons name="map-outline" size={48} color="#55625A" />
        <Text style={styles.fallbackTitle}>View Location</Text>
        <Text style={styles.fallbackSubtitle}>Tap to open in Maps</Text>
        <View style={styles.coordsBox}>
          <Text style={styles.coordsText}>
            {latitude.toFixed(4)}, {longitude.toFixed(4)}
          </Text>
        </View>
      </View>

      {/* Verified badge */}
      {isVerified && (
        <View style={styles.verifiedWrapper}>
          <View style={styles.badgePill}>
            <Ionicons name="checkmark-circle" size={16} color="#0E7A43" />
            <Text style={styles.badgeText}>Verified</Text>
          </View>
        </View>
      )}

      {/* Avatar + label overlay */}
      <View style={styles.overlayFallback}>
        <View style={styles.avatarWrapper}>
          <Image
            source={{ uri: imageError ? DEFAULT_AVATAR : ownerAvatar }}
            style={styles.avatar}
            onError={() => setImageError(true)}
          />
        </View>
        <View style={styles.label}>
          <Text style={styles.labelText} numberOfLines={1}>
            {displayName}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  // ✅ If MapView is not available or there was an error, show fallback
  if (!MapView || mapError) {
    return (
      <View style={styles.section}>
        <View style={styles.cardDivider} />
        <Text style={styles.title}>Location Map View</Text>
        <View style={styles.mapCard}>{renderFallbackMap()}</View>
      </View>
    );
  }

  return (
    <View style={styles.section}>
      <View style={styles.cardDivider} />
      <Text style={styles.title}>Location Map View</Text>

      <View style={styles.mapCard}>
        {/* Loading indicator */}
        {mapLoading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#0E7A43" />
            <Text style={styles.loadingText}>Loading map...</Text>
          </View>
        )}

        {/* Map */}
        <MapView
          style={styles.map}
          initialRegion={{
            latitude,
            longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          }}
          onMapReady={() => {
            console.log("Map ready");
            setMapLoading(false);
          }}
          onError={(error) => {
            console.error("Map error:", error);
            setMapError(true);
            setMapLoading(false);
          }}
          pointerEvents="auto"
          showsUserLocation={false}
          showsMyLocationButton={false}
          toolbarEnabled={false}
          loadingEnabled={true}
          loadingIndicatorColor="#0E7A43"
        >
          <Marker
            coordinate={{ latitude, longitude }}
            title={displayName}
            description="Shop Location"
          />
        </MapView>

        {/* Verified badge */}
        {isVerified && (
          <View style={styles.verifiedWrapper}>
            <View style={styles.badgePill}>
              <Ionicons name="checkmark-circle" size={16} color="#0E7A43" />
              <Text style={styles.badgeText}>Verified</Text>
            </View>
          </View>
        )}

        {/* Avatar + label overlay */}
        <View style={styles.overlay}>
          <View style={styles.avatarWrapper}>
            <Image
              source={{ uri: imageError ? DEFAULT_AVATAR : ownerAvatar }}
              style={styles.avatar}
              onError={() => setImageError(true)}
            />
          </View>
          <View style={styles.label}>
            <Text style={styles.labelText} numberOfLines={1}>
              {displayName}
            </Text>
          </View>
        </View>

        {/* Open in Maps button */}
        <TouchableOpacity style={styles.openMapsBtn} onPress={openInMaps}>
          <Ionicons name="navigate" size={16} color="#FFFFFF" />
          <Text style={styles.openMapsText}>Directions</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default MapSection;

const styles = StyleSheet.create({
  section: {
    marginTop: 20,
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    color: "#0D1210",
    marginBottom: 12,
  },
  cardDivider: {
    height: 1,
    backgroundColor: "#D9E2DC",
    marginVertical: 8,
  },
  mapCard: {
    borderRadius: 20,
    overflow: "hidden",
    aspectRatio: 16 / 9,
    backgroundColor: "#EFF4F1",
  },
  map: {
    flex: 1,
  },

  // Loading
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#EFF4F1",
    zIndex: 10,
  },
  loadingText: {
    marginTop: 8,
    fontSize: 13,
    color: "#55625A",
  },

  // Verified badge
  verifiedWrapper: {
    position: "absolute",
    top: 12,
    right: 12,
    zIndex: 5,
  },
  badgePill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ECFDF3",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 12,
    color: "#0A5E33",
    marginLeft: 4,
    fontWeight: "500",
  },

  // Overlay
  overlay: {
    position: "absolute",
    bottom: 24,
    alignSelf: "center",
    alignItems: "center",
    zIndex: 5,
  },
  overlayFallback: {
    position: "absolute",
    bottom: 20,
    alignSelf: "center",
    alignItems: "center",
  },
  avatarWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "#FFFFFF",
    marginBottom: 6,
    backgroundColor: "#D9E2DC",
  },
  avatar: {
    width: "100%",
    height: "100%",
  },
  label: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#0A5E33",
    borderRadius: 20,
    maxWidth: 200,
  },
  labelText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "500",
    textAlign: "center",
  },

  // Open in Maps button
  openMapsBtn: {
    position: "absolute",
    bottom: 12,
    right: 12,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0E7A43",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
    zIndex: 5,
  },
  openMapsText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },

  // Fallback
  fallbackContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F5F8F6",
    borderWidth: 1,
    borderColor: "#D9E2DC",
    borderRadius: 20,
  },
  fallbackContent: {
    alignItems: "center",
  },
  fallbackTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#29342E",
    marginTop: 12,
  },
  fallbackSubtitle: {
    fontSize: 13,
    color: "#55625A",
    marginTop: 4,
  },
  coordsBox: {
    marginTop: 12,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#D9E2DC",
  },
  coordsText: {
    fontSize: 11,
    color: "#55625A",
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
  },
});

// components/MapSection.jsx (safe version, no react-native-maps)
// import React from "react";
// import { View, Text, StyleSheet, Image } from "react-native";
// import { Ionicons } from "@expo/vector-icons";

// const MapSection = ({ owner, shopName }) => {
//   return (
//     <View style={styles.section}>
//       <Text style={styles.title}>Location Map View</Text>

//       <View style={styles.mapCard}>
//         <Image
//           source={{
//             uri:
//               "https://images.pexels.com/photos/1252500/pexels-photo-1252500.jpeg?auto=compress&cs=tinysrgb&w=1200",
//           }}
//           style={styles.mapImage}
//         />

//         <View style={styles.verifiedWrapper}>
//           <View style={styles.badgePill}>
//             <Ionicons name="checkmark-circle" size={16} color="#0E7A43" />
//             <Text style={styles.badgeText}>Verified</Text>
//           </View>
//         </View>

//         <View style={styles.overlay}>
//           <View style={styles.avatarWrapper}>
//             <Image source={{ uri: owner.avatar }} style={styles.avatar} />
//           </View>
//           <View style={styles.label}>
//             <Text style={styles.labelText} numberOfLines={1}>
//               {shopName}
//             </Text>
//           </View>
//         </View>
//       </View>
//     </View>
//   );
// };

// export default MapSection;

// const styles = StyleSheet.create({
//   section: {
//     marginTop: 20,
//   },
//   title: {
//     fontSize: 16,
//     fontWeight: "600",
//     color: "#0D1210",
//     marginBottom: 12,
//   },
//   mapCard: {
//     borderRadius: 20,
//     overflow: "hidden",
//     height: undefined,
//     aspectRatio: 16 / 9,
//   },
//   mapImage: {
//     width: "100%",
//     height: "100%",
//   },
//   verifiedWrapper: {
//     position: "absolute",
//     top: 12,
//     right: 12,
//   },
//   badgePill: {
//     flexDirection: "row",
//     alignItems: "center",
//     backgroundColor: "#ECFDF3",
//     paddingHorizontal: 10,
//     paddingVertical: 6,
//     borderRadius: 999,
//   },
//   badgeText: {
//     fontSize: 12,
//     color: "#0A5E33",
//     marginLeft: 4,
//     fontWeight: "500",
//   },
//   overlay: {
//     position: "absolute",
//     bottom: 24,
//     left: "50%",
//     transform: [{ translateX: -70 }],
//     alignItems: "center",
//   },
//   avatarWrapper: {
//     width: 44,
//     height: 44,
//     borderRadius: 22,
//     overflow: "hidden",
//     borderWidth: 2,
//     borderColor: "#FFFFFF",
//     marginBottom: 6,
//   },
//   avatar: {
//     width: "100%",
//     height: "100%",
//   },
//   label: {
//     paddingHorizontal: 16,
//     paddingVertical: 8,
//     backgroundColor: "#0A5E33",
//     borderRadius: 20,
//   },
//   labelText: {
//     color: "#FFFFFF",
//     fontSize: 13,
//     fontWeight: "500",
//   },
// });