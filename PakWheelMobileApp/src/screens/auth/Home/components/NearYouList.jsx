// // src/screens/Home/components/NearYouList.jsx
// import React, { useEffect, useMemo, useState, useCallback } from "react";
// import {
//   View,
//   Text,
//   FlatList,
//   TouchableOpacity,
//   StyleSheet,
//   ActivityIndicator,
// } from "react-native";
// import * as Location from "expo-location";
// import NearYouCard from "./NearYouCard";
// import { Ionicons } from "@expo/vector-icons";


// const API_BASE_URL =
//   process.env.EXPO_PUBLIC_API_BASE_URL || "http://localhost:8001";

// // Fallback assets
// const FALLBACK_SHOP_IMAGE = require("../../../../../assets/images/shopCard.png");
// const FALLBACK_OWNER_AVATAR = require("../../../../../assets/images/owner-avatar.png");
// const THUMBS_UP_ICON = require("../../../../../assets/icons/thumbs-up.png");
// const THUMBS_DOWN_ICON = require("../../../../../assets/icons/thumbs-down.png");

// const resolveUrl = (base, maybePath) => {
//   if (!maybePath || typeof maybePath !== "string") return null;
//   if (maybePath.startsWith("http")) return maybePath;
//   return `${base}${maybePath.startsWith("/") ? "" : "/"}${maybePath}`;
// };

// // Default coordinates (Dubai) - used when location permission denied
// const DEFAULT_COORDS = {
//   latitude: 25.276987,
//   longitude: 55.296249,
// };

// export default function NearYouList({ navigation }) {
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState("");
//   const [shopsRaw, setShopsRaw] = useState([]);
//   const [userLocation, setUserLocation] = useState(null);
//   const [locationError, setLocationError] = useState("");

//   // Get user location
//   const getUserLocation = useCallback(async () => {
//     try {
//       const { status } = await Location.requestForegroundPermissionsAsync();
      
//       if (status !== "granted") {
//         setLocationError("Location permission denied. Showing all shops.");
//         setUserLocation(DEFAULT_COORDS);
//         return DEFAULT_COORDS;
//       }

//       const location = await Location.getCurrentPositionAsync({
//         accuracy: Location.Accuracy.Balanced,
//       });

//       const coords = {
//         latitude: location.coords.latitude,
//         longitude: location.coords.longitude,
//       };

//       setUserLocation(coords);
//       setLocationError("");
//       return coords;
//     } catch (e) {
//       console.error("Location error:", e);
//       setLocationError("Could not get location. Showing all shops.");
//       setUserLocation(DEFAULT_COORDS);
//       return DEFAULT_COORDS;
//     }
//   }, []);

//   // Fetch shops - tries nearby first, falls back to all shops
//   const fetchShops = useCallback(async (coords) => {
//     try {
//       setLoading(true);
//       setError("");

//       let url;
//       let isNearbySearch = false;

//       // Try nearby search if we have valid coordinates
//       if (coords?.latitude && coords?.longitude) {
//         url = `${API_BASE_URL}/api/shops/nearby?lat=${coords.latitude}&lng=${coords.longitude}&maxDistanceKm=50&limit=10`;
//         isNearbySearch = true;
//       } else {
//         // Fallback to regular list
//         url = `${API_BASE_URL}/api/shops?status=active&limit=10`;
//       }

//       const res = await fetch(url);
//       const json = await res.json();

//       if (!res.ok) {
//         throw new Error(json?.message || "Failed to load shops.");
//       }

//       // Handle response - nearby returns different shape
//       const list = json?.data || json?.shops || [];
//         // console.log(list,'list')

//       // If nearby search returned empty, try regular list
//       if (isNearbySearch && (!list || list.length === 0)) {
//         console.log("No nearby shops, fetching all active shops...");
//         const fallbackRes = await fetch(
//           `${API_BASE_URL}/api/shops?status=active&limit=10`
//         );
//         const fallbackJson = await fallbackRes.json();
        
