// ModelSelectionScreen.jsx
// Combined Model + Year dropdown selection screen (no images).
// Model is mandatory; Year is optional.
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Modal,
  FlatList,
  TextInput,
  StatusBar,
  RefreshControl,
} from "react-native";
import useRefresh, { REFRESH_COLORS } from "../../hooks/useRefresh";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { API_BASE_URL as BASE_URL } from "../../config/api";
import { useTranslation } from 'react-i18next';

const API_BASE_URL = BASE_URL;

export default function ModelSelectionScreen({ navigation, route }) {
  const { t } = useTranslation();
  const brand = route?.params?.brand;
  const brandId = route?.params?.brandId || brand?._id || brand?.id || "";
  const brandName = route?.params?.brandName || brand?.name || "Brand";
  const userLat = route?.params?.lat;
  const userLng = route?.params?.lng;

  // ── Models ──
  const [models, setModels] = useState([]);
  const [loadingModels, setLoadingModels] = useState(true);
  const [modelsError, setModelsError] = useState("");
  const [selectedModel, setSelectedModel] = useState(null);
  const [modelModalOpen, setModelModalOpen] = useState(false);
  const [modelSearch, setModelSearch] = useState("");

  // ── Years ──
  const [years, setYears] = useState([]);
  const [loadingYears, setLoadingYears] = useState(false);
  const [selectedYear, setSelectedYear] = useState(null);
  const [yearModalOpen, setYearModalOpen] = useState(false);
  const [yearSearch, setYearSearch] = useState("");

  // Fetch models for this brand (silent = pull-to-refresh: keep list/selection visible)
  const loadModels = useCallback(async ({ signal, silent = false } = {}) => {
    try {
      if (!silent) setLoadingModels(true);
      setModelsError("");
      const res = await fetch(
        `${API_BASE_URL}/api/models?brand=${encodeURIComponent(brandId)}`,
        { signal }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message || "Failed to load models");
      const list = json?.models || json?.data || [];
      setModels(Array.isArray(list) ? list : []);
    } catch (e) {
      if (e.name === "AbortError") return;
      setModelsError(e.message || "Failed to load models");
    } finally {
      if (!silent && !signal?.aborted) setLoadingModels(false);
    }
  }, [brandId]);

  useEffect(() => {
    const controller = new AbortController();
    loadModels({ signal: controller.signal });
    return () => controller.abort();
  }, [loadModels]);

  const { refreshing, onRefresh } = useRefresh(() => loadModels({ silent: true }));

  // Fetch years when a model is selected
  useEffect(() => {
    if (!selectedModel) { setYears([]); setSelectedYear(null); return; }
    const modelId = selectedModel._id || selectedModel.id;
    const controller = new AbortController();
    const fetch_ = async () => {
      try {
        setLoadingYears(true);
        const res = await fetch(
          `${API_BASE_URL}/api/years?model=${encodeURIComponent(modelId)}`,
          { signal: controller.signal }
        );
        const json = await res.json();
        const list = json?.years || json?.data || [];
        setYears(
          (Array.isArray(list) ? list : []).sort((a, b) => (b.year || 0) - (a.year || 0))
        );
      } catch (e) {
        if (e.name === "AbortError") return;
        setYears([]);
      } finally {
        setLoadingYears(false);
      }
    };
    setSelectedYear(null);
    setYears([]);
    fetch_();
    return () => controller.abort();
  }, [selectedModel]);

  const handleSearch = useCallback(() => {
    if (!selectedModel) return;
    const modelId = selectedModel._id || selectedModel.id;
    navigation.navigate("FilterResultScreen", {
      brand,
      brandId,
      brandName,
      model: selectedModel,
      modelId,
      modelName: selectedModel.name,
      ...(selectedYear
        ? { yearId: selectedYear._id || selectedYear.id, yearValue: selectedYear.year }
        : {}),
      lat: userLat,
      lng: userLng,
    });
  }, [navigation, brand, brandId, brandName, selectedModel, selectedYear, userLat, userLng]);

  const handleSkipBrand = useCallback(() => {
    navigation.navigate("FilterResultScreen", {
      brand,
      brandId,
      brandName,
      lat: userLat,
      lng: userLng,
    });
  }, [navigation, brand, brandId, brandName, userLat, userLng]);

  const filteredModels = modelSearch.trim()
    ? models.filter((m) => m.name?.toLowerCase().includes(modelSearch.toLowerCase()))
    : models;

  const filteredYears = yearSearch.trim()
    ? years.filter((y) => String(y.year).includes(yearSearch.trim()))
    : years;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <StatusBar barStyle="dark-content" />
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
            <Text style={styles.headerTitle}>{t('model_selection.title')}</Text>
            <Text style={styles.headerSubtitle}>{brandName}</Text>
          </View>
          <TouchableOpacity onPress={handleSkipBrand} activeOpacity={0.8}>
            <Text style={styles.skipBrandText}>{t('model_selection.skip_all')}</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.body}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl {...REFRESH_COLORS} refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {/* ── Model Dropdown ── */}
          <Text style={styles.label}>
            {t('model_selection.car_model_label')} <Text style={styles.required}>*</Text>
          </Text>
          {loadingModels ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color="#0D1210" />
              <Text style={styles.loadingText}>{t('model_selection.loading_models')}</Text>
            </View>
          ) : modelsError ? (
            <View style={styles.errorRow}>
              <Ionicons name="alert-circle-outline" size={16} color="#DC2626" />
              <Text style={styles.errorText}>{modelsError}</Text>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.dropdownBtn, selectedModel && styles.dropdownBtnSelected]}
              onPress={() => { setModelSearch(""); setModelModalOpen(true); }}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.dropdownText,
                  !selectedModel && styles.dropdownPlaceholder,
                ]}
                numberOfLines={1}
              >
                {selectedModel ? selectedModel.name : t('model_selection.select_model_placeholder')}
              </Text>
              <Ionicons
                name={modelModalOpen ? "chevron-up" : "chevron-down"}
                size={20}
                color="#55625A"
              />
            </TouchableOpacity>
          )}

          {/* ── Year Dropdown — appears after model selected ── */}
          {selectedModel && (
            <>
              <Text style={[styles.label, { marginTop: 24 }]}>
                {t('model_selection.year_label')}{" "}
                <Text style={styles.optional}>({t('model_selection.optional')})</Text>
              </Text>
              {loadingYears ? (
                <View style={styles.loadingRow}>
                  <ActivityIndicator size="small" color="#0D1210" />
                  <Text style={styles.loadingText}>{t('model_selection.loading_years')}</Text>
                </View>
              ) : years.length === 0 ? (
                <View style={styles.noYearsRow}>
                  <Ionicons name="calendar-outline" size={16} color="#7B8880" />
                  <Text style={styles.noYearsText}>{t('model_selection.no_years')}</Text>
                </View>
              ) : (
                <TouchableOpacity
                  style={[styles.dropdownBtn, selectedYear && styles.dropdownBtnSelected]}
                  onPress={() => { setYearSearch(""); setYearModalOpen(true); }}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.dropdownText,
                      !selectedYear && styles.dropdownPlaceholder,
                    ]}
                    numberOfLines={1}
                  >
                    {selectedYear ? String(selectedYear.year) : t('model_selection.select_year_placeholder')}
                  </Text>
                  <Ionicons
                    name={yearModalOpen ? "chevron-up" : "chevron-down"}
                    size={20}
                    color="#55625A"
                  />
                </TouchableOpacity>
              )}

              {/* Clear year */}
              {selectedYear && (
                <TouchableOpacity
                  style={styles.clearYearBtn}
                  onPress={() => setSelectedYear(null)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="close-circle-outline" size={15} color="#55625A" />
                  <Text style={styles.clearYearText}>{t('model_selection.clear_year')}</Text>
                </TouchableOpacity>
              )}
            </>
          )}

          {/* ── Summary chip ── */}
          {selectedModel && (
            <View style={styles.summaryChip}>
              <Ionicons name="car-sport-outline" size={16} color="#0D1210" style={{ marginRight: 6 }} />
              <Text style={styles.summaryText} numberOfLines={1}>
                {brandName} · {selectedModel.name}
                {selectedYear ? ` · ${selectedYear.year}` : ""}
              </Text>
            </View>
          )}
        </ScrollView>

        {/* ── Find Shops button ── */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.searchBtn, !selectedModel && styles.searchBtnDisabled]}
            onPress={handleSearch}
            disabled={!selectedModel}
            activeOpacity={0.9}
          >
            <Ionicons name="search-outline" size={18} color="#fff" style={{ marginRight: 8 }} />
            <Text style={styles.searchBtnText}>{t('model_selection.find_shops')}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Model Modal ── */}
      <Modal
        visible={modelModalOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModelModalOpen(false)}
      >
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t('model_selection.modal_title')}</Text>
            <TouchableOpacity onPress={() => setModelModalOpen(false)}>
              <Text style={styles.modalDone}>{t('common.done')}</Text>
            </TouchableOpacity>
          </View>
          {/* Search */}
          <View style={styles.modalSearch}>
            <Ionicons name="search-outline" size={16} color="#7B8880" style={{ marginRight: 8 }} />
            <TextInput
              style={styles.modalSearchInput}
              placeholder={t('model_selection.search_models_placeholder')}
              placeholderTextColor="#7B8880"
              value={modelSearch}
              onChangeText={setModelSearch}
              autoFocus
              returnKeyType="search"
            />
            {modelSearch.length > 0 && (
              <TouchableOpacity onPress={() => setModelSearch("")} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons name="close-circle" size={16} color="#7B8880" />
              </TouchableOpacity>
            )}
          </View>
          <FlatList
            data={filteredModels}
            keyExtractor={(item) => item._id || item.id || item.name}
            renderItem={({ item }) => {
              const isSelected = selectedModel?._id === item._id;
              return (
                <TouchableOpacity
                  style={[styles.listItem, isSelected && styles.listItemSelected]}
                  onPress={() => {
                    setSelectedModel(item);
                    setModelModalOpen(false);
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.listItemText, isSelected && styles.listItemTextSelected]}>
                    {item.name}
                  </Text>
                  {isSelected && <Ionicons name="checkmark" size={18} color="#0D1210" />}
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={
              <View style={styles.modalEmpty}>
                <Text style={styles.modalEmptyText}>No models match "{modelSearch}"</Text>
              </View>
            }
            keyboardShouldPersistTaps="handled"
          />
        </View>
      </Modal>

      {/* ── Year Modal ── */}
      <Modal
        visible={yearModalOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setYearModalOpen(false)}
      >
        <View style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t('year_selection.modal_title')}</Text>
            <TouchableOpacity onPress={() => setYearModalOpen(false)}>
              <Text style={styles.modalDone}>{t('common.done')}</Text>
            </TouchableOpacity>
          </View>
          {/* Search */}
          <View style={styles.modalSearch}>
            <Ionicons name="search-outline" size={16} color="#7B8880" style={{ marginRight: 8 }} />
            <TextInput
              style={styles.modalSearchInput}
              placeholder={t('year_selection.search_placeholder')}
              placeholderTextColor="#7B8880"
              value={yearSearch}
              onChangeText={setYearSearch}
              keyboardType="number-pad"
              autoFocus
              returnKeyType="search"
            />
            {yearSearch.length > 0 && (
              <TouchableOpacity onPress={() => setYearSearch("")} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons name="close-circle" size={16} color="#7B8880" />
              </TouchableOpacity>
            )}
          </View>
          <FlatList
            data={filteredYears}
            keyExtractor={(item) => item._id || item.id || String(item.year)}
            renderItem={({ item }) => {
              const isSelected = selectedYear?._id === item._id;
              return (
                <TouchableOpacity
                  style={[styles.listItem, isSelected && styles.listItemSelected]}
                  onPress={() => {
                    setSelectedYear(item);
                    setYearModalOpen(false);
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.listItemText, isSelected && styles.listItemTextSelected]}>
                    {item.year}
                  </Text>
                  {isSelected && <Ionicons name="checkmark" size={18} color="#0D1210" />}
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={
              <View style={styles.modalEmpty}>
                <Text style={styles.modalEmptyText}>No years match "{yearSearch}"</Text>
              </View>
            }
            keyboardShouldPersistTaps="handled"
          />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FFFFFF" },
  container: { flex: 1 },

  // Header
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
  skipBrandText: { fontSize: 13, fontWeight: "600", color: "#55625A" },

  // Body
  body: { padding: 20, paddingBottom: 32 },

  label: { fontSize: 14, fontWeight: "600", color: "#0D1210", marginBottom: 8 },
  required: { color: "#DC2626" },
  optional: { fontSize: 13, fontWeight: "400", color: "#7B8880" },

  loadingRow: { flexDirection: "row", alignItems: "center", paddingVertical: 14, gap: 8 },
  loadingText: { fontSize: 13, color: "#7B8880" },
  errorRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  errorText: { fontSize: 13, color: "#DC2626", flex: 1 },
  noYearsRow: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 10 },
  noYearsText: { fontSize: 13, color: "#7B8880", fontStyle: "italic" },

  // Dropdown button
  dropdownBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1.5,
    borderColor: "#D9E2DC",
    borderRadius: 12,
    backgroundColor: "#F5F8F6",
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  dropdownBtnSelected: {
    borderColor: "#0D1210",
    backgroundColor: "#FFFFFF",
  },
  dropdownText: { fontSize: 15, color: "#0D1210", flex: 1, marginRight: 8 },
  dropdownPlaceholder: { color: "#7B8880" },

  // Clear year
  clearYearBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 8,
    alignSelf: "flex-start",
  },
  clearYearText: { fontSize: 12, color: "#55625A" },

  // Summary chip
  summaryChip: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 28,
    backgroundColor: "#EFF4F1",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
    alignSelf: "flex-start",
  },
  summaryText: { fontSize: 13, fontWeight: "600", color: "#0D1210" },

  // Footer
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 28,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#EFF4F1",
  },
  searchBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0D1210",
    borderRadius: 12,
    paddingVertical: 15,
  },
  searchBtnDisabled: { backgroundColor: "#C6D2CA" },
  searchBtnText: { fontSize: 15, fontWeight: "700", color: "#FFFFFF" },

  // Modal
  modal: { flex: 1, backgroundColor: "#FFFFFF" },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#EFF4F1",
  },
  modalTitle: { fontSize: 18, fontWeight: "700", color: "#0D1210" },
  modalDone: { fontSize: 16, fontWeight: "600", color: "#0D1210" },
  modalSearch: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: "#D9E2DC",
    borderRadius: 10,
    backgroundColor: "#F5F8F6",
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  modalSearchInput: { flex: 1, fontSize: 14, color: "#0D1210" },
  listItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F5F8F6",
  },
  listItemSelected: { backgroundColor: "#EFF4F1" },
  listItemText: { fontSize: 15, color: "#29342E" },
  listItemTextSelected: { color: "#0D1210", fontWeight: "700" },
  modalEmpty: { paddingVertical: 40, alignItems: "center" },
  modalEmptyText: { fontSize: 14, color: "#7B8880" },
});
