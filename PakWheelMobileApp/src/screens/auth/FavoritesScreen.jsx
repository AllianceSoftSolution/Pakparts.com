// // src/screens/FavoritesScreen.jsx
// import React, { useCallback, useMemo, useState } from "react";
// import {
//   View,
//   Text,
//   StyleSheet,
//   TouchableOpacity,
//   FlatList,
//   Image,
//   StatusBar,
//   Pressable,
//   RefreshControl,
// } from "react-native";
// import { Ionicons, Feather, FontAwesome } from "@expo/vector-icons";
// import { SafeAreaView } from "react-native-safe-area-context";
// import AsyncStorage from "@react-native-async-storage/async-storage";
// import { useFocusEffect } from "@react-navigation/native";

// import LogoHeader from "../../components/common/LogoHeader";
// import BottomTab from "../auth/Home/components/BottomTab";
// import TopBar from "../auth/Home/components/TopBar";
// const FALLBACK_OWNER_AVATAR = require("../../../assets/images/owner-avatar.png");

// // ✅ Must match NearYouCard
// const FAVORITES_KEY = "spareparts:favorites:v1";

// async function getFavorites() {
//   try {
//     const raw = await AsyncStorage.getItem(FAVORITES_KEY);
//     const parsed = raw ? JSON.parse(raw) : [];
//     return Array.isArray(parsed) ? parsed : [];
//   } catch {
//     return [];
//   }
// }

// async function setFavorites(list) {
//   await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(list || []));
// }

// async function removeFavoriteById(id) {
//   const favs = await getFavorites();
//   const next = favs.filter((x) => String(x?.id) !== String(id));
//   await setFavorites(next);
//   return next;
// }

// const resolveImageSource = (item) => {
//   if (!item) return null;

//   if (typeof item.image === "number") return item.image;
//   if (item.image && typeof item.image === "object" && item.image.uri) return item.image;
//   if (typeof item.image === "string") return { uri: item.image };
//   if (item.imageUri && typeof item.imageUri === "string") return { uri: item.imageUri };

//   return null;
// };

// export default function FavoritesScreen({ navigation }) {
//   // ✅ Search state
//   const [search, setSearch] = useState("");
//   const [favorites, setFavoritesState] = useState([]);
//   const [refreshing, setRefreshing] = useState(false);

//   const loadFavorites = useCallback(async () => {
//     const list = await getFavorites();
//     // Newest first
//     const sorted = [...list].sort((a, b) => (b?.createdAt || 0) - (a?.createdAt || 0));
//     setFavoritesState(sorted);
//   }, []);

//   // Refresh whenever screen comes into focus
//   useFocusEffect(
//     useCallback(() => {
//       loadFavorites();
//       // ✅ Clear search when screen focuses (optional)
//       // setSearch("");
//     }, [loadFavorites])
//   );

//   const onRefresh = useCallback(async () => {
//     setRefreshing(true);
//     try {
//       await loadFavorites();
//     } finally {
//       setRefreshing(false);
//     }
//   }, [loadFavorites]);

//   // ✅ Enhanced filtering - searches by name, location, businessType, brands
//   const filtered = useMemo(() => {
//     const q = String(search || "").trim().toLowerCase();
//     if (!q) return favorites;

//     return favorites.filter((x) => {
//       // Search in multiple fields
//       const name = String(x?.name || "").toLowerCase();
//       const location = String(x?.location || "").toLowerCase();
//       const businessType = String(x?.businessType || "").toLowerCase();
//       const ownerName = String(x?.ownerName || x?.raw?.merchant?.fullName || "").toLowerCase();
      
//       // ✅ Also search in brands array
//       const brands = x?.raw?.brands || x?.brands || [];
//       const brandNames = brands
//         .map((b) => String(b?.name || b || "").toLowerCase())
//         .join(" ");

//       // ✅ Search in industrial areas
//       const areas = x?.raw?.industrialAreas || x?.industrialAreas || [];
//       const areaNames = areas
//         .map((a) => String(a?.name || a || "").toLowerCase())
//         .join(" ");

//       return (
//         name.includes(q) ||
//         location.includes(q) ||
//         businessType.includes(q) ||
//         ownerName.includes(q) ||
//         brandNames.includes(q) ||
//         areaNames.includes(q)
//       );
//     });
//   }, [favorites, search]);