//         if (fallbackRes.ok) {
//           const fallbackList = fallbackJson?.data || [];
//           // console.log(fallbackList,'fallbackList')
//           setShopsRaw(Array.isArray(fallbackList) ? fallbackList : []);
//           return;
//         }
//       }

//       setShopsRaw(Array.isArray(list) ? list : []);
//     } catch (e) {
//       console.error("Fetch shops error:", e);
//       setError(e.message || "Failed to load shops.");
//       setShopsRaw([]);
//     } finally {
//       setLoading(false);
//     }
//   }, []);

//   // Initialize - get location then fetch shops
//   useEffect(() => {
//     const init = async () => {
//       const coords = await getUserLocation();
//       await fetchShops(coords);
//     };
//     init();
//   }, [getUserLocation, fetchShops]);

//   // Retry handler
//   const handleRetry = useCallback(async () => {
//     const coords = await getUserLocation();
//     await fetchShops(coords);
//   }, [getUserLocation, fetchShops]);

//   // Map backend data -> NearYouCard item shape
//   const listData = useMemo(() => {
//     return (shopsRaw || []).map((shop) => {
//       // Handle image URL
//       const imageUrl = resolveUrl(API_BASE_URL, shop?.shopFrontPhoto);

//       // Get owner info from merchant if populated
//       const ownerName = shop?.merchant?.fullName || "Shop Owner";
//       const ownerAvatarUrl = resolveUrl(API_BASE_URL, shop?.merchant?.avatar);

//       // Get first brand logo for owner avatar fallback
//       const brandLogo = shop?.brands?.[0]?.logo;
//       const brandLogoUrl = resolveUrl(API_BASE_URL, brandLogo);

//       // Format distance if available (from nearby endpoint)
//       const distanceText = shop?.distanceKm
//         ? `${shop.distanceKm.toFixed(1)} km away`
//         : null;

//       // Build location text
//       let locationText = shop?.industrialAreaName || "";
//       if (!locationText && shop?.fullAddress) {
//         locationText = shop.fullAddress;
//       }
//       if (!locationText && shop?.location?.formattedAddress) {
//         locationText = shop.location.formattedAddress;
//       }
//       if (distanceText) {
//         locationText = distanceText + (locationText ? ` • ${locationText}` : "");
//       }

//       // Check verification status
//       const isVerified = shop?.documentationStatus === "verified" ? true : false;

//       return {
//         // IDs
//         id: String(shop?._id || shop?.id),
        
//         // Basic info
//         name: shop?.shopName || "Shop",
//         businessType: shop?.businessType || "",
//         shortDescription: shop?.shortDescription || "",
        
//         // Image
//         image: imageUrl ? { uri: imageUrl } : FALLBACK_SHOP_IMAGE,
        
//         // Stats
//         reviews: shop?.reviewCount ?? 0,
//         likes: shop?.likesCount ?? 0,
//         dislikes: shop?.dislikesCount ?? 0,
        
//         // Location
//         location: locationText || "Location not available",
//         distanceKm: shop?.distanceKm || null,
        
//         // Coordinates (for map/navigation)
//         coordinates: shop?.location?.coordinates
//           ? {
//               longitude: shop.location.coordinates[0],
//               latitude: shop.location.coordinates[1],
//             }
//           : null,
        
//         // Owner info
//         ownerName: ownerName,
//         ownerAvatar: ownerAvatarUrl
//           ? { uri: ownerAvatarUrl }
//           : brandLogoUrl
//           ? { uri: brandLogoUrl }
//           : FALLBACK_OWNER_AVATAR,
//         isVerified: isVerified,
        
//         // Icons
//         thumbsUp: THUMBS_UP_ICON,
//         thumbsDown: THUMBS_DOWN_ICON,
        
//         // Ratings (for detail page)
//         avgAmenitiesRating: shop?.avgAmenitiesRating ?? 0,
//         avgCommunicationRating: shop?.avgCommunicationRating ?? 0,
//         avgValueForMoneyRating: shop?.avgValueForMoneyRating ?? 0,
//         avgHygieneRating: shop?.avgHygieneRating ?? 0,
        
