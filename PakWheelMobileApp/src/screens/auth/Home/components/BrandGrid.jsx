import React, { useMemo } from "react";
import { View, Text, FlatList, TouchableOpacity, Image, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Skeleton from "../../../../components/common/Skeleton";
import { useTranslation } from "react-i18next";

const resolveUrl = (apiBaseUrl, maybePath) => {
  if (!maybePath) return null;
  if (typeof maybePath !== "string") return null;
  if (maybePath.startsWith("http")) return maybePath;
  return `${apiBaseUrl}${maybePath.startsWith("/") ? "" : "/"}${maybePath}`;
};

// userLat/userLng come from HomeScreen (previously this component started its own
// second GPS lookup on every mount).
export default function BrandGrid({ navigation, data = [], loading = false, error = "", apiBaseUrl, onSeeAllClick, userLat, userLng }) {
  const { t } = useTranslation();

  const brands = useMemo(() => {
    return (data || []).map((b) => {
      const img =
        resolveUrl(apiBaseUrl, b?.image) ||
        resolveUrl(apiBaseUrl, b?.logo) ||
        null;

      return {
        id: b?._id || b?.id,
        name: b?.name || "Brand",
        image: img ? { uri: img } : null,
        raw: b,
      };
    });
  }, [data, apiBaseUrl]);

  return (
    <View style={{ marginBottom: 18 }}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>{t('home.browse_by_brand')}</Text>
       { brands.length !== 0 && <TouchableOpacity style={styles.seeAllBtn} activeOpacity={0.7} onPress={() => {onSeeAllClick && onSeeAllClick()}}>
          <Text style={styles.seeAllText}>{t('common.see_all')}</Text>
          <Ionicons name="chevron-forward" size={16} color="#0E7A43" />
        </TouchableOpacity>}
      </View>

      {loading ? (
        <View
          style={styles.skeletonRow}
          accessible
          accessibilityLabel={t('home.loading_brands')}
          accessibilityRole="progressbar"
        >
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={[styles.brandCard, styles.skeletonCard]}>
              <Skeleton width={56} height={30} radius={6} />
              <Skeleton width={48} height={9} radius={5} style={{ marginTop: 8 }} />
            </View>
          ))}
        </View>
      ) : error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : (
        <FlatList
          data={brands}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(i) => String(i.id)}
          contentContainerStyle={{ paddingVertical: 8 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.brandCard}
              activeOpacity={0.8}
              onPress={() =>
              {
                  navigation.navigate("ModelSelectionScreen", {
                  brandId: item._id || item.id,
                  brandName: item.name,
                  brand: item,
                  lat: userLat,
                  lng: userLng,
              });
              }
        
              }
            >
              {item.image ? (
                <Image source={item.image} style={styles.brandImg} />
              ) : (
                <View style={styles.placeholderCircle}>
                  <Text style={styles.placeholderText}>
                    {item.name?.charAt(0) || "B"}
                  </Text>
                </View>
              )}
              <Text style={styles.brandLabel} numberOfLines={1}>
                {item.name}
              </Text>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <Text style={styles.helperText}>{t('home.no_brands')}</Text>
          }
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
    shadowOpacity: 0,
    elevation: 0,
  },
  errorText: {
    color: "#DC2626",
    fontSize: 12,
    paddingVertical: 6,
  },
  brandCard: {
    width: 110,
    height: 75,
    marginRight: 12,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#EFF4F1",
    alignItems: "center",
    justifyContent: "center",
    padding: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  brandImg: { width: 60, height: 45, resizeMode: "contain" },
  brandLabel: { fontSize: 12, color: "#0D1210", fontWeight: "700" },

  placeholderCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#EFF4F1",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  placeholderText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0D1210",
  },
});