//   // ✅ Check if we're showing search results with no matches
//   const isSearching = search.trim().length > 0;
//   const hasNoSearchResults = isSearching && filtered.length === 0;
//   const hasNoFavorites = !isSearching && favorites.length === 0;

//   const goToDetails = useCallback(
//     (favItem) => {
//       navigation.navigate("ShopDetailsScreen", {
//         shopId: favItem.id || favItem._id,
//         shopData: favItem.raw || favItem,
//         showButtons: false,
//       });
//     },
//     [navigation]
//   );

//   const goToReviews = useCallback(
//     (favItem) => {
//       navigation.navigate("ShopLikesReviewsScreen", {
//         shopId: favItem.id,
//         shopName: favItem.name,
//       });
//     },
//     [navigation]
//   );

//   const onUnfavorite = useCallback(async (favItem) => {
//     const next = await removeFavoriteById(favItem.id);
//     const sorted = [...next].sort((a, b) => (b?.createdAt || 0) - (a?.createdAt || 0));
//     setFavoritesState(sorted);
//   }, []);

//   // ✅ Handle search change
//   const handleSearchChange = useCallback((text) => {
//     setSearch(text);
//   }, []);

//   // ✅ Clear search
//   const handleClearSearch = useCallback(() => {
//     setSearch("");
//   }, []);

//   // ✅ Empty state component
//   const renderEmptyComponent = useCallback(() => {
//     // No search results
//     if (hasNoSearchResults) {
//       return (
//         <View style={styles.emptyWrap}>
//           <View style={styles.emptyIcon}>
//             <Ionicons name="search-outline" size={20} color="#0D1210" />
//           </View>
//           <Text style={styles.emptyTitle}>No results found</Text>
//           <Text style={styles.emptySub}>
//             No favorites match "{search}".{"\n"}
//             Try a different search term.
//           </Text>
//           <TouchableOpacity
//             style={styles.clearSearchBtn}
//             onPress={handleClearSearch}
//             activeOpacity={0.8}
//           >
//             <Text style={styles.clearSearchBtnText}>Clear Search</Text>
//           </TouchableOpacity>
//         </View>
//       );
//     }

//     // No favorites at all
//     if (hasNoFavorites) {
//       return (
//         <View style={styles.emptyWrap}>
//           <View style={styles.emptyIcon}>
//             <Ionicons name="heart-outline" size={20} color="#0D1210" />
//           </View>
//           <Text style={styles.emptyTitle}>No favorites yet</Text>
//           <Text style={styles.emptySub}>
//             Tap the heart icon on a shop to add it to your favorites.
//           </Text>
//           <TouchableOpacity
//             style={styles.browseBtn}
//             onPress={() => navigation.navigate("Home")}
//             activeOpacity={0.8}
//           >
//             <Text style={styles.browseBtnText}>Browse Shops</Text>
//           </TouchableOpacity>
//         </View>
//       );
//     }

//     return null;
//   }, [hasNoSearchResults, hasNoFavorites, search, handleClearSearch, navigation]);

//   return (
//     <SafeAreaView style={styles.safeArea}>
//       <StatusBar barStyle="dark-content" />
//       <View style={styles.root}>
//         <LogoHeader />

//         <Text style={styles.title}>Favorites</Text>

//         {/* ✅ TopBar with search integration */}
//         <View style={styles.topBarWrap}>
//           <TopBar
//             navigation={navigation}
//             showFilter={false} // Hide filter on favorites screen
//             searchValue={search}
//             onSearchChange={handleSearchChange}
//             searchPlaceholder="Search favorites..."
//           />
//         </View>

//         {/* ✅ Search results count (optional) */}
//         {isSearching && filtered.length > 0 && (
//           <View style={styles.resultsCountRow}>
//             <Text style={styles.resultsCountText}>
//               {filtered.length} result{filtered.length !== 1 ? "s" : ""} for "{search}"
//             </Text>
//             <TouchableOpacity onPress={handleClearSearch}>
//               <Text style={styles.clearText}>Clear</Text>
//             </TouchableOpacity>
//           </View>
//         )}

