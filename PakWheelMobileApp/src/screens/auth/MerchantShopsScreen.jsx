// src/screens/Merchant/MerchantShopsScreen.jsx
import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  StatusBar,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from "react-native";
import useRefresh, { REFRESH_COLORS } from "../../hooks/useRefresh";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";

import LogoHeader from "../../components/common/LogoHeader";
import BottomTab from "../auth/Home/components/BottomTab";
import TopBar from "../auth/Home/components/TopBar";
import { API_BASE_URL } from "../../config/api";
import { useTranslation } from 'react-i18next';

const resolveUrl = (base, maybePath) => {
  if (!maybePath || typeof maybePath !== "string") return null;
  if (maybePath.startsWith("http")) return maybePath;
  return `${base}${maybePath.startsWith("/") ? "" : "/"}${maybePath}`;
};

const MerchantShopsScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const fetchMyShops = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem("authToken");
      if (!token) {
        setError(t("profile.edit.not_authenticated"));
        setLoading(false);
        return;
      }

      const res = await fetch(`${API_BASE_URL}/api/shops/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const json = await res.json();

      if (res.ok) {
        setShops(json.data || []);
        setError("");
      } else {
        setError(json.message || t("merchant.shops_screen.load_failed"));
      }
    } catch (err) {
      setError(t("merchant.edit_shop.network_error"));
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch when screen focuses
  useFocusEffect(
    useCallback(() => {
      fetchMyShops();
    }, [fetchMyShops])
  );

  const { refreshing, onRefresh } = useRefresh(fetchMyShops);

  const handleEditShop = (id) => {
    navigation.navigate('EditShopScreen', { shopId: id });
  };

  const handleDeleteShop = async (id) => {
    Alert.alert(
      t("merchant.shops_screen.delete_title"),
      t("merchant.shops_screen.delete_warning"),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("common.delete"),
          style: "destructive",
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem("authToken");
              const res = await fetch(`${API_BASE_URL}/api/shops/${id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
              });

              if (res.ok) {
                // Remove from local state immediately
                setShops((prev) => prev.filter((s) => s._id !== id));
                Alert.alert(t("common.success"), t("merchant.shops_screen.delete_success"));
              } else {
                Alert.alert(t("common.error"), t("merchant.shops_screen.delete_failed"));
              }
            } catch (err) {
              Alert.alert(t("common.error"), t("merchant.edit_shop.network_error"));
            }
          },
        },
      ]
    );
  };

  // Filter shops locally based on search
  const filteredShops = shops.filter((shop) => 
    shop.shopName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.root}>
        {/* Logo */}
        <View style={styles.logoWrapper}>
          <LogoHeader />
        </View>

        {/* Search row */}
        <View style={styles.searchRow}>
          <TopBar 
            navigation={navigation} 
            showFilter={false} 
            showSearch={false} // ✅ Hide Search
          />
        </View>

        {/* Content */}
        {loading && !refreshing ? (
          <View style={styles.centerContent}>
            <ActivityIndicator size="large" color="#0E7A43" />
          </View>
        ) : error ? (
          <View style={styles.centerContent}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={fetchMyShops} style={styles.retryBtn}>
              <Text style={styles.retryText}>{t("common.retry")}</Text>
            </TouchableOpacity>
          </View>
        ) : shops.length === 0 ? (
          <View style={styles.centerContent}>
            <Text style={styles.emptyText}>
              {search ? t("merchant.shops_screen.no_search_results") : t('merchant.shops_screen.no_shops')}
            </Text>
          </View>
        ) : (
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl {...REFRESH_COLORS} refreshing={refreshing} onRefresh={onRefresh} />
            }
          >
            {shops.map((shop) => (
              <ShopCard
                key={shop._id}
                shop={shop}
                onEdit={() => handleEditShop(shop._id)}
                onDelete={() => handleDeleteShop(shop._id)}
                navigation={navigation}
              />
            ))}
            
            {/* Spacer for bottom tab */}
            <View style={{ height: 90 }} />
          </ScrollView>
        )}

        {/* Bottom navigation pill */}
        <BottomTab navigation={navigation} />
      </View>
    </SafeAreaView>
  );
};

