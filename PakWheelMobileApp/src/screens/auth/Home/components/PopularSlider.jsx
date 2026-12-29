import React, { useMemo, useCallback } from "react";
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Dimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import PopularCard from "./PopularCard";
import { timeSinceCreated } from "../../../../utils/date";
import { useTranslation } from "react-i18next";

const resolveUrl = (apiBaseUrl, maybePath) => {
  if (!maybePath) return null;
  if (typeof maybePath !== "string") return null;
  if (maybePath.startsWith("http")) return maybePath;
  return `${apiBaseUrl}${maybePath.startsWith("/") ? "" : "/"}${maybePath}`;
};

const calcOverallRating = (shop) => {
  const a = Number(shop?.avgAmenitiesRating || 0);
  const c = Number(shop?.avgCommunicationRating || 0);
  const v = Number(shop?.avgValueForMoneyRating || 0);
  const h = Number(shop?.avgHygieneRating || 0);
  const sum = a + c + v + h;
  return sum > 0 ? Number((sum / 4).toFixed(1)) : 0;
};

import Skeleton from "../../../../components/common/Skeleton";
const SKELETON_W = Math.round(Dimensions.get("window").width * 0.52);

export default function PopularSlider({
  navigation,
  data = [],
  loading = false,
  error = "",
  apiBaseUrl,
  userLat,  // ✅ Add
  userLng,  // ✅ Add
}) {
  const { t } = useTranslation();
  const popularData = useMemo(() => {
    return (data || []).map((shop) => {
      const imageUrl =
        resolveUrl(apiBaseUrl, shop?.shopFrontPhoto) ||
        resolveUrl(apiBaseUrl, shop?.coverImage) ||
        null;

      return {
        id: shop?._id || shop?.id,
        title: shop?.shopName || "Shop",
        image: imageUrl ? { uri: imageUrl } : null,
        rating: calcOverallRating(shop),
        reviews: shop?.reviewCount ?? 0,
        years: timeSinceCreated(shop?.createdAt),
        raw: shop,
      };
    });
  }, [data, apiBaseUrl]);

  // ✅ See all navigation (route to be updated when you share the target screen)
//   const handleSeeAll = useCallback(() => {
//       navigation.navigate("FilterResultScreen", {
//       listType: "popular",
//       // lat: userLat,  // optional
//       // lng: userLng,
// });
//   }, [navigation]);

  const handleSeeAll = useCallback(() => {
    console.log(userLng,'userlng')
    console.log(userLat,'userLat')
    navigation.navigate("FilterResultScreen", {
      listType: "popular",
      lat: userLat,
      lng: userLng,
    });
  }, [navigation, userLat, userLng]);

  return (
    <View style={{ marginBottom: 16 }}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>{t('home.most_popular')}</Text>

        {popularData.length !== 0 ? (
          <TouchableOpacity activeOpacity={0.8} onPress={handleSeeAll} style={styles.seeAllBtn}>
            <Text style={styles.seeAllText}>{t('common.see_all')}</Text>
            <Ionicons name="chevron-forward" size={16} color="#0E7A43" />
          </TouchableOpacity>
        ) : null}
      </View>
      {loading ? (
        <View
          style={styles.skeletonRow}
          accessible
          accessibilityLabel={t('home.loading_popular')}
          accessibilityRole="progressbar"
        >
          {[0, 1].map((i) => (
            <View key={i} style={[styles.skeletonCard, { width: SKELETON_W }]}>
              <Skeleton width={70} height={70} radius={8} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Skeleton width="80%" height={12} radius={6} />
                <Skeleton width="55%" height={10} radius={5} style={{ marginTop: 8 }} />
                <Skeleton width="40%" height={10} radius={5} style={{ marginTop: 8 }} />
              </View>
            </View>
          ))}
        </View>
      ) : error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : popularData.length === 0 ? (
        <Text style={styles.helperText}>{t('home.no_popular')}</Text>
      ) : (
        <FlatList
          data={popularData}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ paddingVertical: 8 }}
          renderItem={({ item }) => (
            <PopularCard
              item={item}
              onPress={() =>
                navigation.navigate("ShopDetailsScreen", {
                  shopId: item.id || item._id,
                  shopData: item.raw || item,
                  showButtons: false,
                })
              }
            />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#0D1210",
    marginBottom: 8,
  },

  // ✅ "See all >" link style (blue, no underline, with chevron icon)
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

  helperText: {
    marginTop: 4,
    fontSize: 13,
    color: "#55625A",
    paddingVertical: 10,
  },
  skeletonRow: {
    flexDirection: "row",
    paddingVertical: 8,
    overflow: "hidden",
  },
  skeletonCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    marginRight: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#EFF4F1",
    backgroundColor: "#FFFFFF",
  },
  errorText: {
    color: "#DC2626",
    fontSize: 12,
    paddingVertical: 6,
  },
});