//         <FlatList
//           data={filtered}
//           keyExtractor={(item, idx) => String(item?.id || idx)}
//           showsVerticalScrollIndicator={false}
//           contentContainerStyle={[
//             styles.listContent,
//             // Add extra padding if list is empty
//             (hasNoSearchResults || hasNoFavorites) && styles.listContentEmpty,
//           ]}
//           ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
//           refreshControl={
//             <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
//           }
//           renderItem={({ item }) => (
//             <FavoriteNearYouCard
//               item={item}
//               searchQuery={search} // Pass for highlighting (optional)
//               onPress={() => goToDetails(item)}
//               onReviewsPress={() => goToReviews(item)}
//               onToggleFavorite={() => onUnfavorite(item)}
//             />
//           )}
//           ListEmptyComponent={renderEmptyComponent}
//           // Performance
//           removeClippedSubviews
//           initialNumToRender={8}
//           maxToRenderPerBatch={8}
//           windowSize={5}
//         />

//         <BottomTab navigation={navigation} />
//       </View>
//     </SafeAreaView>
//   );
// }

// /**
//  * Card UI: kept very close to NearYouCard "manner"
//  */
// function FavoriteNearYouCard({ 
//   item, 
//   onPress, 
//   onReviewsPress, 
//   onToggleFavorite,
//   searchQuery = "", 
// }) {
//   const img = resolveImageSource(item);

//   const distanceLine = useMemo(() => {
//     const a = String(item?.location || "").trim();
//     const km = typeof item?.distanceKm === "number" ? item.distanceKm.toFixed(1) : null;

//     if (a && km) return `${a} · ${km} km`;
//     if (a) return a;
//     if (km) return `${km} km`;
//     return "Location not available";
//   }, [item]);

//   const ownerName = item?.ownerName || item?.raw?.merchant?.fullName || "Owner";
//   const verified = !!(item?.isVerified || item?.verified);

//   // ✅ Get brand names for display
//   const brandNames = useMemo(() => {
//     const brands = item?.raw?.brands || item?.brands || [];
//     return brands
//       .slice(0, 3)
//       .map((b) => b?.name || b)
//       .filter(Boolean)
//       .join(", ");
//   }, [item]);

//   return (
//     <TouchableOpacity style={styles.card} activeOpacity={0.9} onPress={onPress}>
//       {/* Image */}
//       <View style={styles.imageWrap}>
//         {img ? (
//           <Image source={img} style={styles.image} />
//         ) : (
//           <View style={styles.imagePlaceholder}>
//             <Ionicons name="storefront-outline" size={32} color="#7B8880" />
//           </View>
//         )}

//         {/* Heart (remove from favorites) */}
//         <Pressable
//           style={styles.heartBtn}
//           onPress={(e) => {
//             e?.stopPropagation?.();
//             onToggleFavorite && onToggleFavorite();
//           }}
//         >
//           <FontAwesome name="heart" size={18} color="#EF4444" />
//         </Pressable>

//         {/* Distance Badge */}
//         {typeof item?.distanceKm === "number" ? (
//           <View style={styles.distanceBadge}>
//             <Feather name="navigation" size={10} color="#fff" />
//             <Text style={styles.distanceText}>{item.distanceKm.toFixed(1)} km</Text>
//           </View>
//         ) : null}
//       </View>

//       {/* Body */}
//       <View style={styles.body}>
//         <View style={styles.titleRow}>
//           <Text style={styles.name} numberOfLines={1}>
//             {item?.name}
//           </Text>

//           <TouchableOpacity activeOpacity={0.7} onPress={onReviewsPress}>
//             <Text style={styles.reviewsText}>
//               ({item?.reviews || item?.reviewsCount || 0} review
//               {(item?.reviews || item?.reviewsCount || 0) !== 1 ? "s" : ""})
//             </Text>
//           </TouchableOpacity>
//         </View>

//         {item?.businessType ? (
//           <Text style={styles.businessType} numberOfLines={1}>
//             {item.businessType}
//           </Text>
//         ) : null}

//         {/* ✅ Show brand names if available */}
//         {brandNames ? (
//           <Text style={styles.brandsText} numberOfLines={1}>
//             Brands: {brandNames}
//           </Text>
//         ) : null}

//         <View style={styles.locationRow}>
//           <Feather name="map-pin" size={14} color="#9A9A9A" />
//           <Text style={styles.locationText} numberOfLines={1}>
//             {distanceLine}
//           </Text>
//         </View>

//         <View style={styles.ownerRow}>
//           <View style={styles.avatar}>
//             {/* <Ionicons name="person" size={16} color="#55625A" /> */}
//              <Image source={FALLBACK_OWNER_AVATAR} style={styles.avatar} />
//           </View>

