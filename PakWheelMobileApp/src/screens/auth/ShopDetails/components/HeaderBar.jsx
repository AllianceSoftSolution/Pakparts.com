// import React from "react";
// import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
// import { Ionicons, Feather } from "@expo/vector-icons";
// const HeaderBar = ({ title, onBack, showButtons , navigation }) => {
//   return (
//     <View style={styles.headerContainer}>
//       <View style={styles.headerLeft}>
//         <TouchableOpacity style={styles.circleIconButton} onPress={onBack}>
//           <Ionicons name="chevron-back" size={20} color="#0D1210" />
//         </TouchableOpacity>
//         <Text style={styles.headerTitle}>{title}</Text>
//       </View>

//       {
//         showButtons ?  <View style={styles.headerRight}>
//                     <TouchableOpacity
//                       style={styles.circleButton}
//                       onPress={() => console.log("Delete pressed")}
//                       activeOpacity={0.8}
//                     >
//                       <Feather name="trash-2" size={16} color="#0D1210" />
//                     </TouchableOpacity>
//                     <TouchableOpacity
//                       style={[styles.circleButton, { marginLeft: 10 }]}
//                       onPress={() => navigation.navigate("EditShopScreen")}
//                       activeOpacity={0.8}
//                     >
//                       <Feather name="edit-2" size={16} color="#0D1210" />
//                     </TouchableOpacity>
//                   </View> : <TouchableOpacity style={styles.circleIconButton}>
//         <Ionicons name="heart-outline" size={20} color="#0D1210" />
//       </TouchableOpacity>
//       }

      
//     </View>
//   );
// };

// export default HeaderBar;

// const styles = StyleSheet.create({
//     headerRight: {
//     flexDirection: "row",
//     marginLeft: "auto",
//   },
//   headerContainer: {
//     flexDirection: "row",
//     alignItems: "center",
//     paddingHorizontal: 16,
//     paddingTop: 8,
//     paddingBottom: 12,
//     justifyContent: "space-between",
//     backgroundColor: "#FFFFFF",
//   },
//   headerLeft: {
//     flexDirection: "row",
//     alignItems: "center",
//   },
//   circleIconButton: {
//     width: 36,
//     height: 36,
//     borderRadius: 18,
//     backgroundColor: "#EFF4F1",
//     justifyContent: "center",
//     alignItems: "center",
//   },
//   headerTitle: {
//     marginLeft: 12,
//     fontSize: 20,
//     fontWeight: "600",
//     color: "#0D1210",
//   },
//     circleButton: {
//     width: 32,
//     height: 32,
//     borderRadius: 16,
//     backgroundColor: "#EFF4F1",
//     justifyContent: "center",
//     alignItems: "center",
//   },
// });


// src/screens/ShopDetails/components/HeaderBar.jsx
import React, { useState, useEffect, useCallback } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Pressable } from "react-native";
import { Ionicons, Feather, FontAwesome } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";

// ✅ Must match NearYouCard & FavoritesScreen
const FAVORITES_KEY = "spareparts:favorites:v1";

/**
 * Favorites helpers (same as NearYouCard)
 */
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

async function isShopFavorite(shopId) {
  const favs = await getFavorites();
  return favs.some((x) => String(x?.id) === String(shopId));
}

async function toggleShopFavorite(shopPayload) {
  const shopId = String(shopPayload?.id || "");
  if (!shopId) return { isFavorite: false, favorites: await getFavorites() };

  const favs = await getFavorites();
  const exists = favs.some((x) => String(x?.id) === shopId);

  let next = [];
  let isFavorite = false;

  if (exists) {
    next = favs.filter((x) => String(x?.id) !== shopId);
    isFavorite = false;
  } else {
    next = [shopPayload, ...favs];
    isFavorite = true;
  }

  await setFavorites(next);
  return { isFavorite, favorites: next };
}

