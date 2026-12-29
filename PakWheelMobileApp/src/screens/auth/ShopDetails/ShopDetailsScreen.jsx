// src/screens/ShopDetails/ShopDetailsScreen.jsx
import React, { useEffect, useState, useCallback, useContext } from "react";
import {
  View,
  ScrollView,
  RefreshControl,
  StyleSheet,
  Text,
  ActivityIndicator,
} from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import useRefresh, { REFRESH_COLORS } from "../../../hooks/useRefresh";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import HeaderBar from "./components/HeaderBar.jsx";
import OwnerCard from "./components/OwnerCard.jsx";
import PhotosGrid from "./components/PhotosGrid.jsx";
import InfoSection from "./components/InfoSection.jsx";
import PillsSection from "./components/PillsSection.jsx";
import LikesFeedbackCard from "./components/LikesFeedbackCard.jsx";
import MapSection from "./components/MapSection.jsx";
import BottomActions from "./components/BottomActions.jsx";
import AnalyticsSection from "./components/AnalyticsSection.jsx"; // ✅ Import
import { API_BASE_URL as BASE_URL } from "../../../config/api";
import { AuthContext } from "../../../context/AuthContext"; // ✅ Import AuthContext
import { useTranslation } from "react-i18next";

const API_BASE_URL = BASE_URL;

const resolveUrl = (base, maybePath) => {
  if (!maybePath || typeof maybePath !== "string") return null;
  if (maybePath.startsWith("http")) return maybePath;
  return `${base}${maybePath.startsWith("/") ? "" : "/"}${maybePath}`;
};

const ShopDetailsScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { t } = useTranslation();
  
  // ✅ Get user from context
  const { user } = useContext(AuthContext);
  const isMerchant = user?.role === 'merchant'; // Check if merchant

  // ... (Keep all your existing params logic) ...
  const {
    shopId: shopIdParam,
    shopData: shopDataParam,
    shop: shopParam,
    showButtons = false,
  } = route.params || {};

  const shopId = shopIdParam || shopDataParam?._id || shopDataParam?.id || shopParam?._id || shopParam?.id;
  const initialShopData = shopDataParam || shopParam || null;

  const [loading, setLoading] = useState(!initialShopData);
  const [error, setError] = useState("");
  const [shopRaw, setShopRaw] = useState(initialShopData);

  // ... (Keep fetchShopDetails and useEffects exactly as is) ...
  // silent = pull-to-refresh: keep current content on screen, don't swap to an error view
  const fetchShopDetails = useCallback(async ({ silent = false } = {}) => {
    if (!shopId) {
      if (silent) return;
      setError("Shop ID is missing.");
      setLoading(false);
      return;
    }
    try {
      if (!silent) setLoading(true);
      setError("");
      const res = await fetch(`${API_BASE_URL}/api/shops/${shopId}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message || "Failed to load shop details.");
      const data = json?.data || json?.shop || json;
      setShopRaw(data);
    } catch (e) {
      if (silent) console.warn("Shop refresh failed:", e?.message);
      else setError(e.message || "Failed to load shop details.");
    } finally {
      if (!silent) setLoading(false);
    }
  }, [shopId]);

  const [refreshKey, setRefreshKey] = useState(0);
  const { refreshing, onRefresh } = useRefresh(async () => {
    setRefreshKey((k) => k + 1); // analytics section re-fetches too
    await fetchShopDetails({ silent: true });
  });

  useEffect(() => {
    if (shopId) {
      fetchShopDetails();
    } else if (!initialShopData) {
      setError("No shop ID or data provided.");
      setLoading(false);
    }
  }, [shopId, fetchShopDetails]);

  // ... (Keep shop useMemo transform exactly as is) ...
  const shop = React.useMemo(() => {
    if (!shopRaw) return null;
    // ... (Your existing transformation logic stays here) ...
    // ... Copy your full useMemo logic from previous message ...
    try {
        const photos = [];
        if (shopRaw.shopFrontPhoto) {
            const url = resolveUrl(API_BASE_URL, shopRaw.shopFrontPhoto);
            if (url) photos.push(url);
        }
        if (shopRaw.photos && Array.isArray(shopRaw.photos)) {
            shopRaw.photos.forEach((p) => {
            const url = resolveUrl(API_BASE_URL, p);
            if (url) photos.push(url);
            });
        }
        
        let coordinates = { latitude: 25.276987, longitude: 55.296249 };
        if (shopRaw.location?.coordinates && Array.isArray(shopRaw.location.coordinates)) {
            const [lng, lat] = shopRaw.location.coordinates;
            if (typeof lat === "number" && typeof lng === "number" && !isNaN(lat) && !isNaN(lng)) {
            coordinates = { latitude: lat, longitude: lng };
            }
        }

        const supportedBrands = [];
        if (Array.isArray(shopRaw.brands)) {
            shopRaw.brands.forEach((b) => {
            if (typeof b === "string") supportedBrands.push(b);
            else if (b?.name) supportedBrands.push(b.name);
            });
        }

        const categories = [];
        if (Array.isArray(shopRaw.industrialAreas)) {
            shopRaw.industrialAreas.forEach((a) => {
            if (typeof a === "string") categories.push(a);
            else if (a?.name) categories.push(a.name);
            });
        }

        const ratingSummary = {
            Amenities: Number(shopRaw.avgAmenitiesRating) || 0,
            Communication: Number(shopRaw.avgCommunicationRating) || 0,
            "Value for Money": Number(shopRaw.avgValueForMoneyRating) || 0,
            Hygiene: Number(shopRaw.avgHygieneRating) || 0,
        };

        const ownerName = shopRaw.merchant?.fullName || "Shop Owner";
        const ownerAvatar = resolveUrl(API_BASE_URL, shopRaw.merchant?.avatar) || "https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=200";

        return {
            id: shopRaw._id || shopRaw.id || shopId,
            name: shopRaw.shopName || "Shop",
            businessType: shopRaw.businessType || "",
            shortDescription: shopRaw.shortDescription || "",
            owner: { name: ownerName, avatar: ownerAvatar },
            stats: {
            reviewsCount: Number(shopRaw.reviewCount) || 0,
            likes: Number(shopRaw.likesCount) || 0,
            dislikes: Number(shopRaw.dislikesCount) || 0,
            },
            photos: photos.length > 0 ? photos : ["https://images.pexels.com/photos/4489736/pexels-photo-4489736.jpeg?auto=compress&cs=tinysrgb&w=600"],
            info: {
            location: shopRaw.fullAddress || shopRaw.industrialAreaName || shopRaw.location?.formattedAddress || "Location not available",
            phone: shopRaw.contactPhone || "Not available",
            openingHours: shopRaw.openingHours || "Sat-Thu: 8AM-7PM",
            },
            supportedBrands: supportedBrands.length > 0 ? supportedBrands : ["General Parts"],
            categories: categories.length > 0 ? categories : ["Spare Parts"],
            ratingSummary,
            likes: Number(shopRaw.likesCount) || 0,
            dislikes: Number(shopRaw.dislikesCount) || 0,
            coordinates,
            status: shopRaw.status,
            documentationStatus: shopRaw.documentationStatus,
            isVerified: shopRaw.documentationStatus === "verified",
            isMostPopular: shopRaw.isMostPopular,
            raw: shopRaw,
        };
    } catch (transformError) {
        return null;
    }
  }, [shopRaw, shopId]);

  // ... (Keep headerShopData and Error/Loading states exactly as is) ...
  const headerShopData = React.useMemo(() => {
    if (!shop) return null;
    return {
        id: shop.id,
        name: shop.name,
        shopName: shop.name,
        businessType: shop.businessType,
        location: shop.info?.location,
        industrialAreaName: shop.info?.location,
        fullAddress: shop.info?.location,
        distanceKm: null,
        likes: shop.likes,
        likesCount: shop.likes,
        dislikes: shop.dislikes,
        dislikesCount: shop.dislikes,
        reviews: shop.stats?.reviewsCount,
        reviewCount: shop.stats?.reviewsCount,
        isVerified: shop.isVerified,
        documentationStatus: shop.documentationStatus,
        shopFrontPhoto: shop.photos?.[0],
        coverImage: shop.photos?.[0],
        image: shop.photos?.[0],
        raw: shop.raw,
    };
  }, [shop]);

  if (!route.params || loading && !shopRaw || error || !shop) {
     // (Keep your existing error/loading JSX block here)
     return (
        <SafeAreaView style={styles.safeArea}>
            <View style={styles.container}>
            <HeaderBar title={t('shop_detail.header')} onBack={() => navigation.goBack()} showButtons={showButtons} navigation={navigation} shopId={shopId} shopData={null} />
            <View style={styles.centerContent}>
                {loading ? <ActivityIndicator size="large" color="#0E7A43" /> : <Text style={styles.errorText}>{error || "Shop not found"}</Text>}
            </View>
            </View>
        </SafeAreaView>
     );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <HeaderBar
          title={t('shop_detail.header')}
          onBack={() => navigation.goBack()}
          showButtons={showButtons}
          navigation={navigation}
          shopId={shop.id}
          shopData={headerShopData}
          hideDelete={true}
        />

        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl {...REFRESH_COLORS} refreshing={refreshing} onRefresh={onRefresh} />}
          contentContainerStyle={[
            styles.scrollContent, 
            // ✅ Remove extra padding if merchant (since no bottom actions)
            isMerchant && { paddingBottom: 40 }
          ]}
        >
          {/* ... (Keep all your existing sections: Title, Owner, Photos, Info, Pills, Reviews, Map) ... */}
          
          <View style={styles.titleRow}>
            <View style={styles.titleLeft}>
              <Text style={styles.shopName} numberOfLines={1}>{shop.name}</Text>
              {shop.businessType ? <View style={styles.businessTypeBadge}><Text style={styles.businessTypeText}>{shop.businessType}</Text></View> : null}
            </View>
            {shop.isVerified && <View style={styles.verifiedBadge}><Ionicons name="checkmark-circle" size={14} color="#0E7A43" /><Text style={styles.verifiedBadgeText}>{t('shop_detail.verified')}</Text></View>}
          </View>

          {shop.shortDescription ? <Text style={styles.description}>{shop.shortDescription}</Text> : null}

          <OwnerCard owner={shop.owner} stats={shop.stats} navigation={navigation} shopId={shop.id} />
          <PhotosGrid photos={shop.photos} />
          <InfoSection info={shop.info} />
          
          {/* ✅ Show analytics for shop owners */}
          <AnalyticsSection shopId={shop.id} isMerchant={isMerchant} refreshKey={refreshKey} />
          
          <PillsSection title={t('shop_detail.supported_brands')} items={shop.supportedBrands} />
          {shop.categories.length > 0 && <PillsSection title={t('shop_detail.categories')} items={shop.categories} />}
          {console.log(shop,'shop')}
          <LikesFeedbackCard
            ratingSummary={shop.ratingSummary}
            likes={shop.likes}
            dislikes={shop.dislikes}
            reviews={shop.reviews}
            shopId={shop.id}
            navigation={navigation}
            shopName={shop.shopName}
          />

          <MapSection
            owner={shop.owner}
            shopName={shop.name}
            coordinates={shop.coordinates}
            isVerified={shop.isVerified}
          />

          <View style={{ height: 24 }} />
        </ScrollView>

        {/* ✅ Conditionally render BottomActions */}
        {!isMerchant && (
          <BottomActions
            phone={shop.info.phone}
            coordinates={shop.coordinates}
            shopName={shop.name}
            shopId={shop.id}
          />
        )}
      </View>
    </SafeAreaView>
  );
};

export default ShopDetailsScreen;

// ... (Keep existing styles) ...
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 120, // ✅ This will be overridden for merchants above
  },
  // ... (rest of your styles)
  centerContent: { flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: 20 },
  loadingText: { marginTop: 12, fontSize: 14, color: "#55625A" },
  errorText: { fontSize: 14, color: "#DC2626", textAlign: "center", marginTop: 12 },
  retryText: { marginTop: 12, fontSize: 14, fontWeight: "600", color: "#0E7A43" },
  titleRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", marginTop: 8, gap: 12 },
  titleLeft: { flex: 1, flexDirection: "column" },
  shopName: { fontSize: 20, fontWeight: "700", color: "#0D1210" },
  businessTypeBadge: { alignSelf: "flex-start", backgroundColor: "#EAF6EF", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, marginTop: 6 },
  businessTypeText: { fontSize: 12, color: "#0E7A43", fontWeight: "500" },
  verifiedBadge: { flexDirection: "row", alignItems: "center", backgroundColor: "#D1FAE5", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, gap: 4 },
  verifiedBadgeText: { fontSize: 12, color: "#0E7A43", fontWeight: "600" },
  description: { fontSize: 14, color: "#55625A", marginTop: 10, marginBottom: 4, lineHeight: 20 },
});