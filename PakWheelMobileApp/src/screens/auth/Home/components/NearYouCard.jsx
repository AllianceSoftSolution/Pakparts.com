// src/screens/Home/components/NearYouCard.jsx
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Pressable,
} from "react-native";
import { FontAwesome, Feather ,Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_BASE_URL as BASE_URL, apiGet, resolveImageUrl } from "../../../../config/api";
import { useTranslation } from "react-i18next";

const API_BASE_URL = BASE_URL;
const CARD_W = Dimensions.get("window").width - 40;

// ✅ AsyncStorage key (device-only favorites)
const FAVORITES_KEY = "spareparts:favorites:v1";

/**
 * Favorites helpers (device-only)
 * Stored shape: Array<{ id: string, ...displayFields }>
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
  const shopId = shopPayload?.id;
  if (!shopId) return { isFavorite: false, favorites: await getFavorites() };

  const favs = await getFavorites();
  const exists = favs.some((x) => String(x?.id) === String(shopId));

  let next = [];
  let isFavorite = false;

  if (exists) {
    next = favs.filter((x) => String(x?.id) !== String(shopId));
    isFavorite = false;
  } else {
    next = [shopPayload, ...favs];
    isFavorite = true;
  }

  await setFavorites(next);
  return { isFavorite, favorites: next };
}

const fileUrl = (base, pathOrUrl) => {
  if (!pathOrUrl || typeof pathOrUrl !== "string") return "";
  if (pathOrUrl.startsWith("http")) return pathOrUrl;
  return `${base}${pathOrUrl}`;
};

export default function NearYouCard({ item, navigation }) {

  const shopId = item?.id || item?._id;
  const { t } = useTranslation();
  const [fav, setFav] = useState(false);

  const imageSource = useMemo(() => {
    // supports:
    // - require(...) => number
    // - { uri: ... }
    // - string url/path
    // - fallback to raw.shopFrontPhoto path from backend
    if (!item) return null;

    if (typeof item.image === "number") return item.image;
    if (item.image && typeof item.image === "object" && item.image.uri) return item.image;
    if (typeof item.image === "string") return { uri: item.image };

    if (item.imageUri) return { uri: item.imageUri };

    const rawPath = item?.raw?.shopFrontPhoto || item?.shopFrontPhoto || "";
    const uri = fileUrl(process.env.EXPO_PUBLIC_API_BASE_URL || API_BASE_URL, rawPath);
    return uri ? { uri } : null;
  }, [item]);

  // ✅ check if this shop is already favorite
  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!shopId) return;
      const yes = await isShopFavorite(shopId);
      if (mounted) setFav(yes);
    })();
    return () => {
      mounted = false;
    };
  }, [shopId]);

  const handlePress = useCallback(() => {
    navigation.navigate("ShopDetailsScreen", {
      shopId: shopId,
      shopData: item.raw || item,
      showButtons: false,
    });
  }, [navigation, shopId, item]);

  const handleReviewsPress = useCallback(() => {
    // navigation.navigate("ShopLikesReviewsScreen", {
    //   shopId: shopId,
    //   shopName: item.name,
    // });
    console.log("Review Pressed")
  }, [navigation, shopId, item]);

  const handleToggleFavorite = useCallback(async () => {
    // ✅ store minimal + UI-needed fields (safe for AsyncStorage JSON)
    const payload = {
      id: String(shopId),
      name: item?.name || item?.shopName || "",
      businessType: item?.businessType || "",
      location: item?.location || item?.industrialAreaName || item?.fullAddress || "",
      distanceKm: typeof item?.distanceKm === "number" ? item.distanceKm : null,
      likes: item?.likes ?? item?.likesCount ?? 0,
      dislikes: item?.dislikes ?? item?.dislikesCount ?? 0,
      reviews: item?.reviews ?? item?.reviewCount ?? 0,
      isVerified: !!item?.isVerified,
      // store image uri if possible (don’t store require numbers)
      imageUri:
        imageSource && typeof imageSource === "object" && imageSource.uri
          ? imageSource.uri
          : "",
      // keep raw backend object for immediate details screen rendering
      raw: item?.raw || null,
      createdAt: Date.now(),
    };

    const result = await toggleShopFavorite(payload);
    setFav(result.isFavorite);
  }, [imageSource, item, shopId]);

  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.9} onPress={handlePress}>
      {/* Image Section */}
      <View style={styles.imageWrap}>
        {imageSource ? (
          <Image source={imageSource} style={styles.image} />
        ) : (
          <View style={styles.imagePlaceholder} />
        )}

        {/* ✅ Heart/Favorite Button */}
        <Pressable
          style={[styles.heartBtn, fav && styles.heartBtnActive]}
          onPress={(e) => {
            // prevent triggering card press
            e?.stopPropagation?.();
            handleToggleFavorite();
          }}
        >
          <FontAwesome
            name={fav ? "heart" : "heart-o"}
            size={18}
            color={fav ? "#FF3B30" : "#fff"}
          />
        </Pressable>

        {/* Distance Badge (if available) */}
        {typeof item?.distanceKm === "number" ? (
          <View style={styles.distanceBadge}>
            <Feather name="navigation" size={10} color="#fff" />
            <Text style={styles.distanceText}>{item.distanceKm.toFixed(1)} km</Text>
          </View>
        ) : null}
      </View>

      {/* Content Section */}
      <View style={styles.body}>
        {/* Title & Reviews Row */}
        <View style={styles.titleRow}>
          <Text style={styles.name} numberOfLines={1}>
            {item.name}
          </Text>

          <TouchableOpacity activeOpacity={0.7} onPress={handleReviewsPress}>
            <Text style={styles.reviewsText}>
              {t('home.near_you_card.review_count', { count: item.reviews })}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Business Type (optional) */}
        {item.businessType ? (
          <Text style={styles.businessType} numberOfLines={1}>
            {item.businessType}
          </Text>
        ) : null}

        {/* Location Row */}
        <View style={styles.locationRow}>
          <Feather name="map-pin" size={14} color="#9A9A9A" />
          <Text style={styles.locationText} numberOfLines={1}>
            {item.industrialAreas[0]?.name || item.location}
          </Text>
        </View>

        {/* Owner Row */}
        <View style={styles.ownerRow}>
          <Image source={item.ownerAvatar} style={styles.avatar} />

          <View style={styles.ownerInfo}>
            <Text style={styles.ownerName} numberOfLines={1}>
              {item.ownerName}
            </Text>
            {item.isVerified && (
              <View style={styles.verifiedRow}>
                <FontAwesome name="check-circle" size={12} color="#1BC35E" />
                <Text style={styles.verifiedText}>{t('common.verified')}</Text>
              </View>
            )}
          </View>

          {/* Likes/Dislikes */}
          {/* <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Image source={item.thumbsUp} style={styles.thumbIcon} />
              <Text style={styles.likeCount}>{item.likes}</Text>
            </View>

            <Text style={styles.statDivider}>|</Text>

            <View style={styles.statItem}>
              <Image source={item.thumbsDown} style={styles.thumbIcon} />
              <Text style={styles.dislikeCount}>{item.dislikes}</Text>
            </View>
          </View> */}

          {/* Likes/Dislikes */}
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Ionicons name="thumbs-up" size={16} color="#1BC35E" />
              <Text style={styles.likeCount}>{item.likes}</Text>
            </View>

            <Text style={styles.statDivider}>|</Text>

            <View style={styles.statItem}>
              <Ionicons name="thumbs-down" size={16} color="#FF6B6B" />
              <Text style={styles.dislikeCount}>{item.dislikes}</Text>
            </View>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    width: CARD_W,
    backgroundColor: "#fff",
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#EFF4F1",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 2,
  },
  imageWrap: {
    width: "100%",
    height: 140,
    backgroundColor: "#EEE",
  },
  imagePlaceholder: {
    width: "100%",
    height: "100%",
    backgroundColor: "#D9E2DC",
  },
  image: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },

  heartBtn: {
    position: "absolute",
    right: 12,
    top: 12,
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "center",
    alignItems: "center",
  },
  heartBtnActive: {
    backgroundColor: "rgba(255,255,255,0.75)",
  },

  distanceBadge: {
    position: "absolute",
    left: 12,
    top: 12,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  distanceText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "600",
  },
  body: {
    padding: 12,
  },
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  name: {
    fontSize: 15,
    fontWeight: "600",
    color: "#0D1210",
    flex: 1,
    marginRight: 8,
  },
  reviewsText: {
    fontSize: 12,
    color: "#0E7A43",
    textDecorationLine: "none",
  },
  businessType: {
    fontSize: 12,
    color: "#55625A",
    marginTop: 2,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
  },
  locationText: {
    marginLeft: 6,
    color: "#9A9A9A",
    fontSize: 13,
    flex: 1,
  },
  ownerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#D9E2DC",
  },
  ownerInfo: {
    marginLeft: 8,
    flex: 1,
  },
  ownerName: {
    fontSize: 13,
    fontWeight: "600",
    color: "#0D1210",
  },
  verifiedRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
  },
  verifiedText: {
    color: "#9A9A9A",
    fontSize: 11,
    marginLeft: 4,
  },
  statsContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  statDivider: {
    color: "#C6D2CA",
    fontSize: 14,
  },
  thumbIcon: {
    width: 16,
    height: 16,
    resizeMode: "contain",
  },
  likeCount: {
    color: "#1BC35E",
    fontWeight: "600",
    fontSize: 13,
  },
  dislikeCount: {
    color: "#FF6B6B",
    fontWeight: "600",
    fontSize: 13,
  },
});