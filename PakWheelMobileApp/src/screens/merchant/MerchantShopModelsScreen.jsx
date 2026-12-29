// src/screens/merchant/MerchantShopModelsScreen.jsx
import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  StatusBar,
  ActivityIndicator,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Image,
  Pressable,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import useRefresh, { REFRESH_COLORS } from "../../hooks/useRefresh";
import { useNavigation, useRoute, useFocusEffect } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import { API_BASE_URL } from "../../config/api";
import { useTranslation } from "react-i18next";

// ─── helpers ────────────────────────────────────────────────────────────────
const toId     = (x) => (x && typeof x === "object" ? x._id   : x);
const toName   = (x) => (x && typeof x === "object" ? x.name  : String(x ?? ""));
const toYear   = (x) => (x && typeof x === "object" ? x.year  : x);
const toYearId = (x) => (x && typeof x === "object" ? x._id   : x);

// ─── component ──────────────────────────────────────────────────────────────
export default function MerchantShopModelsScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { shopId, shopName, brandIds } = useRoute().params || {};
  const shopBrandIds = (brandIds || []).map(toId);

  // ── core state ───────────────────────────────────────────────────────────
  const [linkedModels, setLinkedModels] = useState([]);
  const [linkedYears,  setLinkedYears]  = useState([]);
  const [brands,       setBrands]       = useState([]);
  const [loadingShop,  setLoadingShop]  = useState(true);
  const [savingShop,   setSavingShop]   = useState(false);
  const [searchQuery,  setSearchQuery]  = useState("");

  // ── add-model modal (COMMENTED OUT - merchants now select from admin-created models) ──
  // const [modelModalVisible,     setModelModalVisible]     = useState(false);
  // const [newModelName,          setNewModelName]          = useState("");
  // const [selectedBrandForModel, setSelectedBrandForModel] = useState(null);
  // const [savingModel,           setSavingModel]           = useState(false);

  // ── add-year modal (COMMENTED OUT - merchants now select from admin-created years) ──
  // const [yearModalVisible,     setYearModalVisible]     = useState(false);
  // const [newYearValue,         setNewYearValue]         = useState("");
  // const [selectedModelForYear, setSelectedModelForYear] = useState(null);
  // const [yearImage,            setYearImage]            = useState(null);
  // const [savingYear,           setSavingYear]           = useState(false);

  // ── select-model modal (NEW - pick from admin-created models) ────────────
  const [modelModalVisible,     setModelModalVisible]     = useState(false);
  const [availableModels,       setAvailableModels]       = useState([]);
  const [selectedBrandForModel, setSelectedBrandForModel] = useState(null);
  const [loadingModels,         setLoadingModels]         = useState(false);
  const [modelSearchQuery,      setModelSearchQuery]      = useState("");

  // ── select-year modal (NEW - pick from admin-created years) ──────────────
  const [yearModalVisible,      setYearModalVisible]      = useState(false);
  const [availableYears,        setAvailableYears]        = useState([]);
  const [selectedModelForYear,  setSelectedModelForYear]  = useState(null);
  const [loadingYears,          setLoadingYears]          = useState(false);
  const [yearSearchQuery,       setYearSearchQuery]       = useState("");

  // ── year-action popup (tap a year chip) ─────────────────────────────────
  const [yearActionVisible,  setYearActionVisible]  = useState(false);
  const [activeYear,         setActiveYear]         = useState(null);
  const [togglingYearStatus, setTogglingYearStatus] = useState(false);
  const [deletingYear,       setDeletingYear]       = useState(false);

  // ── per-model status toggle spinner ─────────────────────────────────────
  const [togglingModelId, setTogglingModelId] = useState(null);

  // ─────────────────────────────────────────────────────────────────────────
  // Data fetching
  // ─────────────────────────────────────────────────────────────────────────
  useFocusEffect(
    useCallback(() => {
      fetchShopData();
      fetchBrands();
    }, [shopId])
  );

  const fetchShopData = async ({ silent = false } = {}) => {
    if (!silent) setLoadingShop(true);
    try {
      const token = await AsyncStorage.getItem("authToken");
      const res   = await fetch(`${API_BASE_URL}/api/merchant/shops/${shopId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (res.ok) {
        const shop = json.data;
        setLinkedModels((shop.models || []).filter((m) => m && (m._id || typeof m === "string")));
        setLinkedYears ((shop.years  || []).filter((y) => y && (y._id || typeof y === "string")));
      }
    } catch (e) {
      console.error("fetchShopData:", e);
    } finally {
      if (!silent) setLoadingShop(false);
    }
  };

  // Pull-to-refresh: linked models/years + brands (keeps the list on screen)
  const { refreshing, onRefresh } = useRefresh(() => Promise.all([fetchShopData({ silent: true }), fetchBrands()]));

  const fetchBrands = async () => {
    try {
      const res  = await fetch(`${API_BASE_URL}/api/brands`);
      const json = await res.json();
      if (res.ok) {
        const all = json.brands || json.data || [];
        setBrands(shopBrandIds.length > 0 ? all.filter((b) => shopBrandIds.includes(toId(b))) : all);
      }
    } catch (e) {
      console.error("fetchBrands:", e);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Helpers
  // ─────────────────────────────────────────────────────────────────────────
  const getBrandForModel = (model) => {
    if (!model) return null;
    if (model.brand && typeof model.brand === "object") return model.brand;
    return brands.find((b) => toId(b) === model.brand) ?? null;
  };

  const persistToShop = async (models, years) => {
    setSavingShop(true);
    try {
      const token = await AsyncStorage.getItem("authToken");
      const form  = new FormData();
      models.forEach((m) => form.append("modelIds", toId(m)));
      years.forEach ((y) => form.append("yearIds",  toYearId(y)));
      const res = await fetch(`${API_BASE_URL}/api/shops/${shopId}`, {
        method : "PATCH",
        headers: { Authorization: `Bearer ${token}` },
        body   : form,
      });
      if (!res.ok) {
        const j = await res.json();
        throw new Error(j.message || t("merchant.shop_models.save_failed"));
      }
    } catch (e) {
      Alert.alert(t("common.error"), e.message || t("merchant.shop_models.save_changes_failed"));
    } finally {
      setSavingShop(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Model actions
  // ─────────────────────────────────────────────────────────────────────────
  const handleToggleModelStatus = async (model) => {
    const mId = toId(model);
    setTogglingModelId(mId);
    try {
      const token = await AsyncStorage.getItem("authToken");
      const res   = await fetch(`${API_BASE_URL}/api/merchant/models/${mId}/status`, {
        method : "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || t("merchant.shop_models.toggle_failed"));
      const ns = json.model?.status ?? (model.status === "active" ? "inactive" : "active");
      setLinkedModels((prev) => prev.map((m) => toId(m) === mId ? { ...m, status: ns } : m));
    } catch (e) {
      Alert.alert(t("common.error"), e.message);
    } finally {
      setTogglingModelId(null);
    }
  };

  const handleRemoveModel = (modelId) =>
    Alert.alert(
      t("merchant.shop_models.remove_model_title"),
      t("merchant.shop_models.remove_model_message"),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("merchant.shop_models.remove"), style: "destructive",
          onPress: async () => {
            const nm = linkedModels.filter((m) => toId(m) !== modelId);
            const ny = linkedYears.filter((y) => toId(y.model ? y.model : y) !== modelId);
            setLinkedModels(nm);
            setLinkedYears(ny);
            await persistToShop(nm, ny);
          },
        },
      ]
    );

  /* ── OLD handleAddModel (COMMENTED OUT - merchants now select from admin-created models) ──
  const handleAddModel = async () => {
    if (!newModelName.trim())   return Alert.alert("Missing", "Model name is required.");
    if (!selectedBrandForModel) return Alert.alert("Missing", "Please select a brand.");
    if (linkedModels.some(
      (m) =>
        toName(m).toLowerCase() === newModelName.trim().toLowerCase() &&
        toId(m.brand ?? m) === toId(selectedBrandForModel)
    )) return Alert.alert("Already Added", "This model is already in your shop.");

    setSavingModel(true);
    try {
      const token = await AsyncStorage.getItem("authToken");
      const res   = await fetch(`${API_BASE_URL}/api/merchant/models`, {
        method : "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body   : JSON.stringify({ name: newModelName.trim(), brandId: toId(selectedBrandForModel) }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Failed to create model");
      const nm = [...linkedModels, json.model];
      setLinkedModels(nm);
      closeModelModal();
      await persistToShop(nm, linkedYears);
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setSavingModel(false);
    }
  };
  ── END OLD handleAddModel */

  // ── NEW: Fetch admin-created models filtered by brand ──
  const fetchAvailableModels = async (brandId) => {
    setLoadingModels(true);
    try {
      const url = brandId
        ? `${API_BASE_URL}/api/models?brand=${brandId}`
        : `${API_BASE_URL}/api/models`;
      const res  = await fetch(url);
      const json = await res.json();
      if (res.ok) {
        setAvailableModels(json.models || []);
      }
    } catch (e) {
      console.error("fetchAvailableModels:", e);
    } finally {
      setLoadingModels(false);
    }
  };

  // ── NEW: Select an admin model and link to shop ──
  const handleSelectModel = async (model) => {
    if (linkedModels.some((m) => toId(m) === toId(model))) {
      return Alert.alert(t("merchant.shop_models.already_added_title"), t("merchant.shop_models.model_already_added"));
    }
    const nm = [...linkedModels, model];
    setLinkedModels(nm);
    closeModelModal();
    await persistToShop(nm, linkedYears);
  };

  const closeModelModal = () => {
    setModelModalVisible(false);
    // OLD: setNewModelName(""); 
    setSelectedBrandForModel(null);
    setModelSearchQuery("");
    setAvailableModels([]);
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Year actions
  // ─────────────────────────────────────────────────────────────────────────
  const openYearAction  = (y) => { setActiveYear(y); setYearActionVisible(true); };
  const closeYearAction = ()  => { setYearActionVisible(false); setActiveYear(null); };

  const handleToggleYearStatus = async () => {
    if (!activeYear) return;
    const yId = toYearId(activeYear);
    setTogglingYearStatus(true);
    try {
      const token = await AsyncStorage.getItem("authToken");
      const res   = await fetch(`${API_BASE_URL}/api/merchant/years/${yId}/status`, {
        method : "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || t("merchant.shop_models.toggle_failed"));
      const ns = json.year?.status ?? (activeYear.status === "active" ? "inactive" : "active");
      setLinkedYears((prev) => prev.map((y) => toYearId(y) === yId ? { ...y, status: ns } : y));
      setActiveYear((prev) => prev ? { ...prev, status: ns } : prev);
    } catch (e) {
      Alert.alert(t("common.error"), e.message);
    } finally {
      setTogglingYearStatus(false);
    }
  };

  const handleRemoveYear = async () => {
    if (!activeYear) return;
    const yId = toYearId(activeYear);
    setDeletingYear(true);
    try {
      const ny = linkedYears.filter((y) => toYearId(y) !== yId);
      setLinkedYears(ny);
      closeYearAction();
      await persistToShop(linkedModels, ny);
    } finally {
      setDeletingYear(false);
    }
  };

  /* ── OLD pickYearImage (COMMENTED OUT - merchants now select from admin-created years) ──
  const pickYearImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission Required", "Please allow photo library access.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes    : ["images"],
      allowsEditing : true,
      aspect        : [4, 3],
      quality       : 0.8,
    });
    if (!result.canceled && result.assets?.[0]) {
      const a = result.assets[0];
      setYearImage({
        uri : a.uri,
        type: a.mimeType ?? "image/jpeg",
        name: a.fileName ?? `year_${Date.now()}.jpg`,
      });
    }
  };
  ── END OLD pickYearImage */

  /* ── OLD handleAddYear (COMMENTED OUT - merchants now select from admin-created years) ──
  const handleAddYear = async () => {
    const yr = parseInt(newYearValue, 10);
    if (isNaN(yr) || yr < 1900 || yr > 2100)
      return Alert.alert("Invalid", "Year must be between 1900 and 2100.");
    if (!selectedModelForYear)
      return Alert.alert("Missing", "Please select a model.");
    if (linkedYears.some(
      (y) => toYear(y) === yr && toId(y.model ? y.model : y) === toId(selectedModelForYear)
    )) return Alert.alert("Already Added", "This year already exists for that model.");

    setSavingYear(true);
    try {
      const token = await AsyncStorage.getItem("authToken");
      const res  = await fetch(`${API_BASE_URL}/api/merchant/years`, {
        method : "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body   : JSON.stringify({ year: yr, modelId: toId(selectedModelForYear) }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Failed to create year");
      let yearDoc = json.year;

      if (yearImage) {
        const imgForm = new FormData();
        imgForm.append("image", {
          uri : yearImage.uri,
          type: yearImage.type ?? "image/jpeg",
          name: yearImage.name ?? `year_${Date.now()}.jpg`,
        });
        const imgRes = await fetch(`${API_BASE_URL}/api/merchant/years/${yearDoc._id}/image`, {
          method : "PATCH",
          headers: { Authorization: `Bearer ${token}` },
          body   : imgForm,
        });
        if (imgRes.ok) {
          const ij = await imgRes.json();
          yearDoc = { ...yearDoc, image: ij.year?.image };
        }
      }

      const ny = [...linkedYears, yearDoc];
      setLinkedYears(ny);
      closeYearModal();
      await persistToShop(linkedModels, ny);
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setSavingYear(false);
    }
  };
  ── END OLD handleAddYear */

  // ── NEW: Fetch admin-created years filtered by model ──
  const fetchAvailableYears = async (modelId) => {
    setLoadingYears(true);
    try {
      const url = modelId
        ? `${API_BASE_URL}/api/years?model=${modelId}`
        : `${API_BASE_URL}/api/years`;
      const res  = await fetch(url);
      const json = await res.json();
      if (res.ok) {
        setAvailableYears(json.years || []);
      }
    } catch (e) {
      console.error("fetchAvailableYears:", e);
    } finally {
      setLoadingYears(false);
    }
  };

  // ── NEW: Select an admin year and link to shop ──
  const handleSelectYear = async (year) => {
    if (linkedYears.some((y) => toYearId(y) === toId(year))) {
      return Alert.alert(t("merchant.shop_models.already_added_title"), t("merchant.shop_models.year_already_added"));
    }
    const ny = [...linkedYears, year];
    setLinkedYears(ny);
    closeYearModal();
    await persistToShop(linkedModels, ny);
  };

  const closeYearModal = () => {
    setYearModalVisible(false);
    // OLD: setNewYearValue(""); setYearImage(null);
    setSelectedModelForYear(null);
    setYearSearchQuery("");
    setAvailableYears([]);
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Derived data
  // ─────────────────────────────────────────────────────────────────────────
  const filteredModels = linkedModels.filter((m) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const b = getBrandForModel(m);
    return (
      toName(m).toLowerCase().includes(q) ||
      (b && toName(b).toLowerCase().includes(q))
    );
  });

  const yearsByModel = linkedYears.reduce((acc, y) => {
    const mId = toId(y.model ? y.model : y);
    (acc[mId] ??= []).push(y);
    return acc;
  }, {});

  // ─────────────────────────────────────────────────────────────────────────
  // Loading screen
  // ─────────────────────────────────────────────────────────────────────────
  if (loadingShop) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#0E7A43" />
          <Text style={styles.loadingText}>{t("merchant.shop_models.loading_shop_data")}</Text>
        </View>
      </SafeAreaView>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Main render
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#F5F8F6" />

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color="#0D1210" />
        </TouchableOpacity>
        <View style={styles.headerTitles}>
          <Text style={styles.headerTitle}>{t('merchant.shop_models.header_title')}</Text>
          {shopName ? (
            <Text style={styles.headerSubtitle} numberOfLines={1}>{shopName}</Text>
          ) : null}
        </View>
        {savingShop
          ? <ActivityIndicator size="small" color="#0E7A43" style={{ marginRight: 4 }} />
          : <View style={{ width: 28 }} />
        }
      </View>

      {/* ── Search + Add button ────────────────────────────────────────── */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={16} color="#7B8880" style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by model or brand…"
            placeholderTextColor="#7B8880"
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")}>
              <Ionicons name="close-circle" size={16} color="#7B8880" />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity style={styles.addModelFab} onPress={() => setModelModalVisible(true)}>
          <Ionicons name="add" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* ── Model cards ────────────────────────────────────────────────── */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl {...REFRESH_COLORS} refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {filteredModels.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="car-sport-outline" size={48} color="#C6D2CA" />
            <Text style={styles.emptyTitle}>
              {searchQuery ? "No results found" : "No models added yet"}
            </Text>
            {!searchQuery && (
              <Text style={styles.emptySubtitle}>
                Tap the + button above to select a model
              </Text>
            )}
          </View>
        ) : (
          filteredModels.map((model) => {
            const mId      = toId(model);
            const mYears   = yearsByModel[mId] || [];
            const brand    = getBrandForModel(model);
            const isActive = model.status !== "inactive";
            const isTog    = togglingModelId === mId;

            return (
              <View key={mId} style={[styles.modelCard, !isActive && styles.modelCardDimmed]}>

                {/* ── Card header: brand logo + name + status badge ── */}
                <View style={styles.cardHeader}>
                  {brand?.image ? (
                    <Image
                      source={{ uri: brand.image }}
                      style={styles.brandLogo}
                      resizeMode="contain"
                    />
                  ) : (
                    <View style={styles.brandLogoFallback}>
                      <Text style={styles.brandLogoFallbackChar}>
                        {(brand ? toName(brand) : "?").charAt(0).toUpperCase()}
                      </Text>
                    </View>
                  )}

                  <View style={styles.cardMeta}>
                    <Text style={[styles.modelName, !isActive && styles.textMuted]}>
                      {toName(model)}
                    </Text>
                    {brand && (
                      <View style={styles.brandRow}>
                        <Ionicons
                          name="business-outline"
                          size={11}
                          color="#55625A"
                          style={{ marginRight: 3 }}
                        />
                        <Text style={styles.brandLabel}>{toName(brand)}</Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.cardHeaderRight}>
                    <TouchableOpacity
                      style={[styles.addYearHeaderBtn, !isActive && { opacity: 0.35 }]}
                      onPress={() => {
                        setSelectedModelForYear(model);
                        fetchAvailableYears(toId(model));
                        setYearModalVisible(true);
                      }}
                      disabled={!isActive}
                    >
                      <Ionicons name="add" size={12} color="#fff" />
                      <Text style={styles.addYearHeaderBtnText}>{t('merchant.shop_models.select_year_btn')}</Text>
                    </TouchableOpacity>
                    <View style={[styles.statusBadge, isActive ? styles.badgeActive : styles.badgeInactive]}>
                      <View style={[styles.statusDot, isActive ? styles.dotActive : styles.dotInactive]} />
                      <Text style={[styles.statusText, isActive ? styles.statusTextActive : styles.statusTextInactive]}>
                        {isActive ? "Active" : "Inactive"}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* ── Divider ── */}
                <View style={styles.cardDivider} />

                {/* ── Years section ── */}
                <View style={styles.yearsSection}>
                  <View style={styles.yearsSectionHead}>
                    <Text style={styles.yearsLabel}>
                      Years{" "}
                      <Text style={styles.yearsCount}>({mYears.length})</Text>
                    </Text>
                  </View>

                  {mYears.length === 0 ? (
                    <Text style={styles.noYearsText}>{t('merchant.shop_models.no_years_hint')}</Text>
                  ) : (
                    <View style={styles.yearsWrap}>
                      {mYears.map((y) => {
                        const yActive = y.status !== "inactive";
                        return (
                          <TouchableOpacity
                            key={toYearId(y)}
                            style={[
                              styles.yearChip,
                              yActive ? styles.yearChipActive : styles.yearChipInactive,
                              !isActive && { opacity: 0.4 },
                            ]}
                            onPress={() => openYearAction(y)}
                            activeOpacity={0.75}
                            disabled={!isActive}
                          >
                            {y.image ? (
                              <Image source={{ uri: y.image }} style={styles.yearChipThumb} />
                            ) : null}
                            <Text
                              style={[
                                styles.yearChipText,
                                !yActive && styles.yearChipTextInactive,
                              ]}
                            >
                              {toYear(y)}
                            </Text>
                            <Ionicons
                              name={yActive ? "checkmark-circle" : "ban"}
                              size={11}
                              color={yActive ? "#0E7A43" : "#7B8880"}
                              style={{ marginLeft: 3 }}
                            />
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}
                </View>

                {/* ── Action strip ── */}
                <View style={styles.cardActions}>
                  <TouchableOpacity
                    style={[styles.actionBtn, isActive ? styles.actionBtnInactiveBg : styles.actionBtnActiveBg]}
                    onPress={() => handleToggleModelStatus(model)}
                    disabled={isTog}
                  >
                    {isTog ? (
                      <ActivityIndicator size={13} color="#fff" />
                    ) : (
                      <Ionicons
                        name={isActive ? "eye-off-outline" : "eye-outline"}
                        size={14}
                        color="#fff"
                      />
                    )}
                    <Text style={styles.actionBtnToggleText}>
                      {isActive ? "Set Inactive" : "Set Active"}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionBtn, !isActive ? styles.actionBtnDisabledBg : styles.actionBtnDeleteBg]}
                    onPress={() => handleRemoveModel(mId)}
                    disabled={!isActive}
                  >
                    <Ionicons name="trash-outline" size={14} color="#fff" />
                    <Text style={styles.actionBtnDeleteText}>Remove</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
        <View style={{ height: 60 }} />
      </ScrollView>

      {/* ══ YEAR ACTION POPUP ══════════════════════════════════════════════ */}
      <Modal
        visible={yearActionVisible}
        transparent
        animationType="fade"
        onRequestClose={closeYearAction}
      >
        <Pressable style={styles.fadeOverlay} onPress={closeYearAction}>
          <Pressable style={styles.yearActionSheet} onPress={(e) => e.stopPropagation()}>

            {/* Title row */}
            <View style={styles.yearActionTop}>
              {activeYear?.image ? (
                <Image source={{ uri: activeYear.image }} style={styles.yearActionThumb} />
              ) : (
                <View style={styles.yearActionThumbFallback}>
                  <Ionicons name="calendar-outline" size={22} color="#55625A" />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.yearActionTitle}>{toYear(activeYear)}</Text>
                <Text style={styles.yearActionSub}>
                  {activeYear?.status === "inactive" ? "Currently Inactive" : "Currently Active"}
                </Text>
              </View>
              <TouchableOpacity
                onPress={closeYearAction}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close" size={20} color="#7B8880" />
              </TouchableOpacity>
            </View>

            <View style={styles.yearActionDivider} />

            {/* Toggle status */}
            <TouchableOpacity
              style={styles.yearActionItem}
              onPress={handleToggleYearStatus}
              disabled={togglingYearStatus || deletingYear}
            >
              <View style={[styles.yearActionIcon, { backgroundColor: "#EAF6EF" }]}>
                {togglingYearStatus ? (
                  <ActivityIndicator size={18} color="#0E7A43" />
                ) : (
                  <Ionicons
                    name={activeYear?.status === "inactive" ? "eye-outline" : "eye-off-outline"}
                    size={18}
                    color="#0E7A43"
                  />
                )}
              </View>
              <Text style={styles.yearActionItemLabel}>
                {activeYear?.status === "inactive" ? "Set Active" : "Set Inactive"}
              </Text>
              <Ionicons name="chevron-forward" size={16} color="#C6D2CA" />
            </TouchableOpacity>

            <View style={styles.yearActionRowDivider} />

            {/* Delete */}
            <TouchableOpacity
              style={styles.yearActionItem}
              onPress={() =>
                Alert.alert(
                  t('merchant.shop_models.remove_year_title'),
                  `${t('merchant.shop_models.remove_year_msg')} ${toYear(activeYear)}?`,
                  [
                    { text: t('merchant.shop_models.year_action_cancel'), style: "cancel" },
                    { text: t('common.remove'), style: "destructive", onPress: handleRemoveYear },
                  ]
                )
              }
              disabled={togglingYearStatus || deletingYear}
            >
              <View style={[styles.yearActionIcon, { backgroundColor: "#FEF2F2" }]}>
                {deletingYear ? (
                  <ActivityIndicator size={18} color="#DC2626" />
                ) : (
                  <Ionicons name="trash-outline" size={18} color="#DC2626" />
                )}
              </View>
              <Text style={[styles.yearActionItemLabel, { color: "#DC2626" }]}>
                {t('merchant.shop_models.remove_year_title')}
              </Text>
              <Ionicons name="chevron-forward" size={16} color="#C6D2CA" />
            </TouchableOpacity>

            <TouchableOpacity style={styles.yearActionCancelBtn} onPress={closeYearAction}>
              <Text style={styles.yearActionCancelText}>{t('merchant.shop_models.year_action_cancel')}</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      {/* ══ OLD ADD MODEL BOTTOM SHEET (COMMENTED OUT) ═══════════════════
      <Modal
        visible={modelModalVisible}
        animationType="slide"
        transparent
        onRequestClose={closeModelModal}
      >
        <Pressable style={styles.sheetOverlay} onPress={closeModelModal}>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
          >
          <Pressable onPress={(e) => e.stopPropagation()}>
          <View style={styles.bottomSheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeaderRow}>
              <Text style={styles.sheetTitle}>Add Model</Text>
              <TouchableOpacity onPress={closeModelModal}>
                <Ionicons name="close" size={22} color="#29342E" />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Brand</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.chipScroll}
              contentContainerStyle={{ gap: 8, paddingVertical: 4 }}
            >
              {brands.map((b) => {
                const sel = selectedBrandForModel && toId(selectedBrandForModel) === toId(b);
                return (
                  <TouchableOpacity
                    key={toId(b)}
                    style={[styles.filterChip, sel && styles.filterChipSel]}
                    onPress={() => setSelectedBrandForModel(b)}
                  >
                    {b.image ? (
                      <Image
                        source={{ uri: b.image }}
                        style={styles.filterChipLogo}
                        resizeMode="contain"
                      />
                    ) : null}
                    <Text style={[styles.filterChipText, sel && styles.filterChipTextSel]}>
                      {toName(b)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={[styles.inputLabel, { marginTop: 16 }]}>Model Name</Text>
            <TextInput
              style={styles.textInput}
              placeholder="e.g. Corolla, Civic, Mustang"
              placeholderTextColor="#7B8880"
              value={newModelName}
              onChangeText={setNewModelName}
              autoCapitalize="words"
            />

            <TouchableOpacity
              style={[styles.submitBtn, savingModel && styles.submitBtnDisabled]}
              onPress={handleAddModel}
              disabled={savingModel}
            >
              {savingModel ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.submitBtnText}>Add Model</Text>
              )}
            </TouchableOpacity>
          </View>
          </Pressable>
          </KeyboardAvoidingView>
        </Pressable>
      </Modal>
      ══ END OLD ADD MODEL BOTTOM SHEET */}

      {/* ══ NEW: SELECT MODEL BOTTOM SHEET ═════════════════════════════════ */}
      <Modal
        visible={modelModalVisible}
        animationType="slide"
        transparent
        onRequestClose={closeModelModal}
      >
        <Pressable style={styles.sheetOverlay} onPress={closeModelModal}>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
          >
          <Pressable onPress={(e) => e.stopPropagation()}>
          <View style={[styles.bottomSheet, { maxHeight: "80%" }]}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeaderRow}>
              <Text style={styles.sheetTitle}>Select Model</Text>
              <TouchableOpacity onPress={closeModelModal}>
                <Ionicons name="close" size={22} color="#29342E" />
              </TouchableOpacity>
            </View>

            {/* Brand filter chips */}
            <Text style={styles.inputLabel}>Filter by Brand</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.chipScroll}
              contentContainerStyle={{ gap: 8, paddingVertical: 4 }}
            >
              {brands.map((b) => {
                const sel = selectedBrandForModel && toId(selectedBrandForModel) === toId(b);
                return (
                  <TouchableOpacity
                    key={toId(b)}
                    style={[styles.filterChip, sel && styles.filterChipSel]}
                    onPress={() => {
                      setSelectedBrandForModel(b);
                      fetchAvailableModels(toId(b));
                    }}
                  >
                    {b.image ? (
                      <Image
                        source={{ uri: b.image }}
                        style={styles.filterChipLogo}
                        resizeMode="contain"
                      />
                    ) : null}
                    <Text style={[styles.filterChipText, sel && styles.filterChipTextSel]}>
                      {toName(b)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Search */}
            <View style={[styles.searchBox, { marginTop: 12, marginHorizontal: 0 }]}>
              <Ionicons name="search-outline" size={16} color="#7B8880" style={{ marginRight: 8 }} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search models…"
                placeholderTextColor="#7B8880"
                value={modelSearchQuery}
                onChangeText={setModelSearchQuery}
              />
            </View>

            {/* Models list */}
            {!selectedBrandForModel ? (
              <View style={{ alignItems: "center", paddingVertical: 30 }}>
                <Ionicons name="information-circle-outline" size={32} color="#7B8880" />
                <Text style={{ color: "#7B8880", fontSize: 13, marginTop: 8 }}>
                  Select a brand to see available models
                </Text>
              </View>
            ) : loadingModels ? (
              <View style={{ alignItems: "center", paddingVertical: 30 }}>
                <ActivityIndicator size="small" color="#0E7A43" />
                <Text style={{ color: "#7B8880", fontSize: 13, marginTop: 8 }}>Loading models…</Text>
              </View>
            ) : (
              <ScrollView style={{ maxHeight: 300, marginTop: 8 }} showsVerticalScrollIndicator={false}>
                {availableModels
                  .filter((m) => {
                    if (!modelSearchQuery.trim()) return true;
                    return toName(m).toLowerCase().includes(modelSearchQuery.toLowerCase());
                  })
                  .map((m) => {
                    const alreadyLinked = linkedModels.some((lm) => toId(lm) === toId(m));
                    return (
                      <TouchableOpacity
                        key={toId(m)}
                        style={[
                          styles.selectListItem,
                          alreadyLinked && styles.selectListItemDisabled,
                        ]}
                        onPress={() => handleSelectModel(m)}
                        disabled={alreadyLinked}
                        activeOpacity={0.7}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.selectListItemText, alreadyLinked && { color: "#7B8880" }]}>
                            {toName(m)}
                          </Text>
                          {m.brand?.name && (
                            <Text style={styles.selectListItemSub}>{m.brand.name}</Text>
                          )}
                        </View>
                        {alreadyLinked ? (
                          <Ionicons name="checkmark-circle" size={20} color="#0E7A43" />
                        ) : (
                          <Ionicons name="add-circle-outline" size={20} color="#0E7A43" />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                {availableModels.filter((m) => {
                  if (!modelSearchQuery.trim()) return true;
                  return toName(m).toLowerCase().includes(modelSearchQuery.toLowerCase());
                }).length === 0 && (
                  <Text style={{ color: "#7B8880", textAlign: "center", paddingVertical: 20, fontSize: 13 }}>
                    No models found for this brand.
                  </Text>
                )}
              </ScrollView>
            )}
          </View>
          </Pressable>
          </KeyboardAvoidingView>
        </Pressable>
      </Modal>

      {/* ══ OLD ADD YEAR BOTTOM SHEET (COMMENTED OUT) ══════════════════════
      <Modal
        visible={yearModalVisible}
        animationType="slide"
        transparent
        onRequestClose={closeYearModal}
      >
        <Pressable style={styles.sheetOverlay} onPress={closeYearModal}>
          <SafeAreaView edges={["top"]}>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
          >
          <Pressable onPress={(e) => e.stopPropagation()}>
          <ScrollView bounces={false} keyboardShouldPersistTaps="handled" onScrollEndDrag={closeYearModal}>
            <View style={styles.bottomSheet}>
              <View style={styles.sheetHandle} />
              <View style={styles.sheetHeaderRow}>
                <Text style={styles.sheetTitle}>Add Year</Text>
                <TouchableOpacity onPress={closeYearModal}>
                  <Ionicons name="close" size={22} color="#29342E" />
                </TouchableOpacity>
              </View>

              <Text style={styles.inputLabel}>Model</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.chipScroll}
                contentContainerStyle={{ gap: 8, paddingVertical: 4 }}
              >
                {linkedModels.map((m) => {
                  const sel = selectedModelForYear && toId(selectedModelForYear) === toId(m);
                  return (
                    <TouchableOpacity
                      key={toId(m)}
                      style={[styles.filterChip, sel && styles.filterChipSel]}
                      onPress={() => setSelectedModelForYear(m)}
                    >
                      <Text style={[styles.filterChipText, sel && styles.filterChipTextSel]}>
                        {toName(m)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={[styles.inputLabel, { marginTop: 16 }]}>Year</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. 2022"
                placeholderTextColor="#7B8880"
                value={newYearValue}
                onChangeText={setNewYearValue}
                keyboardType="number-pad"
                maxLength={4}
              />

              <Text style={[styles.inputLabel, { marginTop: 16 }]}>
                Photo{" "}
                <Text style={styles.optionalTag}>(optional)</Text>
              </Text>
              <TouchableOpacity
                style={styles.imagePicker}
                onPress={pickYearImage}
                activeOpacity={0.8}
              >
                {yearImage ? (
                  <View style={styles.imagePickerPreview}>
                    <Image
                      source={{ uri: yearImage.uri }}
                      style={styles.imagePickerImg}
                      resizeMode="cover"
                    />
                    <View style={styles.imagePickerOverlay}>
                      <Ionicons name="camera" size={20} color="#fff" />
                      <Text style={styles.imagePickerOverlayText}>Change</Text>
                    </View>
                  </View>
                ) : (
                  <View style={styles.imagePickerEmpty}>
                    <Ionicons name="image-outline" size={30} color="#7B8880" />
                    <Text style={styles.imagePickerEmptyText}>Tap to upload a photo</Text>
                  </View>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.submitBtn, savingYear && styles.submitBtnDisabled]}
                onPress={handleAddYear}
                disabled={savingYear}
              >
                {savingYear ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.submitBtnText}>Add Year</Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
          </Pressable>
          </KeyboardAvoidingView>
          </SafeAreaView>
        </Pressable>
      </Modal>
      ══ END OLD ADD YEAR BOTTOM SHEET */}

      {/* ══ NEW: SELECT YEAR BOTTOM SHEET ══════════════════════════════════ */}
      <Modal
        visible={yearModalVisible}
        animationType="slide"
        transparent
        onRequestClose={closeYearModal}
      >
        <Pressable style={styles.sheetOverlay} onPress={closeYearModal}>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
          >
          <Pressable onPress={(e) => e.stopPropagation()}>
          <View style={[styles.bottomSheet, { maxHeight: "80%" }]}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeaderRow}>
              <Text style={styles.sheetTitle}>{t('merchant.shop_models.select_year_btn')}</Text>
              <TouchableOpacity onPress={closeYearModal}>
                <Ionicons name="close" size={22} color="#29342E" />
              </TouchableOpacity>
            </View>

            {/* Model filter chips */}
            <Text style={styles.inputLabel}>Filter by Model</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.chipScroll}
              contentContainerStyle={{ gap: 8, paddingVertical: 4 }}
            >
              {linkedModels.map((m) => {
                const sel = selectedModelForYear && toId(selectedModelForYear) === toId(m);
                return (
                  <TouchableOpacity
                    key={toId(m)}
                    style={[styles.filterChip, sel && styles.filterChipSel]}
                    onPress={() => {
                      setSelectedModelForYear(m);
                      fetchAvailableYears(toId(m));
                    }}
                  >
                    <Text style={[styles.filterChipText, sel && styles.filterChipTextSel]}>
                      {toName(m)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Search */}
            <View style={[styles.searchBox, { marginTop: 12, marginHorizontal: 0 }]}>
              <Ionicons name="search-outline" size={16} color="#7B8880" style={{ marginRight: 8 }} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search years…"
                placeholderTextColor="#7B8880"
                value={yearSearchQuery}
                onChangeText={setYearSearchQuery}
                keyboardType="number-pad"
              />
            </View>

            {/* Years list */}
            {!selectedModelForYear ? (
              <View style={{ alignItems: "center", paddingVertical: 30 }}>
                <Ionicons name="information-circle-outline" size={32} color="#7B8880" />
                <Text style={{ color: "#7B8880", fontSize: 13, marginTop: 8 }}>
                  Select a model to see available years
                </Text>
              </View>
            ) : loadingYears ? (
              <View style={{ alignItems: "center", paddingVertical: 30 }}>
                <ActivityIndicator size="small" color="#0E7A43" />
                <Text style={{ color: "#7B8880", fontSize: 13, marginTop: 8 }}>Loading years…</Text>
              </View>
            ) : (
              <ScrollView style={{ maxHeight: 300, marginTop: 8 }} showsVerticalScrollIndicator={false}>
                {availableYears
                  .filter((y) => {
                    if (!yearSearchQuery.trim()) return true;
                    return String(toYear(y)).includes(yearSearchQuery);
                  })
                  .map((y) => {
                    const alreadyLinked = linkedYears.some((ly) => toYearId(ly) === toId(y));
                    return (
                      <TouchableOpacity
                        key={toId(y)}
                        style={[
                          styles.selectListItem,
                          alreadyLinked && styles.selectListItemDisabled,
                        ]}
                        onPress={() => handleSelectYear(y)}
                        disabled={alreadyLinked}
                        activeOpacity={0.7}
                      >
                        <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
                          {y.image ? (
                            <Image source={{ uri: y.image }} style={{ width: 36, height: 36, borderRadius: 8, marginRight: 10 }} resizeMode="cover" />
                          ) : null}
                          <View>
                            <Text style={[styles.selectListItemText, alreadyLinked && { color: "#7B8880" }]}>
                              {toYear(y)}
                            </Text>
                            {y.model?.name && (
                              <Text style={styles.selectListItemSub}>{y.model.name}</Text>
                            )}
                          </View>
                        </View>
                        {alreadyLinked ? (
                          <Ionicons name="checkmark-circle" size={20} color="#0E7A43" />
                        ) : (
                          <Ionicons name="add-circle-outline" size={20} color="#0E7A43" />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                {availableYears.filter((y) => {
                  if (!yearSearchQuery.trim()) return true;
                  return String(toYear(y)).includes(yearSearchQuery);
                }).length === 0 && (
                  <Text style={{ color: "#7B8880", textAlign: "center", paddingVertical: 20, fontSize: 13 }}>
                    No years found for this model.
                  </Text>
                )}
              </ScrollView>
            )}
          </View>
          </Pressable>
          </KeyboardAvoidingView>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────────────────────
const BLUE   = "#0E7A43";
const RED    = "#DC2626";
const GREEN  = "#0E7A43";
const DARK   = "#0D1210";
const MUTED  = "#55625A";
const BORDER = "#D9E2DC";
const BG     = "#F5F8F6";

const styles = StyleSheet.create({
  safeArea   : { flex: 1, backgroundColor: BG },
  centered   : { flex: 1, alignItems: "center", justifyContent: "center" },
  loadingText: { marginTop: 12, color: MUTED, fontSize: 14 },

  // ── Header ──────────────────────────────────────────────────────────────
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  backBtn       : { padding: 4, marginRight: 10 },
  headerTitles  : { flex: 1 },
  headerTitle   : { fontSize: 17, fontWeight: "700", color: DARK },
  headerSubtitle: { fontSize: 12, color: MUTED, marginTop: 1 },

  // ── Search row ──────────────────────────────────────────────────────────
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    gap: 10,
  },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EFF4F1",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  searchInput: { flex: 1, fontSize: 14, color: DARK, padding: 0 },
  addModelFab: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: DARK,
    alignItems: "center",
    justifyContent: "center",
  },

  scrollContent: { paddingHorizontal: 16, paddingTop: 16 },

  // ── Empty state ──────────────────────────────────────────────────────────
  emptyBox: {
    alignItems: "center",
    paddingVertical: 48,
    borderWidth: 1.5,
    borderColor: BORDER,
    borderRadius: 16,
    borderStyle: "dashed",
    backgroundColor: "#fff",
  },
  emptyTitle   : { fontSize: 15, fontWeight: "600", color: "#29342E", marginTop: 12 },
  emptySubtitle: { fontSize: 13, color: MUTED, marginTop: 6, textAlign: "center", paddingHorizontal: 24 },

  // ── Model card ───────────────────────────────────────────────────────────
  modelCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    marginBottom: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 3,
    overflow: "hidden",
  },
  modelCardDimmed: { opacity: 0.62 },

  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 12,
    gap: 10,
  },
  brandLogo: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: "#EFF4F1",
  },
  brandLogoFallback: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: "#D9E2DC",
    alignItems: "center",
    justifyContent: "center",
  },
  brandLogoFallbackChar: { fontSize: 18, fontWeight: "700", color: MUTED },

  cardHeaderRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  addYearHeaderBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: GREEN,
  },
  addYearHeaderBtnText: { fontSize: 11, color: "#fff", fontWeight: "600" },
  cardMeta : { flex: 1 },
  modelName: { fontSize: 16, fontWeight: "700", color: DARK },
  textMuted: { color: MUTED },
  brandRow : { flexDirection: "row", alignItems: "center", marginTop: 3 },
  brandLabel: { fontSize: 12, color: MUTED },

  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 4,
  },
  badgeActive       : { backgroundColor: "#ECFDF5" },
  badgeInactive     : { backgroundColor: "#EFF4F1" },
  statusDot         : { width: 6, height: 6, borderRadius: 3 },
  dotActive         : { backgroundColor: GREEN },
  dotInactive       : { backgroundColor: "#7B8880" },
  statusText        : { fontSize: 11, fontWeight: "600" },
  statusTextActive  : { color: GREEN },
  statusTextInactive: { color: MUTED },

  cardDivider: { height: 1, backgroundColor: "#EFF4F1", marginHorizontal: 14 },

  // ── Years section ────────────────────────────────────────────────────────
  yearsSection    : { paddingHorizontal: 14, paddingTop: 10, paddingBottom: 6 },
  yearsSectionHead: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  yearsLabel: { fontSize: 13, fontWeight: "600", color: "#29342E" },
  yearsCount: { color: MUTED, fontWeight: "400" },
  addYearPillText: { fontSize: 12, color: BLUE, fontWeight: "500" },
  noYearsText    : { fontSize: 12, color: "#7B8880", fontStyle: "italic", marginBottom: 4 },

  yearsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  yearChip : {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    gap: 4,
  },
  yearChipActive        : { backgroundColor: "#fff", borderColor: BORDER },
  yearChipInactive      : { backgroundColor: "#fff", borderColor: BORDER },
  yearChipThumb         : { width: 16, height: 16, borderRadius: 4 },
  yearChipText          : { fontSize: 12, fontWeight: "600", color: DARK },
  yearChipTextInactive  : { color: MUTED },

  // ── Card action strip ────────────────────────────────────────────────────
  cardActions: {
    flexDirection: "row",
    paddingHorizontal: 14,
    gap: 10,
    marginTop: 8,
    marginBottom: 14,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 8,
    gap: 5,
  },
  actionBtnInactiveBg  : { backgroundColor: DARK },
  actionBtnActiveBg    : { backgroundColor: GREEN },
  actionBtnDeleteBg    : { backgroundColor: RED },
  actionBtnDisabledBg  : { backgroundColor: "#7B8880" },
  actionBtnToggleText  : { fontSize: 13, fontWeight: "600", color: "#fff" },
  actionBtnDeleteText  : { fontSize: 13, fontWeight: "600", color: "#fff" },

  // ── Year action popup ────────────────────────────────────────────────────
  fadeOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  yearActionSheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 34,
    overflow: "hidden",
  },
  yearActionTop: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  yearActionThumb: { width: 50, height: 50, borderRadius: 10 },
  yearActionThumbFallback: {
    width: 50,
    height: 50,
    borderRadius: 10,
    backgroundColor: "#EFF4F1",
    alignItems: "center",
    justifyContent: "center",
  },
  yearActionTitle      : { fontSize: 18, fontWeight: "700", color: DARK },
  yearActionSub        : { fontSize: 12, color: MUTED, marginTop: 2 },
  yearActionDivider    : { height: 1, backgroundColor: BORDER },
  yearActionRowDivider : { height: 1, backgroundColor: "#F5F8F6", marginHorizontal: 16 },
  yearActionItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  yearActionIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  yearActionItemLabel : { flex: 1, fontSize: 15, fontWeight: "500", color: DARK },
  yearActionCancelBtn : {
    marginHorizontal: 16,
    marginTop: 8,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: "#EFF4F1",
    alignItems: "center",
  },
  yearActionCancelText: { fontSize: 15, fontWeight: "600", color: "#29342E" },

  // ── Bottom sheets ────────────────────────────────────────────────────────
  sheetOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  bottomSheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingBottom: 34,
    paddingTop: 12,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#D9E2DC",
    alignSelf: "center",
    marginBottom: 16,
  },
  sheetHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  sheetTitle: { fontSize: 17, fontWeight: "700", color: DARK },

  inputLabel : { fontSize: 13, fontWeight: "500", color: DARK, marginBottom: 8 },
  optionalTag: { fontSize: 12, color: MUTED, fontWeight: "400" },

  chipScroll: { maxHeight: 48 },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#F5F8F6",
    gap: 6,
  },
  filterChipSel    : { backgroundColor: DARK, borderColor: DARK },
  filterChipLogo   : { width: 18, height: 18, borderRadius: 4 },
  filterChipText   : { fontSize: 13, color: "#29342E" },
  filterChipTextSel: { color: "#fff", fontWeight: "600" },

  textInput: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    backgroundColor: "#F5F8F6",
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: DARK,
  },

  // ── Image picker ─────────────────────────────────────────────────────────
  imagePicker: {
    borderWidth: 1.5,
    borderColor: BORDER,
    borderRadius: 12,
    borderStyle: "dashed",
    overflow: "hidden",
    height: 110,
  },
  imagePickerEmpty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  imagePickerEmptyText : { fontSize: 13, color: "#7B8880" },
  imagePickerPreview   : { flex: 1, position: "relative" },
  imagePickerImg       : { width: "100%", height: "100%" },
  imagePickerOverlay   : {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.35)",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  imagePickerOverlayText: { color: "#fff", fontSize: 12, fontWeight: "600" },

  submitBtn        : { marginTop: 20, backgroundColor: DARK, borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  submitBtnDisabled: { backgroundColor: "#7B8880" },
  submitBtnText    : { fontSize: 15, fontWeight: "700", color: "#fff" },

  // ── NEW: Select list item styles ──
  selectListItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#EFF4F1",
  },
  selectListItemDisabled: {
    opacity: 0.55,
  },
  selectListItemText: {
    fontSize: 14,
    fontWeight: "600",
    color: DARK,
  },
  selectListItemSub: {
    fontSize: 11,
    color: MUTED,
    marginTop: 1,
  },
});