//         // Contact
//         contactPhone: shop?.contactPhone || "",
//         fullAddress: shop?.fullAddress || "",
        
//         // Brands & Categories
//         brands: shop?.brands || [],
//         industrialAreas: shop?.industrialAreas || [],
        
//         // Raw data for detail page
//         raw: shop,
//       };
//     });
//   }, [shopsRaw]);

//   // Handle "See All" press
//   const handleSeeAll = useCallback(() => {
//     // navigation.navigate("AllShopsScreen", {
//     //   userLocation,
//     // });
//     navigation.navigate("FilterResultScreen", {
//     listType: "nearby",
//     lat: 54.57,  // required for nearby
//     lng: 65.6,
// });
//   }, [navigation, userLocation]);

//   return (
//     <View>
//       <View style={styles.headerRow}>
//         <Text style={styles.sectionTitle}>Vehicle Spare Parts Near You</Text>
//         {listData.length > 0 && (
//           <TouchableOpacity style={styles.seeAllBtn} activeOpacity={0.7} onPress={handleSeeAll}>
//             <Text style={styles.seeAllText}>See all</Text>
//             <Ionicons name="chevron-forward" size={16} color="#0E7A43" />
//           </TouchableOpacity>
//         )}
//       </View>

//       {/* Location warning */}
//       {locationError ? (
//         <View style={styles.warningRow}>
//           <Text style={styles.warningText}>{locationError}</Text>
//         </View>
//       ) : null}

//       {loading ? (
//         <View style={styles.stateRow}>
//           <ActivityIndicator size="small" color="#0E7A43" />
//           <Text style={styles.stateText}>Finding shops near you...</Text>
//         </View>
//       ) : error ? (
//         <View style={styles.stateRow}>
//           <Text style={[styles.stateText, styles.errorText]}>{error}</Text>
//           <TouchableOpacity activeOpacity={0.8} onPress={handleRetry}>
//             <Text style={styles.retryText}>Tap to Retry</Text>
//           </TouchableOpacity>
//         </View>
//       ) : listData.length === 0 ? (
//         <View style={styles.stateRow}>
//           <Text style={styles.stateText}>No shops found nearby</Text>
//           <TouchableOpacity activeOpacity={0.8} onPress={handleRetry}>
//             <Text style={styles.retryText}>Refresh</Text>
//           </TouchableOpacity>
//         </View>
//       ) : (
//         <FlatList
//           data={listData}
//           showsVerticalScrollIndicator={false}
//           keyExtractor={(item) => item.id}
//           renderItem={({ item }) => (
//             <NearYouCard item={item} navigation={navigation} />
//           )}
//           ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
//           scrollEnabled={false}
//         />
//       )}
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   headerRow: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//     marginTop: 6,
//     marginBottom: 10,
//   },
//   sectionTitle: {
//     fontSize: 16,
//     fontWeight: "600",
//     color: "#0D1210",
//   },
//   seeAllBtn: {
//     flexDirection: "row",
//     alignItems: "center",
//     paddingVertical: 6,
//     paddingLeft: 8,
//     marginBottom: 8,
//   },
//   seeAllText: {
//     color: "#0E7A43",
//     fontSize: 13,
//     fontWeight: "600",
//     marginRight: 2,
//   },
//   warningRow: {
//     backgroundColor: "#FEF3C7",
//     paddingHorizontal: 12,
//     paddingVertical: 8,
//     borderRadius: 8,
//     marginBottom: 10,
//   },
//   warningText: {
//     fontSize: 12,
//     color: "#92400E",
//   },
//   stateRow: {
//     paddingVertical: 20,
//     alignItems: "center",
//   },
//   stateText: {
//     marginTop: 8,
//     fontSize: 13,
//     color: "#55625A",
//   },
//   errorText: {
//     color: "#DC2626",
//   },
//   retryText: {
//     marginTop: 8,
//     fontSize: 13,
//     fontWeight: "600",
//     color: "#0E7A43",
//   },
// });