//           <View style={styles.ownerInfo}>
//             <Text style={styles.ownerName} numberOfLines={1}>
//               {ownerName}
//             </Text>

//             {verified ? (
//               <View style={styles.verifiedRow}>
//                 <Ionicons
//                   name="checkmark-circle"
//                   size={12}
//                   color="#0E7A43"
//                   style={{ marginRight: 4 }}
//                 />
//                 <Text style={styles.verifiedText}>Verified</Text>
//               </View>
//             ) : (
//               <Text style={styles.unverifiedText}>Unverified</Text>
//             )}
//           </View>

//           <View style={styles.statsContainer}>
//             <View style={styles.statItem}>
//               <Ionicons name="thumbs-up" size={16} color="#0E7A43" />
//               <Text style={styles.likeCount}>{item?.likes ?? 0}</Text>
//             </View>

//             <Text style={styles.statDivider}>|</Text>

//             <View style={styles.statItem}>
//               <Ionicons name="thumbs-down" size={16} color="#DC2626" />
//               <Text style={styles.dislikeCount}>{item?.dislikes ?? 0}</Text>
//             </View>
//           </View>
//         </View>
//       </View>
//     </TouchableOpacity>
//   );
// }

// const styles = StyleSheet.create({
//   safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
//   root: { flex: 1, backgroundColor: "#FFFFFF" },

//   title: {
//     fontSize: 18,
//     fontWeight: "600",
//     textAlign: "center",
//     color: "#0D1210",
//     marginBottom: 12,
//   },

//   topBarWrap: {
//     paddingHorizontal: 16,
//     marginBottom: 10,
//   },
//     avatar: {
//     width: 38,
//     height: 38,
//     borderRadius: 19,
//     backgroundColor: "#D9E2DC",
//   },

//   // ✅ Results count row
//   resultsCountRow: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//     paddingHorizontal: 16,
//     marginBottom: 10,
//   },
//   resultsCountText: {
//     fontSize: 13,
//     color: "#55625A",
//     fontWeight: "500",
//   },
//   clearText: {
//     fontSize: 13,
//     color: "#0E7A43",
//     fontWeight: "600",
//   },

//   listContent: {
//     paddingHorizontal: 16,
//     paddingBottom: 120,
//   },
//   listContentEmpty: {
//     flexGrow: 1,
//   },

//   // Card (NearYou-like)
//   card: {
//     backgroundColor: "#fff",
//     borderRadius: 12,
//     overflow: "hidden",
//     borderWidth: 1,
//     borderColor: "#EFF4F1",
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 8 },
//     shadowOpacity: 0.06,
//     shadowRadius: 18,
//     elevation: 2,
//   },
//   imageWrap: {
//     width: "100%",
//     height: 140,
//     backgroundColor: "#EEE",
//   },
//   imagePlaceholder: {
//     width: "100%",
//     height: "100%",
//     backgroundColor: "#D9E2DC",
//     justifyContent: "center",
//     alignItems: "center",
//   },
//   image: {
//     width: "100%",
//     height: "100%",
//     resizeMode: "cover",
//   },
//   heartBtn: {
//     position: "absolute",
//     right: 12,
//     top: 12,
//     width: 34,
//     height: 34,
//     borderRadius: 10,
//     backgroundColor: "rgba(255,255,255,0.85)",
//     justifyContent: "center",
//     alignItems: "center",
//   },
//   distanceBadge: {
//     position: "absolute",
//     left: 12,
//     top: 12,
//     flexDirection: "row",
//     alignItems: "center",
//     backgroundColor: "rgba(0,0,0,0.6)",
//     paddingHorizontal: 8,
//     paddingVertical: 4,
//     borderRadius: 12,
//     gap: 4,
//   },
//   distanceText: {
//     color: "#fff",
//     fontSize: 11,
//     fontWeight: "600",
//   },

//   body: { padding: 12 },
//   titleRow: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//   },
//   name: {
//     fontSize: 15,
//     fontWeight: "600",
//     color: "#0D1210",
//     flex: 1,
//     marginRight: 8,
//   },
//   reviewsText: {
//     fontSize: 12,
//     color: "#0E7A43",
//     textDecorationLine: "none",
//   },
//   businessType: {
//     fontSize: 12,
//     color: "#55625A",
//     marginTop: 2,
//   },
//   // ✅ Brands text
//   brandsText: {
//     fontSize: 11,
//     color: "#7B8880",
//     marginTop: 4,
//     fontStyle: "italic",
//   },
//   locationRow: {
//     flexDirection: "row",
//     alignItems: "center",
//     marginTop: 8,
//   },
//   locationText: {
//     marginLeft: 6,
//     color: "#9A9A9A",
//     fontSize: 13,
//     flex: 1,
//   },

