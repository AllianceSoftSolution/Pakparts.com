// YearSelectionScreen.jsx
// User selects a manufacturing year after picking a model, before seeing shops.
import React, { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Image,
  RefreshControl,
} from "react-native";
import useRefresh, { REFRESH_COLORS } from "../../hooks/useRefresh";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { API_BASE_URL as BASE_URL, resolveImageUrl } from "../../config/api";

const API_BASE_URL = BASE_URL;

export default function YearSelectionScreen({ navigation, route }) {
  const { t } = useTranslation();
  const brand = route?.params?.brand;
  const brandId = route?.params?.brandId || "";
  const brandName = route?.params?.brandName || "Brand";
  const model = route?.params?.model;
  const modelId = route?.params?.modelId || "";
  const modelName = route?.params?.modelName || "Model";
  const userLat = route?.params?.lat;
  const userLng = route?.params?.lng;

  const [years, setYears] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // silent = pull-to-refresh: keep the grid visible, don't wipe it on error
  const loadYears = useCallback(async ({ signal, silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      setError("");
      const res = await fetch(
        `${API_BASE_URL}/api/years?model=${encodeURIComponent(modelId)}`,
        { signal }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message || "Failed to load years");
      const list = json?.years || json?.data || [];
      setYears(
        (Array.isArray(list) ? list : []).sort(
          (a, b) => (b.year || 0) - (a.year || 0)
        )
      );
    } catch (e) {
      if (e.name === "AbortError") return;
      if (silent) { console.warn("Years refresh failed:", e?.message); return; }
      setError(e.message || "Failed to load years");
      setYears([]);
    } finally {
      if (!silent && !signal?.aborted) setLoading(false);
    }
  }, [modelId]);

  useEffect(() => {
    const controller = new AbortController();
    loadYears({ signal: controller.signal });
    return () => controller.abort();
  }, [loadYears]);

  const { refreshing, onRefresh } = useRefresh(() => loadYears({ silent: true }));

  const handleSelectYear = useCallback(
    (yearItem) => {
      navigation.navigate("FilterResultScreen", {
        brand,
        brandId,
        brandName,
        model,
        modelId,
        modelName,
        yearId: yearItem._id || yearItem.id,
        yearValue: yearItem.year,
        lat: userLat,
        lng: userLng,
      });
    },
    [navigation, brand, brandId, brandName, model, modelId, modelName, userLat, userLng]
  );

  const handleSkip = useCallback(() => {
    navigation.navigate("FilterResultScreen", {
      brand,
      brandId,
      brandName,
      model,
      modelId,
      modelName,
      lat: userLat,
      lng: userLng,
    });
  }, [navigation, brand, brandId, brandName, model, modelId, modelName, userLat, userLng]);

  const renderYear = useCallback(
    ({ item }) => {
      const imageUrl = item.image
        ? resolveImageUrl
          ? resolveImageUrl(item.image)
          : item.image.startsWith("http")
          ? item.image
          : `${API_BASE_URL}${item.image}`
        : null;

      return (
        <TouchableOpacity
          style={styles.card}
          activeOpacity={0.85}
          onPress={() => handleSelectYear(item)}
        >
          {imageUrl ? (
            <Image source={{ uri: imageUrl }} style={styles.cardImage} />
          ) : (
            <View style={styles.cardImagePlaceholder}>
              <Ionicons name="calendar-outline" size={40} color="#7B8880" />
            </View>
          )}
          {/* Gradient overlay */}
          <View style={styles.cardOverlay} />
          <View style={styles.cardLabelWrap}>
            <Text style={styles.cardName} numberOfLines={1}>
              {item.year}
            </Text>
          </View>
        </TouchableOpacity>
      );
    },
    [handleSelectYear]
  );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            activeOpacity={0.8}
            style={styles.backBtn}
          >
            <Ionicons name="chevron-back" size={22} color="#0D1210" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>{t('year_selection.title')}</Text>
            <Text style={styles.headerSubtitle}>
              {brandName} · {modelName}
            </Text>
          </View>
          <TouchableOpacity onPress={handleSkip} activeOpacity={0.8}>
            <Text style={styles.skipText}>{t('year_selection.skip')}</Text>
          </TouchableOpacity>
        </View>

        {/* Content */}
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="small" color="#0D1210" />
            <Text style={styles.loadingText}>{t('year_selection.loading')}</Text>
          </View>
        ) : error ? (
          <View style={styles.center}>
            <Ionicons name="alert-circle-outline" size={36} color="#DC2626" />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={handleSkip} style={styles.skipBtn}>
              <Text style={styles.skipBtnText}>{t('year_selection.show_all', { modelName })}</Text>
            </TouchableOpacity>
          </View>
        ) : years.length === 0 ? (
          <View style={styles.center}>
            <Ionicons name="calendar-outline" size={36} color="#7B8880" />
            <Text style={styles.emptyText}>{t('year_selection.empty')}</Text>
            <TouchableOpacity onPress={handleSkip} style={styles.skipBtn}>
              <Text style={styles.skipBtnText}>{t('year_selection.show_all', { modelName })}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            key="years-2col"
            data={years}
            keyExtractor={(item) => item._id || item.id || String(item.year)}
            renderItem={renderYear}
            numColumns={2}
            contentContainerStyle={styles.grid}
            showsVerticalScrollIndicator={false}
            columnWrapperStyle={styles.row}
            refreshControl={<RefreshControl {...REFRESH_COLORS} refreshing={refreshing} onRefresh={onRefresh} />}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FFFFFF" },
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#EFF4F1",
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#EFF4F1",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  headerTitle: { fontSize: 18, fontWeight: "700", color: "#0D1210" },
  headerSubtitle: { fontSize: 13, color: "#55625A", marginTop: 2 },
  skipText: { fontSize: 14, fontWeight: "600", color: "#0E7A43" },
  grid: { padding: 16, paddingBottom: 40 },
  row: { justifyContent: "flex-start", gap: 12, marginBottom: 12 },
  card: {
    width: "47%",
    height: 160,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#EFF4F1",
    borderWidth: 1,
    borderColor: "#D9E2DC",
  },
  cardImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  cardImagePlaceholder: {
    width: "100%",
    height: "100%",
    backgroundColor: "#EFF4F1",
    alignItems: "center",
    justifyContent: "center",
  },
  cardOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 60,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  cardLabelWrap: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 10,
    paddingBottom: 10,
    paddingTop: 6,
  },
  cardName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  loadingText: { marginTop: 12, fontSize: 14, color: "#55625A" },
  errorText: {
    marginTop: 12,
    fontSize: 14,
    color: "#DC2626",
    textAlign: "center",
  },
  emptyText: {
    marginTop: 12,
    fontSize: 14,
    color: "#55625A",
    textAlign: "center",
  },
  skipBtn: {
    marginTop: 20,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: "#0D1210",
    borderRadius: 10,
  },
  skipBtnText: { color: "#FFFFFF", fontSize: 14, fontWeight: "600" },
});