// src/screens/Home/components/NearYouList.jsx
import React, { useEffect, useMemo, useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import NearYouCard from "./NearYouCard";
import { API_BASE_URL as BASE_URL, apiGet, resolveImageUrl } from "../../../../config/api";


const API_BASE_URL = BASE_URL

// Fallback assets
const FALLBACK_SHOP_IMAGE = require("../../../../../assets/images/shopCard.png");
const FALLBACK_OWNER_AVATAR = require("../../../../../assets/images/owner-avatar.png");
const THUMBS_UP_ICON = require("../../../../../assets/icons/thumbs-up.png");
const THUMBS_DOWN_ICON = require("../../../../../assets/icons/thumbs-down.png");

const resolveUrl = (base, maybePath) => {
  if (!maybePath || typeof maybePath !== "string") return null;
  if (maybePath.startsWith("http")) return maybePath;
  return `${base}${maybePath.startsWith("/") ? "" : "/"}${maybePath}`;
};

export default function NearYouList({
  navigation,
  // ✅ Location props from parent (HomeScreen)
  userLatitude,
  userLongitude,
  locationLoading = false,
  hasLocationPermission = false,
  isDefaultLocation = true,
  onRefreshLocation,
  // Optional override from parent if searching
  overrideData = null,
  overrideLoading = null,
  searchValue = "",
  refreshKey = 0, // bumped by HomeScreen pull-to-refresh
}) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [shopsRaw, setShopsRaw] = useState([]);

  // ✅ Fetch shops when location changes
  // silent = pull-to-refresh: keep the current cards (no skeleton swap, no wipe on error)
  const fetchShops = useCallback(async ({ silent = false } = {}) => {
    // Wait for location to be ready
    if (locationLoading) return;

    try {
      if (!silent) {
        setLoading(true);
        setError("");
      }

      let url;
      let isNearbySearch = false;

      // Use nearby endpoint if we have valid coordinates and permission
      if (hasLocationPermission && !isDefaultLocation && userLatitude && userLongitude) {
        url = `${API_BASE_URL}/api/shops/nearby?lat=${userLatitude}&lng=${userLongitude}&maxDistanceKm=50&limit=10`;
        isNearbySearch = true;
      } else if (userLatitude && userLongitude) {
        // Use default location for nearby search
        url = `${API_BASE_URL}/api/shops/nearby?lat=${userLatitude}&lng=${userLongitude}&maxDistanceKm=100&limit=10`;
        isNearbySearch = true;
      } else {
        // Fallback to regular list
        url = `${API_BASE_URL}/api/shops?status=active&limit=10`;
      }

      const res = await fetch(url);
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json?.message || "Failed to load shops.");
      }

      const list = json?.data || json?.shops || [];

      // If nearby search returned empty, try regular list
      if (isNearbySearch && (!list || list.length === 0)) {
        console.log("No nearby shops, fetching all active shops...");
        const fallbackRes = await fetch(
          `${API_BASE_URL}/api/shops?status=active&limit=10`
        );
        const fallbackJson = await fallbackRes.json();

        if (fallbackRes.ok) {
          const fallbackList = fallbackJson?.data || [];
          setShopsRaw(Array.isArray(fallbackList) ? fallbackList : []);
          return;
        }
      }

      setShopsRaw(Array.isArray(list) ? list : []);
    } catch (e) {
      if (silent) { console.warn("Near-you refresh failed:", e?.message); return; }
      console.error("Fetch shops error:", e);
      setError(e.message || "Failed to load shops.");
      setShopsRaw([]);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [userLatitude, userLongitude, locationLoading, hasLocationPermission, isDefaultLocation]);

  // ✅ Fetch shops when location is available
  useEffect(() => {
    if (!locationLoading && userLatitude && userLongitude) {
      fetchShops();
    }
  }, [fetchShops, locationLoading, userLatitude, userLongitude]);

  // Pull-to-refresh from HomeScreen
  useEffect(() => {
    if (refreshKey > 0 && !locationLoading) fetchShops({ silent: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  // Retry handler
  const handleRetry = useCallback(async () => {
    if (onRefreshLocation) {
      await onRefreshLocation();
    }
    await fetchShops();
  }, [onRefreshLocation, fetchShops]);

  // Map backend data -> NearYouCard item shape
  // Choose source list: when user is actively searching prefer the local nearby list (shopsRaw)
  // so searches are performed against the nearby results, not global overrideData.
  const effectiveShops = (String(searchValue || "").trim())
    ? shopsRaw
    : (overrideData && Array.isArray(overrideData) ? overrideData : shopsRaw);

  // If searchValue provided, filter the nearby list locally
  const filteredShops = useMemo(() => {
    const term = String(searchValue || "").trim();
    if (!term) return effectiveShops;
    const regex = new RegExp(term, "i");
    return (effectiveShops || []).filter((shop) => {
      if (!shop) return false;
      const name = String(shop.shopName || shop.name || "");
      const owner = String((shop.merchant && shop.merchant.fullName) || (shop.merchant && shop.merchant.name) || "");
      return regex.test(name) || regex.test(owner);
    });
  }, [effectiveShops, searchValue]);

  const listData = useMemo(() => {
    return (filteredShops || []).map((shop) => {
      // Handle image URL
      const imageUrl = resolveUrl(API_BASE_URL, shop?.shopFrontPhoto);

      // Get owner info from merchant if populated
      const ownerName = shop?.merchant?.fullName || "Shop Owner";
      const ownerAvatarUrl = resolveUrl(API_BASE_URL, shop?.merchant?.avatar);

      // Get first brand logo for owner avatar fallback
      const brandLogo = shop?.brands?.[0]?.logo;
      const brandLogoUrl = resolveUrl(API_BASE_URL, brandLogo);

      // Format distance if available (from nearby endpoint)
      const distanceText = shop?.distanceKm
        ? `${shop.distanceKm.toFixed(1)} km away`
        : null;

      // Build location text
      let locationText = shop?.industrialAreaName || "";
      if (!locationText && shop?.fullAddress) {
        locationText = shop.fullAddress;
      }
      if (!locationText && shop?.location?.formattedAddress) {
        locationText = shop.location.formattedAddress;
      }
      if (distanceText) {
        locationText = distanceText + (locationText ? ` • ${locationText}` : "");
      }

      // Check verification status
      const isVerified = shop?.documentationStatus === "verified";
      return {
        // IDs
        id: String(shop?._id || shop?.id),

        // Basic info
        name: shop?.shopName || "Shop",
        businessType: shop?.businessType || "",
        shortDescription: shop?.shortDescription || "",

        // Image
        image: imageUrl ? { uri: imageUrl } : FALLBACK_SHOP_IMAGE,

        // Stats
        reviews: shop?.reviewCount ?? 0,
        likes: shop?.likesCount ?? 0,
        dislikes: shop?.dislikesCount ?? 0,

        // Location
        location: locationText || "Location not available",
        distanceKm: shop?.distanceKm || null,

        // Coordinates (for map/navigation)
        coordinates: shop?.location?.coordinates
          ? {
              longitude: shop.location.coordinates[0],
              latitude: shop.location.coordinates[1],
            }
          : null,

        // Owner info
        ownerName: ownerName,
        ownerAvatar: ownerAvatarUrl
          ? { uri: ownerAvatarUrl }
          : brandLogoUrl
          ? { uri: brandLogoUrl }
          : FALLBACK_OWNER_AVATAR,
        isVerified: isVerified,

        // Icons
        thumbsUp: THUMBS_UP_ICON,
        thumbsDown: THUMBS_DOWN_ICON,

        // Ratings (for detail page)
        avgAmenitiesRating: shop?.avgAmenitiesRating ?? 0,
        avgCommunicationRating: shop?.avgCommunicationRating ?? 0,
        avgValueForMoneyRating: shop?.avgValueForMoneyRating ?? 0,
        avgHygieneRating: shop?.avgHygieneRating ?? 0,

        // Contact
        contactPhone: shop?.contactPhone || "",
        fullAddress: shop?.fullAddress || "",

        // Brands & Categories
      
        brands: shop?.brands || [],
        industrialAreas: shop?.industrialAreas || [],

        // Raw data for detail page
        raw: shop,
      };
    });
  }, [filteredShops]);

  // ✅ Handle "See All" press with actual user location
  const handleSeeAll = useCallback(() => {
    navigation.navigate("FilterResultScreen", {
      listType: "nearby",
      lat: userLatitude,
      lng: userLongitude,
    });
  }, [navigation, userLatitude, userLongitude]);

  // ✅ Show loading while getting location
  const isLoading = overrideLoading !== null ? overrideLoading : (locationLoading || loading);

  return (
    <View>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>{t('home.near_you_section_title')}</Text>
        {listData.length > 0 && (
          <TouchableOpacity
            style={styles.seeAllBtn}
            activeOpacity={0.7}
            onPress={handleSeeAll}
          >
            <Text style={styles.seeAllText}>{t('common.see_all')}</Text>
            <Ionicons name="chevron-forward" size={16} color="#0E7A43" />
          </TouchableOpacity>
        )}
      </View>

      {/* ✅ Location status indicator */}
      {isDefaultLocation && !locationLoading && (
        <TouchableOpacity
          style={styles.locationWarning}
          onPress={onRefreshLocation}
          activeOpacity={0.8}
        >
          <Ionicons name="location-outline" size={16} color="#92400E" />
          <Text style={styles.locationWarningText}>
            {t('home.enable_location_for_results')}
          </Text>
          <Ionicons name="refresh-outline" size={14} color="#92400E" />
        </TouchableOpacity>
      )}

      {isLoading ? (
        <View style={styles.stateRow}>
          <ActivityIndicator size="small" color="#0E7A43" />
          <Text style={styles.stateText}>
            {locationLoading ? t('home.getting_location') : t('home.finding_shops')}
          </Text>
        </View>
      ) : error ? (
        <View style={styles.stateRow}>
          <Text style={[styles.stateText, styles.errorText]}>{error}</Text>
          <TouchableOpacity activeOpacity={0.8} onPress={handleRetry}>
            <Text style={styles.retryText}>{t('home.tap_to_retry')}</Text>
          </TouchableOpacity>
        </View>
      ) : listData.length === 0 ? (
        <View style={styles.stateRow}>
          <Ionicons name="storefront-outline" size={32} color="#C6D2CA" />
          <Text style={styles.stateText}>{t('home.no_shops_nearby')}</Text>
          <TouchableOpacity activeOpacity={0.8} onPress={handleRetry}>
            <Text style={styles.retryText}>{t('home.refresh')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          {/* ✅ Show location source indicator */}
          {hasLocationPermission && !isDefaultLocation && (
            <View style={styles.locationSuccessRow}>
              <Ionicons name="location" size={14} color="#0E7A43" />
              <Text style={styles.locationSuccessText}>
                {t('home.showing_shops_near_you', { count: listData.length })}
              </Text>
            </View>
          )}

          <FlatList
            data={listData}
            showsVerticalScrollIndicator={false}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <NearYouCard item={item} navigation={navigation} />
            )}
            ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
            scrollEnabled={false}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 6,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#0D1210",
  },
  seeAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    paddingLeft: 8,
    marginBottom: 8,
  },
  seeAllText: {
    color: "#0E7A43",
    fontSize: 13,
    fontWeight: "600",
    marginRight: 2,
  },
  // ✅ Location warning styles
  locationWarning: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FEF3C7",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  locationWarningText: {
    flex: 1,
    marginLeft: 8,
    fontSize: 12,
    color: "#92400E",
    fontWeight: "500",
  },
  // ✅ Location success styles
  locationSuccessRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  locationSuccessText: {
    marginLeft: 6,
    fontSize: 12,
    color: "#0E7A43",
    fontWeight: "500",
  },
  stateRow: {
    paddingVertical: 30,
    alignItems: "center",
  },
  stateText: {
    marginTop: 8,
    fontSize: 13,
    color: "#55625A",
  },
  errorText: {
    color: "#DC2626",
  },
  retryText: {
    marginTop: 8,
    fontSize: 13,
    fontWeight: "600",
    color: "#0E7A43",
  },
});