//   ownerRow: {
//     flexDirection: "row",
//     alignItems: "center",
//     marginTop: 12,
//   },
//   avatar: {
//     width: 38,
//     height: 38,
//     borderRadius: 19,
//     backgroundColor: "#D9E2DC",
//     justifyContent: "center",
//     alignItems: "center",
//   },
//   ownerInfo: {
//     marginLeft: 8,
//     flex: 1,
//   },
//   ownerName: {
//     fontSize: 13,
//     fontWeight: "600",
//     color: "#0D1210",
//   },
//   verifiedRow: { flexDirection: "row", alignItems: "center", marginTop: 2 },
//   verifiedText: { color: "#9A9A9A", fontSize: 11 },
//   unverifiedText: { color: "#9A9A9A", fontSize: 11, marginTop: 2 },

//   statsContainer: { flexDirection: "row", alignItems: "center", gap: 6 },
//   statItem: { flexDirection: "row", alignItems: "center", gap: 4 },
//   statDivider: { color: "#C6D2CA", fontSize: 14 },
//   likeCount: { color: "#1BC35E", fontWeight: "600", fontSize: 13 },
//   dislikeCount: { color: "#FF6B6B", fontWeight: "600", fontSize: 13 },

//   // Empty states
//   emptyWrap: {
//     marginTop: 30,
//     backgroundColor: "#EFF4F1",
//     borderRadius: 16,
//     padding: 20,
//     alignItems: "center",
//   },
//   emptyIcon: {
//     width: 48,
//     height: 48,
//     borderRadius: 24,
//     backgroundColor: "#FFFFFF",
//     justifyContent: "center",
//     alignItems: "center",
//     marginBottom: 12,
//   },
//   emptyTitle: { 
//     fontSize: 16, 
//     fontWeight: "700", 
//     color: "#0D1210",
//     marginBottom: 6,
//   },
//   emptySub: {
//     fontSize: 13,
//     fontWeight: "500",
//     color: "#55625A",
//     textAlign: "center",
//     lineHeight: 20,
//   },
//   // ✅ Clear search button
//   clearSearchBtn: {
//     marginTop: 16,
//     backgroundColor: "#0D1210",
//     paddingHorizontal: 20,
//     paddingVertical: 10,
//     borderRadius: 10,
//   },
//   clearSearchBtnText: {
//     color: "#FFFFFF",
//     fontSize: 13,
//     fontWeight: "600",
//   },
//   // ✅ Browse shops button
//   browseBtn: {
//     marginTop: 16,
//     backgroundColor: "#0E7A43",
//     paddingHorizontal: 20,
//     paddingVertical: 10,
//     borderRadius: 10,
//   },
//   browseBtnText: {
//     color: "#FFFFFF",
//     fontSize: 13,
//     fontWeight: "600",
//   },
// });

// src/screens/FavoritesScreen.jsx
import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  StatusBar,
  Pressable,
  RefreshControl,
} from "react-native";
import useRefresh, { REFRESH_COLORS } from "../../hooks/useRefresh";
import { Ionicons, Feather, FontAwesome } from "@expo/vector-icons";
// ✅ Import used for dynamic edge handling
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "@react-navigation/native";

import LogoHeader from "../../components/common/LogoHeader";
import BottomTab from "../auth/Home/components/BottomTab";
import TopBar from "../auth/Home/components/TopBar";
import { useTranslation } from "react-i18next";

const FALLBACK_OWNER_AVATAR = require("../../../assets/images/owner-avatar.png");

// ✅ Must match NearYouCard
const FAVORITES_KEY = "spareparts:favorites:v1";

