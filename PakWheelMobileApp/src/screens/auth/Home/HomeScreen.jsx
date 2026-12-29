// HomeScreen.jsx
import React, { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { View, StyleSheet, FlatList, Text, TouchableOpacity, RefreshControl } from "react-native";
import useRefresh, { REFRESH_COLORS } from "../../../hooks/useRefresh";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Header from "./components/Header";
import TopBar from "./components/TopBar";
import PopularSlider from "./components/PopularSlider";
import BrandGrid from "./components/BrandGrid";
import NearYouList from "./components/NearYouList";
import BottomTab from "./components/BottomTab";
import FilterBottomSheet from "./components/FilterBottomSheet";

// ✅ Import location hook
import { useUserLocation } from "../../../hooks/useUserLocation";
import { API_BASE_URL as BASE_URL } from "../../../config/api";
import { readCache, writeCache, fetchJsonWithRetry } from "../../../utils/cachedFetch";
import { useTranslation } from 'react-i18next';

const API_BASE_URL = BASE_URL

const normalizeList = (json) =>
  json?.data?.brands ||
  json?.data?.items ||
  json?.data?.data ||
  json?.data ||
  json?.brands ||
  json?.items ||
  [];

export default function HomeScreen({ navigation }) {
  const { t } = useTranslation();
  // Home has no SafeAreaView: the list started at y=0, so the iOS refresh spinner was drawn
  // under the status bar / Dynamic Island (invisible). Start the list below the inset instead
  // and keep the content where it was (old paddingTop 80 = inset + gap).
  const insets = useSafeAreaInsets();
  // ✅ Use location hook
  const {
    latitude: userLat,
    longitude: userLng,
    loading: locationLoading,
    hasPermission,
    isDefault,
    refreshLocation,
  } = useUserLocation({ autoFetch: true });

  const [brands, setBrands] = useState([]);
  const [popularShops, setPopularShops] = useState([]);
  const [searchValue, setSearchValue] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  // true until cache or network answers, so the first frame shows skeletons (not "No brands")
  const [loadingBrands, setLoadingBrands] = useState(true);
  const [loadingPopular, setLoadingPopular] = useState(true);

  const [brandsError, setBrandsError] = useState("");
  const [popularError, setPopularError] = useState("");

  // ✅ Bottom sheet state
  const [filterOpen, setFilterOpen] = useState(false);

  // ✅ Location status for UI feedback
  const locationStatus = useMemo(() => {
    if (locationLoading) return { type: 'loading', message: t('home.getting_location') };
    if (isDefault) return { type: 'default', message: t('home.enable_location') };
    if (!hasPermission) return { type: 'denied', message: t('home.location_denied') };
    return { type: 'granted', message: t('home.location_found') };
  }, [locationLoading, isDefault, hasPermission]);

  // Popular shops + brands: independent of location, fetched in parallel.
  // Cached copies (AsyncStorage) render instantly; network refreshes them.
  // Each request has a timeout + one retry (cold serverless starts can stall).
  // force=true (pull-to-refresh) skips the cache and keeps the current lists visible.
  const aliveRef = useRef(true);
  const abortRef = useRef(null);
  useEffect(() => () => { aliveRef.current = false; abortRef.current?.abort(); }, []);

  const loadHomeLists = useCallback(async ({ force = false } = {}) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const alive = () => aliveRef.current && !controller.signal.aborted;

    const load = async ({ cacheKey, url, setData, setLoading, setError, fallbackMsg }) => {
      const cached = force ? null : await readCache(cacheKey);
      if (!alive()) return;
      if (cached) {
        setData(cached);
        setLoading(false); // show cached list now; refresh silently
      } else if (!force) {
        setLoading(true);
      }
      setError("");
      try {
        const json = await fetchJsonWithRetry(url, { signal: controller.signal, timeoutMs: 12000, retries: 1 });
        const list = normalizeList(json);
        const data = Array.isArray(list) ? list : [];
        if (!alive()) return;
        setData(data);
        writeCache(cacheKey, data);
      } catch (e) {
        if (e.name === "AbortError" || !alive()) return;
        // Keep whatever is on screen (cache / previous data); only error when empty.
        if (!cached && !force) {
          setData([]);
          setError(e.message || fallbackMsg);
        }
      } finally {
        if (alive()) setLoading(false);
      }
    };

    await Promise.all([
      load({ cacheKey: "home:brands", url: `${API_BASE_URL}/api/brands`, setData: setBrands, setLoading: setLoadingBrands, setError: setBrandsError, fallbackMsg: "Failed to load brands" }),
      load({ cacheKey: "home:popular", url: `${API_BASE_URL}/api/shops/popular?limit=10`, setData: setPopularShops, setLoading: setLoadingPopular, setError: setPopularError, fallbackMsg: "Failed to load popular shops" }),
    ]);
  }, []);

  useEffect(() => {
    loadHomeLists();
  }, [loadHomeLists]);

  // Pull-to-refresh: brands + popular (network, no cache) and "Near you" / search.
  const [refreshKey, setRefreshKey] = useState(0);
  const { refreshing, onRefresh } = useRefresh(async () => {
    setRefreshKey((k) => k + 1);
    await loadHomeLists({ force: true });
  });

  // ✅ Open sheet on filter icon press
  const handleFilterIconPress = useCallback(() => {
    setFilterOpen(true);
  }, []);

  // Debounced search: fetch shops by search term (shop name or owner name)
  useEffect(() => {
    const term = (searchValue || "").trim();
    if (!term) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    let mounted = true;
    setSearching(true);
    const id = setTimeout(async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/shops?search=${encodeURIComponent(term)}&limit=20`);
        const json = await res.json();
        const list = normalizeList(json);
        if (!mounted) return;
        setSearchResults(Array.isArray(list) ? list : []);
      } catch (e) {
        if (!mounted) return;
        setSearchResults([]);
      } finally {
        if (mounted) setSearching(false);
      }
    }, 300);

    return () => {
      mounted = false;
      clearTimeout(id);
    };
  }, [searchValue, refreshKey]);

  const closeFilterSheet = useCallback(() => {
    setFilterOpen(false);
  }, []);

  // ✅ Handle location banner press
  const handleLocationBannerPress = useCallback(() => {
    refreshLocation();
  }, [refreshLocation]);

  return (
    <View style={{ flex: 1, backgroundColor: "#fff" }}>
      <FlatList
        data={[{ key: "home" }]}
        keyExtractor={(item) => item.key}
        renderItem={() => (
          <>
            {/* ✅ Location status banner (show if using default location) */}
            {isDefault && !locationLoading && (
              <TouchableOpacity
                style={styles.locationBanner}
                onPress={handleLocationBannerPress}
                activeOpacity={0.8}
              >
                <Ionicons name="location-outline" size={18} color="#92400E" />
                <Text style={styles.locationBannerText}>
                  {locationStatus.message}
                </Text>
                <Ionicons name="chevron-forward" size={16} color="#92400E" />
              </TouchableOpacity>
            )}

            <PopularSlider
              navigation={navigation}
              data={searchResults && searchResults.length ? searchResults : popularShops}
              loading={searching ? searching : loadingPopular}
              error={popularError}
              apiBaseUrl={API_BASE_URL}
              // ✅ Pass location for "See All"
              userLat={userLat}
              userLng={userLng}
            />

            <BrandGrid
              navigation={navigation}
              data={brands}
              loading={loadingBrands}
              error={brandsError}
              apiBaseUrl={API_BASE_URL}
              onSeeAllClick={handleFilterIconPress}
              userLat={userLat}
              userLng={userLng}
            />

            {/* ✅ Pass location to NearYouList */}
            <NearYouList
              navigation={navigation}
              userLatitude={userLat}
              userLongitude={userLng}
              locationLoading={locationLoading}
              hasLocationPermission={hasPermission}
              isDefaultLocation={isDefault}
              onRefreshLocation={refreshLocation}
              overrideData={searchResults && searchResults.length ? searchResults : null}
              overrideLoading={searching}
              searchValue={searchValue}
              refreshKey={refreshKey}
            />

            {brandsError || popularError ? (
              <Text style={styles.inlineError}>
                {popularError || brandsError}
              </Text>
            ) : null}
          </>
        )}
        showsVerticalScrollIndicator={false}
        style={{ marginTop: insets.top }}
        contentContainerStyle={[styles.list, { paddingTop: Math.max(16, 80 - insets.top) }]}
        refreshControl={
          <RefreshControl {...REFRESH_COLORS} refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListHeaderComponent={
          <>
            <Header />
            <TopBar
              navigation={navigation}
              onFilterIconPress={handleFilterIconPress}
              searchValue={searchValue}
              onSearchChange={setSearchValue}
            />
          </>
        }
      />

      <BottomTab navigation={navigation} />

      {/* ✅ Filter as Bottom Sheet */}
      <FilterBottomSheet
        visible={filterOpen}
        apiBaseUrl={API_BASE_URL}
        onClose={closeFilterSheet}
        onSelectPopularSearch={(term) => {
          closeFilterSheet();
        }}
        onSelectBrand={(brand) => {
          navigation.navigate("ModelSelectionScreen", {
            brandId: brand._id || brand.id,
            brandName: brand.name,
            brand,
            lat: userLat,
            lng: userLng,
          });
          closeFilterSheet();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    paddingHorizontal: 20,
    paddingTop: 80,
    paddingBottom: 140,
  },
  inlineError: {
    marginTop: 8,
    color: "#DC2626",
    fontSize: 12,
  },
  // ✅ Location banner styles
  locationBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FEF3C7",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    marginBottom: 16,
  },
  locationBannerText: {
    flex: 1,
    marginLeft: 10,
    fontSize: 13,
    color: "#92400E",
    fontWeight: "500",
  },
});