const HeaderBar = ({ 
  title, 
  onBack, 
  showButtons, 
  navigation, 
  shopId, 
  shopData,
  hideDelete = false
}) => {
  const [isFavorite, setIsFavorite] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Check if shop is in favorites on mount
  useEffect(() => {
    if (!shopId) return;
    let mounted = true;

    (async () => {
      const yes = await isShopFavorite(shopId);
      if (mounted) setIsFavorite(yes);
    })();

    return () => {
      mounted = false;
    };
  }, [shopId]);

  const handleToggleFavorite = useCallback(async () => {
    if (!shopId || isLoading) return;

    setIsLoading(true);
    try {
      // ✅ Build payload matching NearYouCard structure
      const payload = {
        id: String(shopId),
        name: shopData?.name || shopData?.shopName || title || "Shop",
        businessType: shopData?.businessType || "",
        location: shopData?.location || shopData?.industrialAreaName || shopData?.fullAddress || "",
        distanceKm: typeof shopData?.distanceKm === "number" ? shopData.distanceKm : null,
        likes: shopData?.likes ?? shopData?.likesCount ?? 0,
        dislikes: shopData?.dislikes ?? shopData?.dislikesCount ?? 0,
        reviews: shopData?.reviews ?? shopData?.reviewCount ?? shopData?.reviewsCount ?? 0,
        isVerified: !!(shopData?.isVerified || shopData?.documentationStatus === "verified"),
        contactPhone: shopData?.contactPhone || "",
        // Store image URI
        imageUri: shopData?.shopFrontPhoto || shopData?.coverImage || shopData?.image || "",
        // Keep raw backend object for immediate details screen rendering
        raw: shopData?.raw || shopData || null,
        createdAt: Date.now(),
      };

      const result = await toggleShopFavorite(payload);
      setIsFavorite(result.isFavorite);
    } catch (error) {
      console.log("Error toggling favorite:", error);
    } finally {
      setIsLoading(false);
    }
  }, [shopId, shopData, title, isLoading]);

  return (
    <View style={styles.headerContainer}>
      <View style={styles.headerLeft}>
        <TouchableOpacity style={styles.circleIconButton} onPress={onBack}>
          <Ionicons name="chevron-back" size={20} color="#0D1210" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{title}</Text>
      </View>

      {showButtons ? (
        <View style={styles.headerRight}>
       { !hideDelete && <TouchableOpacity
            style={styles.circleButton}
            onPress={() => console.log("Delete pressed")}
            activeOpacity={0.8}
          >
            <Feather name="trash-2" size={16} color="#0D1210" />
          </TouchableOpacity>}
          <TouchableOpacity
            style={[styles.circleButton, { marginLeft: 10 }]}
            onPress={() => navigation.navigate('EditShopScreen', { shopId: shopId })}
            activeOpacity={0.8}
          >
            <Feather name="edit-2" size={16} color="#0D1210" />
          </TouchableOpacity>
        </View>
      ) : (
        <Pressable
          style={[
            styles.circleIconButton,
            isFavorite && styles.circleIconButtonActive,
          ]}
          onPress={handleToggleFavorite}
          disabled={isLoading}
        >
          <FontAwesome
            name={isFavorite ? "heart" : "heart-o"}
            size={18}
            color={isFavorite ? "#EF4444" : "#0D1210"}
          />
        </Pressable>
      )}
    </View>
  );
};

export default HeaderBar;

const styles = StyleSheet.create({
  headerRight: {
    flexDirection: "row",
    marginLeft: "auto",
  },
  headerContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  circleIconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#EFF4F1",
    justifyContent: "center",
    alignItems: "center",
  },
  circleIconButtonActive: {
    backgroundColor: "rgba(255,255,255,0.85)",
  },
  headerTitle: {
    marginLeft: 12,
    fontSize: 20,
    fontWeight: "600",
    color: "#0D1210",
  },
  circleButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#EFF4F1",
    justifyContent: "center",
    alignItems: "center",
  },
});