async function getFavorites() {
  try {
    const raw = await AsyncStorage.getItem(FAVORITES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function setFavorites(list) {
  await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(list || []));
}

async function removeFavoriteById(id) {
  const favs = await getFavorites();
  const next = favs.filter((x) => String(x?.id) !== String(id));
  await setFavorites(next);
  return next;
}

const resolveImageSource = (item) => {
  if (!item) return null;
  if (typeof item.image === "number") return item.image;
  if (item.image && typeof item.image === "object" && item.image.uri) return item.image;
  if (typeof item.image === "string") return { uri: item.image };
  if (item.imageUri && typeof item.imageUri === "string") return { uri: item.imageUri };
  return null;
};

export default function FavoritesScreen({ navigation }) {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [favorites, setFavoritesState] = useState([]);
  const loadFavorites = useCallback(async () => {
    const list = await getFavorites();
    const sorted = [...list].sort((a, b) => (b?.createdAt || 0) - (a?.createdAt || 0));
    setFavoritesState(sorted);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadFavorites();
    }, [loadFavorites])
  );

  const { refreshing, onRefresh } = useRefresh(loadFavorites);

  const filtered = useMemo(() => {
    const q = String(search || "").trim().toLowerCase();
    if (!q) return favorites;

    return favorites.filter((x) => {
      const name = String(x?.name || "").toLowerCase();
      const location = String(x?.location || "").toLowerCase();
      const businessType = String(x?.businessType || "").toLowerCase();
      const ownerName = String(x?.ownerName || x?.raw?.merchant?.fullName || "").toLowerCase();
      
      const brands = x?.raw?.brands || x?.brands || [];
      const brandNames = brands.map((b) => String(b?.name || b || "").toLowerCase()).join(" ");

      const areas = x?.raw?.industrialAreas || x?.industrialAreas || [];
      const areaNames = areas.map((a) => String(a?.name || a || "").toLowerCase()).join(" ");

      return (
        name.includes(q) ||
        location.includes(q) ||
        businessType.includes(q) ||
        ownerName.includes(q) ||
        brandNames.includes(q) ||
        areaNames.includes(q)
      );
    });
  }, [favorites, search]);

  const isSearching = search.trim().length > 0;
  const hasNoSearchResults = isSearching && filtered.length === 0;
  const hasNoFavorites = !isSearching && favorites.length === 0;

  const goToDetails = useCallback((favItem) => {
    navigation.navigate("ShopDetailsScreen", {
      shopId: favItem.id || favItem._id,
      shopData: favItem.raw || favItem,
      showButtons: false,
    });
  }, [navigation]);

  const goToReviews = useCallback((favItem) => {
    navigation.navigate("ShopLikesReviewsScreen", {
      shopId: favItem.id,
      shopName: favItem.name,
    });
  }, [navigation]);

  const onUnfavorite = useCallback(async (favItem) => {
    const next = await removeFavoriteById(favItem.id);
    const sorted = [...next].sort((a, b) => (b?.createdAt || 0) - (a?.createdAt || 0));
    setFavoritesState(sorted);
  }, []);

  const handleSearchChange = useCallback((text) => setSearch(text), []);
  const handleClearSearch = useCallback(() => setSearch(""), []);

  const renderEmptyComponent = useCallback(() => {
    if (hasNoSearchResults) {
      return (
        <View style={styles.emptyWrap}>
          <View style={styles.emptyIcon}><Ionicons name="search-outline" size={20} color="#0D1210" /></View>
          <Text style={styles.emptyTitle}>{t('favorites.no_results')}</Text>
          <Text style={styles.emptySub}>{t('favorites.no_results_message', { search })}</Text>
          <TouchableOpacity style={styles.clearSearchBtn} onPress={handleClearSearch}><Text style={styles.clearSearchBtnText}>{t('favorites.clear_search')}</Text></TouchableOpacity>
        </View>
      );
    }
    if (hasNoFavorites) {
      return (
        <View style={styles.emptyWrap}>
          <View style={styles.emptyIcon}><Ionicons name="heart-outline" size={20} color="#0D1210" /></View>
          <Text style={styles.emptyTitle}>{t('favorites.no_favorites')}</Text>
          <Text style={styles.emptySub}>{t('favorites.no_favorites_message')}</Text>
          <TouchableOpacity style={styles.browseBtn} onPress={() => navigation.navigate("Home")}><Text style={styles.browseBtnText}>{t('favorites.browse_shops')}</Text></TouchableOpacity>
        </View>
      );
    }
    return null;
  }, [hasNoSearchResults, hasNoFavorites, search, handleClearSearch, navigation]);

  return (
    // ✅ Use edges to prevent double-padding. BottomTab handles the bottom inset.
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.root}>
        <LogoHeader />
        <Text style={styles.title}>{t('favorites.title')}</Text>

        <View style={styles.topBarWrap}>
          <TopBar
            navigation={navigation}
            showFilter={false}
            searchValue={search}
            onSearchChange={handleSearchChange}
            searchPlaceholder={t('favorites.search_placeholder')}
          />
        </View>

        {isSearching && filtered.length > 0 && (
          <View style={styles.resultsCountRow}>
            <Text style={styles.resultsCountText}>{t('favorites.results_count', { count: filtered.length, search })}</Text>
            <TouchableOpacity onPress={handleClearSearch}><Text style={styles.clearText}>{t('favorites.clear')}</Text></TouchableOpacity>
          </View>
        )}

        <FlatList
          data={filtered}
          keyExtractor={(item, idx) => String(item?.id || idx)}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
          refreshControl={<RefreshControl {...REFRESH_COLORS} refreshing={refreshing} onRefresh={onRefresh} />}
          renderItem={({ item }) => (
            <FavoriteNearYouCard
              item={item}
              onPress={() => goToDetails(item)}
              onReviewsPress={() => goToReviews(item)}
              onToggleFavorite={() => onUnfavorite(item)}
            />
          )}
          ListEmptyComponent={renderEmptyComponent}
          removeClippedSubviews
        />

        {/* ✅ Tab bar stays fixed at bottom above system buttons */}
        <BottomTab navigation={navigation} />
      </View>
    </SafeAreaView>
  );
}