const ShopCard = ({ shop, onEdit, onDelete, navigation }) => {
  const { t } = useTranslation();
  const imageUrl = resolveUrl(API_BASE_URL, shop.shopFrontPhoto) || 
    "https://images.pexels.com/photos/4489732/pexels-photo-4489732.jpeg?auto=compress&cs=tinysrgb&w=800";

  const isVerified = shop.documentationStatus === 'verified';

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      style={styles.card}
      onPress={() =>
        navigation.navigate('ShopDetailsScreen', { shopId: shop._id, showButtons: true })
      }
    >
      {/* Image with verified + reviews */}
      <View style={styles.imageWrapper}>
        <Image source={{ uri: imageUrl }} style={styles.cardImage} />
        <View style={styles.cardTopOverlay}>
          {isVerified && (
            <View style={styles.verifiedRow}>
              <Ionicons
                name="checkmark-circle"
                size={14}
                color="#0E7A43"
                style={{ marginRight: 4 }}
              />
              <Text style={styles.verifiedText}>{t('merchant.shops_screen.verified')}</Text>
            </View>
          )}
          <TouchableOpacity
            onPress={() =>
              navigation.navigate('ShopLikesReviewsScreen', {
                shopId: shop._id,
                shopName: shop.shopName,
              })
            }
            style={styles.reviewsLink}
          >
            <Text style={styles.reviewsLinkText}>({shop.reviewCount || 0} reviews)</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Name + location + likes */}
      <View style={styles.cardBody}>
        <Text style={styles.cardTitle}>{shop.shopName}</Text>
        <View style={styles.metaRow}>
          <View style={styles.locationRow}>
            <Ionicons name="location-outline" size={15} color="#0D1210" />
            <Text style={styles.locationText} numberOfLines={1}>
              {shop.industrialAreaName || shop.fullAddress || "Location N/A"}
            </Text>
          </View>

          <View style={styles.likesRow}>
            <View style={styles.likeItem}>
              <Ionicons name="thumbs-up" size={16} color="#0E7A43" />
              <Text style={styles.likeText}>{shop.likesCount || 0}</Text>
            </View>
            <View style={styles.likeItem}>
              <Ionicons name="thumbs-down" size={16} color="#DC2626" />
              <Text style={styles.dislikeText}>{shop.dislikesCount || 0}</Text>
            </View>
          </View>
        </View>
        
        {/* Status Badge */}
        <View style={styles.statusRow}>
          <View style={[
            styles.statusBadge, 
            shop.status === 'active' ? styles.statusActive : 
            shop.status === 'rejected' ? styles.statusRejected : 
            styles.statusPending
          ]}>
            <Text style={[
              styles.statusText,
              shop.status === 'active' ? styles.statusTextActive : 
              shop.status === 'rejected' ? styles.statusTextRejected : 
              styles.statusTextPending
            ]}>
              {shop.status ? shop.status.toUpperCase() : "UNKNOWN"}
            </Text>
          </View>
        </View>
      </View>

      {/* Bottom buttons */}
      <View style={styles.cardButtonsRow}>
        <TouchableOpacity
          style={styles.editButton}
          activeOpacity={0.9}
          onPress={onEdit}
        >
          <Text style={styles.editButtonText}>{t('merchant.shops_screen.edit_shop')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.deleteButton}
          activeOpacity={0.9}
          onPress={onDelete}
        >
          <Text style={styles.deleteButtonText}>{t('merchant.shops_screen.delete_shop')}</Text>
        </TouchableOpacity>
      </View>

      {/* Models & Years button — COMMENTED OUT (merchants no longer manage models/years directly)
      {(shop.status === 'active' || shop.documentationStatus === 'verified') && (
        <View style={styles.modelsButtonRow}>
          <TouchableOpacity
            style={styles.modelsButton}
            activeOpacity={0.9}
            onPress={() =>
              navigation.navigate('MerchantShopModelsScreen', {
                shopId: shop._id,
                shopName: shop.shopName,
                brandIds: shop.brands || [],
              })
            }
          >
            <Ionicons name="car-sport-outline" size={16} color="#fff" style={{ marginRight: 6 }} />
            <Text style={styles.modelsButtonText}>Manage Models & Years</Text>
          </TouchableOpacity>
        </View>
      )}
      */}
    </TouchableOpacity>
  );
};

export default MerchantShopsScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  root: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  logoWrapper: {
    alignItems: "center",
    marginTop: 8,
  },
  searchRow: {
    paddingHorizontal: 16,
    marginTop: 12,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 14,
    marginBottom: 10,
  },
  retryBtn: {
    padding: 10,
    backgroundColor: '#EFF4F1',
    borderRadius: 8,
  },
  retryText: {
    color: '#0D1210',
    fontWeight: '600',
  },
  emptyText: {
    color: '#55625A',
    fontSize: 16,
    textAlign: 'center',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
  },
  
  // Card
  card: {
    backgroundColor: "#f3eeeeff",
    borderRadius: 18,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  imageWrapper: {
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    overflow: "hidden",
    position: "relative",
  },
  cardImage: {
    width: "100%",
    height: 140,
    resizeMode: 'cover',
  },
  cardTopOverlay: {
    position: "absolute",
    top: 10,
    left: 12,
    right: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  verifiedRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ECFDF3",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  verifiedText: {
    fontSize: 11,
    color: "#0A5E33",
    fontWeight: "600",
  },
  reviewsLink: {
    backgroundColor: "white",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  reviewsLinkText: {
    fontSize: 11,
    color: "#0E7A43",
    fontWeight: "600",
  },
  cardBody: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0D1210",
    marginBottom: 6,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 10,
  },
  locationText: {
    marginLeft: 4,
    fontSize: 12,
    color: "#3E4A43",
    flex: 1,
  },
  likesRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  likeItem: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: 10,
  },
  likeText: {
    fontSize: 12,
    color: "#0E7A43",
    fontWeight: "600",
    marginLeft: 4,
  },
  dislikeText: {
    fontSize: 12,
    color: "#DC2626",
    fontWeight: "600",
    marginLeft: 4,
  },
  
  // Status Badge
  statusRow: {
    flexDirection: 'row',
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
  },
  statusActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  statusPending: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  statusRejected: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  statusTextActive: { color: '#0E7A43' },
  statusTextPending: { color: '#D97706' },
  statusTextRejected: { color: '#DC2626' },

  cardButtonsRow: {
    flexDirection: "row",
    paddingHorizontal: 14,
    gap: 10,
    marginBottom: 14,
    marginTop: 8,
  },
  editButton: {
    flex: 1,
    backgroundColor: "#0E7A43",
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 8,
  },
  deleteButton: {
    flex: 1,
    backgroundColor: "#DC2626",
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 8,
  },
  editButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  deleteButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#FFFFFF",
  },

  modelsButtonRow: {
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  modelsButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0E7A43",
    paddingVertical: 10,
    borderRadius: 8,
  },
  modelsButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#FFFFFF",
  },
});