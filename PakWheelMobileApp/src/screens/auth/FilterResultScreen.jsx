// FilterResultScreen.jsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  RefreshControl,
  Linking,
  Platform,
} from "react-native";
import useRefresh, { REFRESH_COLORS } from "../../hooks/useRefresh";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, Feather, MaterialIcons } from "@expo/vector-icons";
import { API_BASE_URL as BASE_URL, apiGet, resolveImageUrl } from "../../config/api";
import { useTranslation } from 'react-i18next';


// -------------------- HELPERS --------------------

/**
 * Calculate distance between two coordinates using Haversine formula
 * @returns distance in kilometers
 */
const calculateDistance = (lat1, lng1, lat2, lng2) => {
  if (lat1 == null || lng1 == null || lat2 == null || lng2 == null) {
    return null;
  }

  const toRad = (value) => (value * Math.PI) / 180;
  const R = 6371; // Earth's radius in kilometers

  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  return Math.round(distance * 10) / 10; // Round to 1 decimal
};

const API_BASE_URL = BASE_URL;

// -------------------- HELPERS --------------------
const normalizeList = (json) =>
  json?.data?.items ||
  json?.data?.shops ||
  json?.data?.data ||
  json?.data ||
  json?.items ||
  json?.shops ||
  [];

const getId = (x, fallback) => String(x?.id || x?._id || fallback);

const fileUrl = (base, pathOrUrl) => {
  if (!pathOrUrl) return "";
  if (typeof pathOrUrl !== "string") return "";
  if (pathOrUrl.startsWith("http")) return pathOrUrl;
  return `${base}${pathOrUrl}`;
};