function FavoriteNearYouCard({ item, onPress, onReviewsPress, onToggleFavorite }) {
  const { t } = useTranslation();
  const img = resolveImageSource(item);
  const distanceLine = useMemo(() => {
    const a = String(item?.location || "").trim();
    const km = typeof item?.distanceKm === "number" ? item.distanceKm.toFixed(1) : null;
    if (a && km) return `${a} · ${km} km`;
    return a || (km ? `${km} km` : "Location not available");
  }, [item]);

  const ownerName = item?.ownerName || item?.raw?.merchant?.fullName || "Owner";
  const verified = !!(item?.isVerified || item?.verified);
  const brandNames = useMemo(() => (item?.raw?.brands || item?.brands || []).slice(0, 3).map((b) => b?.name || b).filter(Boolean).join(", "), [item]);

  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.9} onPress={onPress}>
      <View style={styles.imageWrap}>
        {img ? <Image source={img} style={styles.image} /> : <View style={styles.imagePlaceholder}><Ionicons name="storefront-outline" size={32} color="#7B8880" /></View>}
        <Pressable style={styles.heartBtn} onPress={(e) => { e?.stopPropagation?.(); onToggleFavorite(); }}><FontAwesome name="heart" size={18} color="#EF4444" /></Pressable>
        {typeof item?.distanceKm === "number" && (
          <View style={styles.distanceBadge}><Feather name="navigation" size={10} color="#fff" /><Text style={styles.distanceText}>{item.distanceKm.toFixed(1)} km</Text></View>
        )}
      </View>
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text style={styles.name} numberOfLines={1}>{item?.name}</Text>
          <TouchableOpacity onPress={onReviewsPress}><Text style={styles.reviewsText}>{t('home.near_you_card.review_count', { count: item?.reviews || item?.reviewsCount || 0 })}</Text></TouchableOpacity>
        </View>
        {item?.businessType && <Text style={styles.businessType} numberOfLines={1}>{item.businessType}</Text>}
        {brandNames ? <Text style={styles.brandsText} numberOfLines={1}>{t('favorites.brands_label', { brands: brandNames })}</Text> : null}
        <View style={styles.locationRow}><Feather name="map-pin" size={14} color="#9A9A9A" /><Text style={styles.locationText} numberOfLines={1}>{distanceLine}</Text></View>
        <View style={styles.ownerRow}>
          <Image source={FALLBACK_OWNER_AVATAR} style={styles.avatarImg} />
          <View style={styles.ownerInfo}>
            <Text style={styles.ownerName} numberOfLines={1}>{ownerName}</Text>
            {verified ? <View style={styles.verifiedRow}><Ionicons name="checkmark-circle" size={12} color="#0E7A43" /><Text style={styles.verifiedText}>{t('favorites.verified')}</Text></View> : <Text style={styles.unverifiedText}>{t('favorites.unverified')}</Text>}
          </View>
          <View style={styles.statsContainer}>
            <View style={styles.statItem}><Ionicons name="thumbs-up" size={16} color="#0E7A43" /><Text style={styles.likeCount}>{item?.likes ?? 0}</Text></View>
            <Text style={styles.statDivider}>|</Text>
            <View style={styles.statItem}><Ionicons name="thumbs-down" size={16} color="#DC2626" /><Text style={styles.dislikeCount}>{item?.dislikes ?? 0}</Text></View>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  root: { flex: 1, backgroundColor: "#FFFFFF" },
  title: { fontSize: 18, fontWeight: "600", textAlign: "center", color: "#0D1210", marginBottom: 12 },
  topBarWrap: { paddingHorizontal: 16, marginBottom: 10 },
  resultsCountRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, marginBottom: 10 },
  resultsCountText: { fontSize: 13, color: "#55625A", fontWeight: "500" },
  clearText: { fontSize: 13, color: "#0E7A43", fontWeight: "600" },
  
  // ✅ Padding adjusted for BottomTab Stacking
  listContent: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 160 },
  
  card: { backgroundColor: "#fff", borderRadius: 12, overflow: "hidden", borderWidth: 1, borderColor: "#EFF4F1", elevation: 2, shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } },
  imageWrap: { width: "100%", height: 140, backgroundColor: "#EEE" },
  imagePlaceholder: { width: "100%", height: "100%", backgroundColor: "#D9E2DC", justifyContent: "center", alignItems: "center" },
  image: { width: "100%", height: "100%", resizeMode: "cover" },
  heartBtn: { position: "absolute", right: 12, top: 12, width: 34, height: 34, borderRadius: 10, backgroundColor: "rgba(255,255,255,0.85)", justifyContent: "center", alignItems: "center" },
  distanceBadge: { position: "absolute", left: 12, top: 12, flexDirection: "row", alignItems: "center", backgroundColor: "rgba(0,0,0,0.6)", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, gap: 4 },
  distanceText: { color: "#fff", fontSize: 11, fontWeight: "600" },
  body: { padding: 12 },
  titleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  name: { fontSize: 15, fontWeight: "600", color: "#0D1210", flex: 1, marginRight: 8 },
  reviewsText: { fontSize: 12, color: "#0E7A43" },
  businessType: { fontSize: 12, color: "#55625A", marginTop: 2 },
  brandsText: { fontSize: 11, color: "#7B8880", marginTop: 4, fontStyle: "italic" },
  locationRow: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  locationText: { marginLeft: 6, color: "#9A9A9A", fontSize: 13, flex: 1 },
  ownerRow: { flexDirection: "row", alignItems: "center", marginTop: 12 },
  avatarImg: { width: 38, height: 38, borderRadius: 19, backgroundColor: "#D9E2DC" },
  ownerInfo: { marginLeft: 8, flex: 1 },
  ownerName: { fontSize: 13, fontWeight: "600", color: "#0D1210" },
  verifiedRow: { flexDirection: "row", alignItems: "center", marginTop: 2 },
  verifiedText: { color: "#9A9A9A", fontSize: 11, marginLeft: 4 },
  unverifiedText: { color: "#9A9A9A", fontSize: 11, marginTop: 2 },
  statsContainer: { flexDirection: "row", alignItems: "center", gap: 6 },
  statItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  statDivider: { color: "#C6D2CA", fontSize: 14 },
  likeCount: { color: "#1BC35E", fontWeight: "600", fontSize: 13 },
  dislikeCount: { color: "#FF6B6B", fontWeight: "600", fontSize: 13 },
  emptyWrap: { marginTop: 30, backgroundColor: "#EFF4F1", borderRadius: 16, padding: 20, alignItems: "center" },
  emptyIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: "#FFFFFF", justifyContent: "center", alignItems: "center", marginBottom: 12 },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: "#0D1210", marginBottom: 6 },
  emptySub: { fontSize: 13, fontWeight: "500", color: "#55625A", textAlign: "center", lineHeight: 20 },
  clearSearchBtn: { marginTop: 16, backgroundColor: "#0D1210", paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  clearSearchBtnText: { color: "#FFFFFF", fontSize: 13, fontWeight: "600" },
  browseBtn: { marginTop: 16, backgroundColor: "#0E7A43", paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  browseBtnText: { color: "#FFFFFF", fontSize: 13, fontWeight: "600" },
});