// src/screens/Shop/ShopLikesReviewsScreen.jsx
import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  StatusBar,
  ActivityIndicator,
  FlatList,
  Alert,
  RefreshControl,
} from "react-native";
import { Ionicons, Feather } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { SafeAreaView } from 'react-native-safe-area-context';
import useRefresh, { REFRESH_COLORS } from "../../../hooks/useRefresh";
import { API_BASE_URL } from "../../../config/api";
import BottomTab from "../Home/components/BottomTab";
import { useTranslation } from "react-i18next";

// Helper for avatar
const resolveUrl = (base, maybePath) => {
  if (!maybePath || typeof maybePath !== "string") return null;
  if (maybePath.startsWith("http")) return maybePath;
  return `${base}${maybePath.startsWith("/") ? "" : "/"}${maybePath}`;
};

const ShopLikesReviewsScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { t } = useTranslation();
  const { shopId, shopName } = route.params || {};

  const [loading, setLoading] = useState(true);
  const [shopStats, setShopStats] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  // 1. Fetch Shop Stats (Aggregates)
  const fetchShopStats = useCallback(async () => {
    if (!shopId) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/shops/${shopId}`);
      const json = await res.json();
      if (res.ok) {
        const data = json.data || json.shop;
        setShopStats({
          Amenities: Number(data.avgAmenitiesRating) || 0,
          Communication: Number(data.avgCommunicationRating) || 0,
          "Value for Money": Number(data.avgValueForMoneyRating) || 0,
          Hygiene: Number(data.avgHygieneRating) || 0,
          likes: data.likesCount || 0,
          dislikes: data.dislikesCount || 0,
        });
      }
    } catch (e) {
      console.error("Failed to load shop stats:", e);
    }
  }, [shopId]);

  // 2. Fetch Reviews List
  const fetchReviews = useCallback(async (pageNum = 1) => {
    if (!shopId) return;
    try {
      // Endpoint aligned with your backend routes: GET /api/reviews/shop/:shopId
      const res = await fetch(`${API_BASE_URL}/api/reviews/shop/${shopId}?page=${pageNum}&limit=10`);
      const json = await res.json();
      
      if (res.ok) {
        const newReviews = json.data || [];
        console.log(newReviews,'reviews')
        if (pageNum === 1) {
          setReviews(newReviews);
        } else {
          setReviews(prev => [...prev, ...newReviews]);
        }
        // Check pagination meta
        const totalPages = json.meta?.totalPages || 1;
        setHasMore(pageNum < totalPages);
      }
    } catch (e) {
      console.error("Failed to load reviews:", e);
    }
  }, [shopId]);

  // 3. Initial Load
  useEffect(() => {
    let isMounted = true;

    if (!shopId) {
      setLoading(false);
      return;
    }

    const init = async () => {
      setLoading(true);
      await Promise.all([
        fetchShopStats(),
        fetchReviews(1)
      ]);
      if (isMounted) setLoading(false);
    };

    init();

    return () => { isMounted = false; };
  }, [shopId, fetchShopStats, fetchReviews]);

  // Pull-to-refresh: stats + reviews from page 1
  const { refreshing, onRefresh } = useRefresh(async () => {
    setPage(1);
    await Promise.all([fetchShopStats(), fetchReviews(1)]);
  });

  const handleLoadMore = () => {
    if (hasMore && !loading && !refreshing) {
      const nextPage = page + 1;
      setPage(nextPage);
      fetchReviews(nextPage);
    }
  };

  if (loading && !shopStats) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#0D1210" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.root}>
        {/* Header */}
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-back" size={20} color="#0D1210" />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {shopName ? `${shopName} Reviews` : "Shop Likes & Reviews"}
          </Text>
        </View>
        <View style={styles.headerDivider} />

        <FlatList
          data={reviews}
          keyExtractor={(item) => item._id || item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.5}
          refreshControl={<RefreshControl {...REFRESH_COLORS} refreshing={refreshing} onRefresh={onRefresh} />}
          
          // Header: Summary Card
          ListHeaderComponent={
            shopStats ? (
              <View style={styles.summaryCard}>
                <View style={styles.summaryLeft}>
                  {Object.entries(shopStats).map(([label, value]) => {
                    if (["likes", "dislikes"].includes(label)) return null;
                    return (
                      <View key={label} style={styles.summaryRow}>
                        <Text style={styles.summaryLabel}>{label}</Text>
                        <Text style={styles.summaryValue}>{value.toFixed(1)}</Text>
                      </View>
                    );
                  })}
                </View>

                <View style={styles.summaryRight}>
                  <View style={styles.likeRow}>
                    <Ionicons name="thumbs-up" size={18} color="#0E7A43" />
                    <Text style={styles.likeText}>{shopStats.likes}</Text>
                  </View>
                  <View style={styles.likeRow}>
                    <Ionicons name="thumbs-down" size={18} color="#DC2626" />
                    <Text style={styles.dislikeText}>{shopStats.dislikes}</Text>
                  </View>
                </View>
              </View>
            ) : null
          }

          renderItem={({ item }) => <ReviewCard review={item} />}
          
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>{t('shop_detail.no_written_reviews')}</Text>
            </View>
          }
          
          ListFooterComponent={
            hasMore && <ActivityIndicator style={{ padding: 10 }} color="#0D1210" />
          }
        />
      </View>
      <BottomTab navigation={navigation}/>
    </SafeAreaView>
  );
};

const ReviewCard = ({ review }) => {
  // Logic: >3 stars is a like, or explicit sentiment 'like'
  const rating = review.ratings ? 
    (review.ratings.amenities + review.ratings.communication + review.ratings.valueForMoney + review.ratings.hygiene) / 4 
    : 0;
    
  const isLike = review.sentiment === "like" || rating >= 3; 
  const iconColor = isLike ? "#0E7A43" : "#DC2626";
  
  const avatarUrl = resolveUrl(API_BASE_URL, review.user?.avatar);
  const userName = review.user?.fullName || "Anonymous";
  const date = review.createdAt ? new Date(review.createdAt).toLocaleDateString() : "";

  return (
    <View style={styles.reviewCard}>
      <View style={styles.reviewHeaderRow}>
        {avatarUrl ? (
          <Image source={{ uri: avatarUrl }} style={styles.reviewAvatar} />
        ) : (
          <View style={[styles.reviewAvatar, { backgroundColor: '#D9E2DC', justifyContent: 'center', alignItems: 'center' }]}>
            <Ionicons name="person" size={20} color="#7B8880" />
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Text style={styles.reviewName}>{userName}</Text>
          {/* Country field isn't in standard User model, hiding or placeholder */}
          <Text style={styles.reviewCountry}>{review.user?.country || ""}</Text>
        </View>
      </View>

      <View style={styles.reviewMetaRow}>
        <Ionicons
          name={isLike ? "thumbs-up" : "thumbs-down"}
          size={16}
          color={iconColor}
        />
        <Text style={styles.reviewDate}>{date}</Text>
      </View>

      {review.reviewDetail ? (
        <Text style={styles.reviewText}>{review.reviewDetail}</Text>
      ) : null}
    </View>
  );
};

export default ShopLikesReviewsScreen;

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  root: { flex: 1, backgroundColor: "#FFFFFF" },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  headerRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingTop: 4, paddingBottom: 8 },
  backButton: { paddingVertical: 4, paddingRight: 8 },
  headerTitle: { fontSize: 18, fontWeight: "600", color: "#0D1210", marginLeft: 4, flex: 1 },
  headerDivider: { height: StyleSheet.hairlineWidth, backgroundColor: "#D9E2DC" },

  scrollContent: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 32 },

  summaryCard: { backgroundColor: "#EFF4F1", borderRadius: 18, paddingVertical: 14, paddingHorizontal: 16, flexDirection: "row", justifyContent: "space-between", marginBottom: 16 },
  summaryLeft: { flex: 1 },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
  summaryLabel: { fontSize: 13, color: "#3E4A43" },
  summaryValue: { fontSize: 13, color: "#0D1210", fontWeight: "500" },
  summaryRight: { flexDirection: "row", gap: 10, alignItems: "flex-start", marginLeft: 16 },
  likeRow: { flexDirection: "row", alignItems: "center", marginBottom: 4 },
  likeText: { fontSize: 13, color: "#0E7A43", fontWeight: "600", marginLeft: 4 },
  dislikeText: { fontSize: 13, color: "#DC2626", fontWeight: "600", marginLeft: 4 },

  reviewCard: { backgroundColor: "#FFFFFF", borderRadius: 18, paddingVertical: 14, paddingHorizontal: 16, marginBottom: 10, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  reviewHeaderRow: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  reviewAvatar: { width: 40, height: 40, borderRadius: 20, marginRight: 10 },
  reviewName: { fontSize: 14, fontWeight: "600", color: "#0D1210" },
  reviewCountry: { fontSize: 11, color: "#55625A" },
  reviewMetaRow: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  reviewDate: { fontSize: 12, color: "#55625A", marginLeft: 6 },
  reviewText: { fontSize: 12, color: "#3E4A43", lineHeight: 18 },
  emptyContainer: { alignItems: 'center', padding: 20 },
  emptyText: { color: '#55625A' },
});