async function fetchJson(url, signal) {
  const res = await fetch(url, {
    method: "GET",
    signal,
    headers: { "Content-Type": "application/json" },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.message || `Request failed (${res.status})`);
  return json;
}

// -------------------- CONSTANTS --------------------
const LIST_TYPES = {
  BRAND: "brand",      // Filter by specific brand
  POPULAR: "popular",  // Popular shops (sorted by reviews/rating)
  NEARBY: "nearby",    // Nearby shops (sorted by distance)
};

const FALLBACK_AREAS = [];

const FALLBACK_IMAGE =
  "https://images.pexels.com/photos/4489737/pexels-photo-4489737.jpeg?auto=compress&cs=tinysrgb&w=1200";

// -------------------- ROOT SCREEN --------------------
export default function FilterResultScreen({ navigation, route }) {
  // ==================== PARAMS EXTRACTION ====================
  // listType: "brand" | "popular" | "nearby"
  const listType = route?.params?.listType || LIST_TYPES.BRAND;
  const { t } = useTranslation();

  // Brand params (for listType === "brand")
  const brandId =
    route?.params?.brandId ||
    route?.params?.brand?._id ||
    route?.params?.brand?.id ||
    "";

  const brandName =
    route?.params?.brandName ||
    route?.params?.brand?.name ||
    "";

  // Model & Year params (for cascading search)
  const modelId = route?.params?.modelId || "";
  const modelName = route?.params?.modelName || "";
  const yearId = route?.params?.yearId || "";
  const yearValue = route?.params?.yearValue || "";

  // User location (required for distance sorting and nearby)
  const userLat = route?.params?.lat;
  const userLng = route?.params?.lng;

  // ==================== DERIVED VALUES ====================
  // Dynamic title based on listType
  const screenTitle = useMemo(() => {
    switch (listType) {
      case LIST_TYPES.POPULAR:
        return t('filter_result.popular_shops');
      case LIST_TYPES.NEARBY:
        return t('filter_result.nearby_shops');
      case LIST_TYPES.BRAND:
      default: {
        const parts = [brandName];
        if (modelName) parts.push(modelName);
        if (yearValue) parts.push(String(yearValue));
        return parts.filter(Boolean).join(" · ") || "Shops";
      }
    }
  }, [listType, brandName, modelName, yearValue, t]);

  // Default sort based on listType
  const defaultSort = useMemo(() => {
    switch (listType) {
      case LIST_TYPES.POPULAR:
        return "rating"; // Popular = sort by reviews/rating
      case LIST_TYPES.NEARBY:
        return "distance"; // Nearby = sort by distance
      case LIST_TYPES.BRAND:
      default:
        return "distance";
    }
  }, [listType]);

  // ==================== STATE ====================
  const [sort, setSort] = useState(defaultSort);
  const [areas, setAreas] = useState(FALLBACK_AREAS);
  const [selectedArea, setSelectedArea] = useState("");

  const [shops, setShops] = useState([]);
  const [totalCount, setTotalCount] = useState(0);

  const LIMIT = 8;
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(true);

  const [loadingInitial, setLoadingInitial] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const [errorMsg, setErrorMsg] = useState("");

  const abortRef = useRef(null);
  const stopPrevious = () => {
    if (abortRef.current) abortRef.current.abort();
    abortRef.current = new AbortController();
    return abortRef.current;
  };

  // ==================== API ENDPOINTS ====================
  const endpoints = useMemo(() => {
    return {
      // Areas endpoint - if brandId exists, filter by brand; otherwise get all areas
      areas: (bId) => {
        const params = bId ? `?brandId=${encodeURIComponent(bId)}` : "";
        return `${API_BASE_URL}/api/shops/areas${params}`;
      },

      // Shops endpoint based on listType
      shops: ({ bId, sortBy, area, page, limit, lat, lng, type }) => {
        const baseParams = [
          `sort=${encodeURIComponent(sortBy || "distance")}`,
          area ? `area=${encodeURIComponent(area)}` : "",
          typeof lat === "number" ? `lat=${encodeURIComponent(lat)}` : "",
          typeof lng === "number" ? `lng=${encodeURIComponent(lng)}` : "",
          `page=${page}`,
          `limit=${limit}`,
        ].filter(Boolean);

        switch (type) {
          case LIST_TYPES.POPULAR:
            // GET /api/shops/popular - shops sorted by reviews/rating
            return `${API_BASE_URL}/api/shops/popular?${baseParams.join("&")}`;

          case LIST_TYPES.NEARBY:
            // GET /api/shops/nearby - shops sorted by distance (requires lat/lng)
            return `${API_BASE_URL}/api/shops/nearby?${baseParams.join("&")}`;

          case LIST_TYPES.BRAND:
          default:
            // GET /api/shops/by-brand - shops filtered by brand (+ optional model/year)
            const brandParams = [
              `brandId=${encodeURIComponent(bId || "")}`,
              modelId ? `modelId=${encodeURIComponent(modelId)}` : "",
              yearId ? `yearId=${encodeURIComponent(yearId)}` : "",
              ...baseParams,
            ].filter(Boolean);
            return `${API_BASE_URL}/api/shops/by-brand?${brandParams.join("&")}`;
        }
      },
    };
  }, [modelId, yearId]);

  // ==================== HELPERS ====================
  const deriveHasNext = (json, arr, limit) => {
    const metaHasNext = json?.meta?.hasNextPage;
    if (typeof metaHasNext === "boolean") return metaHasNext;
    return (arr?.length || 0) === limit;
  };

  const loadAreas = useCallback(
    async (controller) => {
      try {
        // For brand mode, pass brandId; for others, fetch all areas
        const bId = listType === LIST_TYPES.BRAND ? brandId : "";
        const json = await fetchJson(endpoints.areas(bId), controller.signal);
        const list = normalizeList(json);

        if (Array.isArray(list) && list.length) {
          const mapped = list
            .map((x) => (typeof x === "string" ? x : x?.name || x?.industrialAreaName))
            .map((x) => String(x || "").trim())
            .filter(Boolean);

          if (mapped.length) setAreas(mapped);
        }
      } catch (e) {
        // ignore -> keep current areas or fallback
        console.log("Failed to load areas:", e?.message);
      }
    },
    [brandId, endpoints, listType]
  );

  const mapShop = useCallback((s, idx, nextPage) => {
  const id = s?.id || s?._id || `${nextPage}-${idx}`;

  // Get shop coordinates
  // MongoDB stores as [longitude, latitude]
  const shopLng = s?.location?.coordinates?.[0] ?? s?.longitude ?? s?.lng ?? null;
  const shopLat = s?.location?.coordinates?.[1] ?? s?.latitude ?? s?.lat ?? null;

  // Try to get distance from API first
  let distanceKm = 
    s?.distanceKm ??
    s?.distance ??
    s?.distanceInKm ??
    s?.dist ??
    null;

  // If API didn't return distance, calculate it ourselves
  if (distanceKm == null && userLat != null && userLng != null && shopLat != null && shopLng != null) {
    distanceKm = calculateDistance(userLat, userLng, shopLat, shopLng);
  }

  // Convert to number if string
  if (typeof distanceKm === "string") {
    distanceKm = parseFloat(distanceKm);
  }

  return {
    id,
    name: s?.shopName || s?.name || "Shop",
    verified: !!(s?.isVerified ?? s?.verified ?? (s?.documentationStatus === "verified")),
    distanceKm: typeof distanceKm === "number" && !isNaN(distanceKm) ? distanceKm : null,
    likes: s?.likesCount ?? s?.likes ?? 0,
    dislikes: s?.dislikesCount ?? s?.dislikes ?? 0,
    reviewsCount: s?.reviewCount ?? s?.reviewsCount ?? 0,
    coverImage: fileUrl(API_BASE_URL, s?.shopFrontPhoto || s?.coverImage || s?.image || ""),
    phone: s?.contactPhone || s?.phone || s?.contact || "",
    latitude: shopLat,
    longitude: shopLng,
    address: s?.location?.formattedAddress || s?.address || s?.industrialAreaName || "",
    raw: s,
  };
}, [userLat, userLng]); // ✅ Add userLat, userLng as dependencies

  const loadShops = useCallback(
    async ({ reset = false } = {}) => {
      const controller = stopPrevious();
      setErrorMsg("");

      if (reset) {
        setLoadingInitial(true);
        setPage(1);
        setHasNextPage(true);
      } else {
        setLoadingMore(true);
      }

      try {
        if (reset) {
          await loadAreas(controller);
        }

        const nextPage = reset ? 1 : page + 1;

        const json = await fetchJson(
          endpoints.shops({
            bId: brandId,
            sortBy: sort,
            area: selectedArea,
            page: nextPage,
            limit: LIMIT,
            lat: userLat ? userLat : undefined,
            lng: userLng ? userLng : undefined,
            type: listType,
          }),
          controller.signal
        );

        const list = normalizeList(json);
        const arr = Array.isArray(list) ? list : [];
        const total = json?.meta?.total ?? json?.data?.total ?? json?.total;
        if (typeof total === "number") setTotalCount(total);

        const mapped = arr.map((s, idx) => mapShop(s, idx, nextPage));

        if (reset) {
          setShops(mapped);
          setPage(1);
        } else {
          setShops((prev) => {
            const seen = new Set(prev.map((x) => x.id));
            const next = mapped.filter((x) => !seen.has(x.id));
            return [...prev, ...next];
          });
          setPage(nextPage);
        }

        setHasNextPage(deriveHasNext(json, mapped, LIMIT));

        if (typeof total !== "number" && reset) {
          setTotalCount(mapped.length);
        }
      } catch (e) {
        if (e?.name === "AbortError") return;
        setErrorMsg(e?.message || "Failed to load shops");

        if (reset) {
          setShops([]);
          setTotalCount(0);
          setHasNextPage(false);
        }
      } finally {
        if (reset) setLoadingInitial(false);
        else setLoadingMore(false);
      }
    },
    [
      LIMIT,
      brandId,
      endpoints,
      loadAreas,
      mapShop,
      page,
      selectedArea,
      sort,
      userLat,
      userLng,
      listType,
    ]
  );

  // ==================== EFFECTS ====================
  useEffect(() => {
    loadShops({ reset: true });
    return () => abortRef.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brandId, sort, selectedArea, listType]);

  // Reset sort when listType changes
  useEffect(() => {
    setSort(defaultSort);
  }, [defaultSort]);

  // ==================== HANDLERS ====================
  const { refreshing, onRefresh } = useRefresh(() => loadShops({ reset: true }));

  const onEndReached = useCallback(() => {
    if (loadingInitial || loadingMore || !hasNextPage) return;
    loadShops({ reset: false });
  }, [hasNextPage, loadShops, loadingInitial, loadingMore]);

  const headerSubtitle = useMemo(() => {
    const n = typeof totalCount === "number" ? totalCount : shops.length;
    return `${n} shops found`;
  }, [shops.length, totalCount]);

  const goToShopDetails = useCallback(
    (shop) => {
      navigation.navigate("ShopDetailsScreen", {
        shopId: shop.id || shop._id,
        shopData: shop.raw || shop,
        showButtons: false,
      });
    },
    [navigation]
  );

  // ✅ Call handler - opens phone dialer
  const handleCall = useCallback((phone) => {
    if (!phone) {
      console.log("No phone number available");
      return;
    }
    const phoneUrl = `tel:${phone.replace(/\s+/g, "")}`;
    Linking.canOpenURL(phoneUrl)
      .then((supported) => {
        if (supported) {
          return Linking.openURL(phoneUrl);
        } else {
          console.log("Phone calls not supported");
        }
      })
      .catch((err) => console.log("Error opening phone dialer:", err));
  }, []);

  // ✅ Direction handler - opens Google Maps
  const handleDirection = useCallback((shop) => {
    const { latitude, longitude, name, address } = shop;
    if (latitude == null || longitude == null) {
      console.log("Shop location not available");
      // Optionally show an alert to user
      return;
    }

    const label = encodeURIComponent(name || address || "Shop Location");
    
    // Google Maps URL that works on both platforms
    const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}&destination_place_id=${label}`;
    
    // Platform-specific alternatives
    const scheme = Platform.select({
      ios: `maps:0,0?q=${latitude},${longitude}(${label})`,
      android: `geo:${latitude},${longitude}?q=${latitude},${longitude}(${label})`,
    });

    // Try platform-specific first, fallback to Google Maps web
    Linking.canOpenURL(scheme)
      .then((supported) => {
        if (supported) {
          return Linking.openURL(scheme);
        } else {
          return Linking.openURL(googleMapsUrl);
        }
      })
      .catch(() => {
        // Final fallback
        Linking.openURL(googleMapsUrl).catch((err) =>
          console.log("Error opening maps:", err)
        );
      });
  }, []);

  // ==================== RENDER ====================
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <HeaderBar
          title={screenTitle}
          subtitle={headerSubtitle}
          onBack={() => navigation.goBack()}
        />
      
        <FlatList
          data={shops}
          keyExtractor={(item, idx) => getId(item, idx)}
          renderItem={({ item }) => (
            // <ShopCard
            //   shop={item}
            //   onPress={() => goToShopDetails(item)}
            //   onViewDetail={() => goToShopDetails(item)}
            //   onCall={() => handleCall(item.phone)}
            //   onDirection={() => handleDirection(item)}
            //   showDistance={listType === LIST_TYPES.NEARBY || sort === "distance" || listType === LIST_TYPES.POPULAR}
            // />
             <ShopCard
                shop={item}
                onPress={() => goToShopDetails(item)}
                onViewDetail={() => goToShopDetails(item)}
                onCall={() => handleCall(item.phone)}
                onDirection={() => handleDirection(item)}
                // ❌ Remove showDistance - we always show it when available now
              />
          )}
          ListHeaderComponent={
            <View style={styles.topControls}>
              <SortToggle value={sort} onChange={setSort} />
              
              {areas.length > 0 && (
                <>
                  <Text style={styles.filterByAreaTitle}>{t('filter_result.filter_by_area')}</Text>
                  <AreaChips
                    items={areas}
                    selected={selectedArea}
                    onSelect={(v) => setSelectedArea((prev) => (prev === v ? "" : v))}
                  />
                </>
              )}
            </View>
          }
          ListEmptyComponent={
            !loadingInitial ? (
              <EmptyState
                title={t('filter_result.no_results')}
                subtitle={
                    selectedArea
                    ? t('filter_result.no_results_in_area', { area: selectedArea })
                    : listType === LIST_TYPES.NEARBY
                    ? t('filter_result.no_nearby_shops')
                    : listType === LIST_TYPES.POPULAR
                    ? t('filter_result.no_popular_shops')
                    : t('filter_result.try_changing_filters')
                }
                onClearArea={selectedArea ? () => setSelectedArea("") : null}
              />
            ) : null
          }
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
          onEndReachedThreshold={0.35}
          onEndReached={onEndReached}
          refreshControl={
            <RefreshControl {...REFRESH_COLORS} refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListFooterComponent={
            loadingMore ? (
              <View style={styles.footerLoading}>
                <ActivityIndicator size="small" color="#0D1210" />
              </View>
            ) : (
              <View style={{ height: 10 }} />
            )
          }
        />

        {/* {loadingInitial ? (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="small" color="#0D1210" />
          </View>
        ) : null} */}

        {errorMsg ? (
          <Text style={styles.inlineError} numberOfLines={2}>
            {errorMsg}
          </Text>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

// -------------------- HEADER --------------------
function HeaderBar({ title, subtitle, onBack }) {
  return (
    <View style={styles.header}>
      <TouchableOpacity onPress={onBack} activeOpacity={0.8} style={styles.backBtn}>
        <Ionicons name="chevron-back" size={22} color="#0D1210" />
      </TouchableOpacity>

      <View style={{ flex: 1 }}>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.headerSubtitle}>{subtitle}</Text>
      </View>

      <View style={{ width: 36 }} />
    </View>
  );
}

// -------------------- SORT TOGGLE --------------------
function SortToggle({ value, onChange }) {
  const isDistance = value === "distance";
  const isRating = value === "rating";

  return (
    <View style={styles.toggleRow}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => onChange("distance")}
        style={[styles.toggleBtn, isDistance && styles.toggleBtnActive]}
      >
        <Feather 
          name="map-pin" 
          size={14} 
          color={isDistance ? "#FFFFFF" : "#0D1210"} 
          style={{ marginRight: 6 }}
        />
        <Text style={[styles.toggleText, isDistance && styles.toggleTextActive]}>
          Distance
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => onChange("rating")}
        style={[styles.toggleBtn, isRating && styles.toggleBtnActive]}
      >
        <Ionicons 
          name="star" 
          size={14} 
          color={isRating ? "#FFFFFF" : "#0D1210"} 
          style={{ marginRight: 6 }}
        />
        <Text style={[styles.toggleText, isRating && styles.toggleTextActive]}>
          Top Rating
        </Text>
      </TouchableOpacity>
    </View>
  );
}

// -------------------- AREA CHIPS --------------------
function AreaChips({ items, selected, onSelect }) {
  return (
    <View style={styles.chipsWrap}>
      {items.map((t) => {
        const active = selected === t;
        return (
          <TouchableOpacity
            key={t}
            activeOpacity={0.85}
            onPress={() => onSelect(t)}
            style={[styles.chip, active && styles.chipActive]}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]} numberOfLines={1}>
              {t}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// -------------------- EMPTY STATE --------------------
function EmptyState({ title, subtitle, onClearArea }) {
  const { t } = useTranslation();
  return (
    <View style={styles.emptyWrap}>
      <View style={styles.emptyIcon}>
        <Ionicons name="search" size={18} color="#0D1210" />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptySubtitle}>{subtitle}</Text>

      {onClearArea ? (
        <TouchableOpacity onPress={onClearArea} activeOpacity={0.9} style={styles.emptyBtn}>
          <Text style={styles.emptyBtnText}>{t('filter_result.clear_area_filter')}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

// -------------------- SHOP CARD --------------------
function ShopCard({ shop, onPress, onCall, onDirection, onViewDetail }) {
  const { t } = useTranslation();
  const hasLocation = shop.latitude != null && shop.longitude != null;
  const hasPhone = !!shop.phone;
  const hasDistance = typeof shop.distanceKm === "number";

  return (
    <TouchableOpacity activeOpacity={0.95} onPress={onPress} style={styles.cardPress}>
      <View style={styles.card}>
        <Image
          source={{ uri: shop.coverImage || FALLBACK_IMAGE }}
          style={styles.cardImage}
        />

        <View style={styles.cardBody}>
          <View style={styles.metaRow}>
            {shop.verified && (
              <View style={styles.verifiedRow}>
                <Ionicons name="checkmark-circle" size={14} color="#0E7A43" />
                <Text style={styles.verifiedText}>{t('filter_result.verified')}</Text>
              </View>
            )}

            <TouchableOpacity activeOpacity={0.85}>
              <Text style={styles.reviewsLink}>({shop.reviewsCount} reviews)</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.shopName} numberOfLines={1}>
            {shop.name}
          </Text>

          <View style={styles.distanceRow}>
            <View style={styles.distanceLeft}>
              <Feather name="map-pin" size={14} color="#55625A" />
              <Text style={styles.distanceText}>
                {/* ✅ Show distance if available, otherwise address */}
                {hasDistance
                  ? `${shop.distanceKm.toFixed(1)} km away`
                  : shop.address || "Location not available"}
              </Text>
            </View>

            <View style={styles.likeRow}>
              <View style={styles.likeItem}>
                <Ionicons name="thumbs-up" size={14} color="#0E7A43" />
                <Text style={styles.likeCount}>{shop.likes}</Text>
              </View>
              <View style={styles.likeItem}>
                <Ionicons name="thumbs-down" size={14} color="#DC2626" />
                <Text style={styles.dislikeCount}>{shop.dislikes}</Text>
              </View>
            </View>
          </View>

          {/* Action Buttons Row */}
          <View style={styles.actionsRow}>
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={onCall}
              style={[styles.callBtn, !hasPhone && styles.btnDisabled]}
              disabled={!hasPhone}
            >
              <Ionicons name="call" size={16} color="#FFFFFF" />
              <Text style={styles.callBtnText}>{t('filter_result.call')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.9}
              onPress={onViewDetail}
              style={styles.detailBtn}
            >
              <Text style={styles.detailBtnText}>{t('filter_result.details')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

// -------------------- STYLES --------------------
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  container: { flex: 1, backgroundColor: "#FFFFFF" },

  header: {
    paddingTop: 6,
    paddingBottom: 10,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "flex-start",
    borderBottomWidth: 1,
    borderBottomColor: "#D9E2DC",
  },
  backBtn: {
    width: 36,
    height: 36,
    justifyContent: "center",
    alignItems: "flex-start",
    marginRight: 6,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0D1210",
    marginTop: 2,
  },
  headerSubtitle: {
    marginTop: 4,
    fontSize: 12,
    color: "#55625A",
    fontWeight: "500",
  },

  listContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 20,
    backgroundColor: "#FFFFFF",
    flexGrow: 1,
  },
  topControls: { paddingBottom: 10 },

  // Toggle
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
    gap: 12,
  },
  toggleBtn: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#D9E2DC",
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
  },
  toggleBtnActive: {
    backgroundColor: "#0E7A43",
    borderColor: "#0E7A43",
  },
  toggleText: { fontSize: 13, fontWeight: "700", color: "#0D1210" },
  toggleTextActive: { color: "#FFFFFF" },

  filterByAreaTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: "#55625A",
    marginBottom: 10,
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#D9E2DC",
    marginBottom: 14,
  },
  chip: {
    paddingHorizontal: 14,
    height: 34,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#D9E2DC",
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
  },
  chipActive: {
    borderColor: "#0E7A43",
    backgroundColor: "#EEF5FF",
  },
  chipText: { fontSize: 12, fontWeight: "600", color: "#0D1210" },
  chipTextActive: { color: "#0E7A43" },

  // Card
  cardPress: { borderRadius: 16 },
  card: {
    backgroundColor: "#EFF4F1",
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  cardImage: { width: "100%", height: 120 },
  cardBody: {
    backgroundColor: "#EFF4F1",
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  verifiedRow: { flexDirection: "row", alignItems: "center" },
  verifiedText: {
    marginLeft: 6,
    fontSize: 12,
    fontWeight: "700",
    color: "#0E7A43",
  },
  reviewsLink: { fontSize: 12, fontWeight: "400", color: "#0E7A43" },
  shopName: {
    marginTop: 6,
    fontSize: 14,
    fontWeight: "500",
    color: "#0D1210",
  },
  distanceRow: {
    marginTop: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  distanceLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
  distanceText: {
    marginLeft: 6,
    fontSize: 12,
    fontWeight: "600",
    color: "#55625A",
    flexShrink: 1,
  },
  likeRow: { flexDirection: "row", alignItems: "center" },
  likeItem: { flexDirection: "row", alignItems: "center", marginLeft: 10 },
  likeCount: { marginLeft: 5, fontSize: 12, fontWeight: "800", color: "#0E7A43" },
  dislikeCount: { marginLeft: 5, fontSize: 12, fontWeight: "800", color: "#DC2626" },

  // Action buttons
  actionsRow: { 
    flexDirection: "row", 
    marginTop: 12,
    gap: 8,
  },
  callBtn: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "#0E7A43",
    borderRadius: 10,
    paddingVertical: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  callBtnText: { marginLeft: 6, fontSize: 13, fontWeight: "700", color: "#FFFFFF" },
  
  directionBtn: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    backgroundColor: "#0E7A43",
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
  },
  directionBtnText: { marginLeft: 6, fontSize: 13, fontWeight: "700", color: "#FFFFFF" },
  
  detailBtn: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    backgroundColor: "#D9E2DC",
    justifyContent: "center",
    alignItems: "center",
  },
  detailBtnText: { fontSize: 13, fontWeight: "600", color: "#0D1210" },
  
  btnDisabled: {
    opacity: 0.5,
  },

  // Empty state
  emptyWrap: {
    marginTop: 30,
    backgroundColor: "#EFF4F1",
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
  },
  emptyIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0D1210",
  },
  emptySubtitle: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: "600",
    color: "#55625A",
    textAlign: "center",
    lineHeight: 18,
  },
  emptyBtn: {
    marginTop: 12,
    backgroundColor: "#0E7A43",
    paddingHorizontal: 14,
    height: 36,
    borderRadius: 10,
    justifyContent: "center",
  },
  emptyBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },

  // States
  footerLoading: { paddingVertical: 14, alignItems: "center" },
  loadingOverlay: {
    position: "absolute",
    top: 110,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  inlineError: {
    position: "absolute",
    bottom: 10,
    left: 16,
    right: 16,
    fontSize: 12,
    fontWeight: "700",
    color: "#DC2626",
    textAlign: "center",
  },
});