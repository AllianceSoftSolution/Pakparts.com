// src/screens/auth/MerchantShopModelsYearsScreen.jsx
// Step 2 of merchant shop registration: select models & years from admin-created list

import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  ActivityIndicator,
  TextInput,
  Alert,
  RefreshControl,
} from "react-native";
import useRefresh, { REFRESH_COLORS } from "../../hooks/useRefresh";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import LogoHeader from "../../components/common/LogoHeader";
import { API_BASE_URL } from "../../config/api";
import { useTranslation } from "react-i18next";

/* ─── helpers ─── */
const toId = (item) => (item && (item._id || item.id)) || item;
const toName = (item) => (item && item.name) ? item.name : String(item);

const MerchantShopModelsYearsScreen = ({ navigation, route }) => {
    const { t } = useTranslation();
  const { merchantData, shopData } = route.params || {};
  const brandIds = shopData?.brandIds || [];

  // Models state
  const [models, setModels] = useState([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [selectedModelIds, setSelectedModelIds] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");

  // Years state — keyed per modelId to prevent cross-model contamination
  const [yearsByModel, setYearsByModel] = useState({});       // { modelId: [year docs] }
  const [loadingYears, setLoadingYears] = useState({});       // { modelId: bool }
  const [selectedYearsByModel, setSelectedYearsByModel] = useState({}); // { modelId: [yearId, …] }

  // Fetch all active models for the selected brands
  // silent = pull-to-refresh (keeps list + current selections on screen)
  const fetchModels = async ({ silent = false } = {}) => {
      if (!brandIds.length) return;
      if (!silent) setLoadingModels(true);
      try {
        // Fetch models for each brand in parallel then flatten
        const results = await Promise.all(
          brandIds.map((brandId) =>
            fetch(`${API_BASE_URL}/api/models?brand=${brandId}`)
              .then((r) => r.json())
              .then((j) => j.models || [])
              .catch(() => [])
          )
        );
        const flat = results.flat();
        // Deduplicate by _id
        const unique = flat.filter(
          (m, i, a) => a.findIndex((x) => toId(x) === toId(m)) === i
        );
        setModels(unique);
      } catch (err) {
        console.error("fetchModels error:", err);
      } finally {
        if (!silent) setLoadingModels(false);
      }
  };
  useEffect(() => {
    fetchModels();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const { refreshing, onRefresh } = useRefresh(() => fetchModels({ silent: true }));

  const fetchYearsForModel = useCallback(async (modelId) => {
    if (yearsByModel[modelId] !== undefined || loadingYears[modelId]) return;
    setLoadingYears((prev) => ({ ...prev, [modelId]: true }));
    try {
      const res = await fetch(`${API_BASE_URL}/api/years?model=${modelId}`);
      const json = await res.json();
      setYearsByModel((prev) => ({
        ...prev,
        [modelId]: json.years || [],
      }));
    } catch (err) {
      console.error("fetchYears error:", err);
    } finally {
      setLoadingYears((prev) => ({ ...prev, [modelId]: false }));
    }
  }, [yearsByModel, loadingYears]);

  const toggleModel = (modelId) => {
    const isSelected = selectedModelIds.includes(modelId);
    if (isSelected) {
      setSelectedModelIds((prev) => prev.filter((id) => id !== modelId));
      // Remove this model's year selections
      setSelectedYearsByModel((prev) => {
        const next = { ...prev };
        delete next[modelId];
        return next;
      });
    } else {
      setSelectedModelIds((prev) => [...prev, modelId]);
      fetchYearsForModel(modelId);
    }
  };

  // Year toggle is scoped per model — no cross-model contamination
  const toggleYear = (modelId, yearId) => {
    setSelectedYearsByModel((prev) => {
      const current = prev[modelId] || [];
      const updated = current.includes(yearId)
        ? current.filter((id) => id !== yearId)
        : [...current, yearId];
      return { ...prev, [modelId]: updated };
    });
  };

  const handleContinue = () => {
    if (selectedModelIds.length === 0) {
      Alert.alert(t("merchant.shop_models_years.models_required_title"), t("merchant.shop_models_years.models_required_message"));
      return;
    }
    // Flatten all per-model year selections (deduplicate)
    const allYearIds = [...new Set(Object.values(selectedYearsByModel).flat())];
    navigation.navigate("MerchantContactAddressScreen", {
      merchantData,
      shopData: {
        ...shopData,
        modelIds: selectedModelIds,
        yearIds: allYearIds,
      },
    });
  };

  // Filtered model list based on search
  const filteredModels = searchQuery.trim()
    ? models.filter((m) =>
        toName(m).toLowerCase().includes(searchQuery.toLowerCase())
      )
    : models;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.root}>
        {/* Progress bar — step 3 of 5 */}
        <View style={styles.progressRow}>
          <View style={[styles.progressSegment, styles.progressDone]} />
          <View style={[styles.progressSegment, styles.progressDone]} />
          <View style={[styles.progressSegment, styles.progressActive]} />
          <View style={styles.progressSegment} />
          <View style={styles.progressSegment} />
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl {...REFRESH_COLORS} refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <View style={styles.logoWrapper}>
            <LogoHeader />
          </View>

          <Text style={styles.title}>Models & Years</Text>
          <Text style={styles.subtitle}>
            Select the car models your shop supports{" "}
            <Text style={styles.required}>*</Text>. Years are optional.
          </Text>

          {/* Search bar — only shown when models are available */}
          {!loadingModels && models.length > 0 && (
            <View style={styles.searchBar}>
              <Ionicons name="search-outline" size={18} color="#7B8880" style={{ marginRight: 8 }} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search models…"
                placeholderTextColor="#7B8880"
                value={searchQuery}
                onChangeText={setSearchQuery}
                returnKeyType="search"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery("")} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Ionicons name="close-circle" size={18} color="#7B8880" />
                </TouchableOpacity>
              )}
            </View>
          )}

          {loadingModels ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="small" color="#0D1210" />
              <Text style={styles.loadingText}>Loading models…</Text>
            </View>
          ) : models.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="car-outline" size={40} color="#C6D2CA" />
              <Text style={styles.emptyText}>
                No models available for the selected brands yet.
              </Text>
            </View>
          ) : filteredModels.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No models match "{searchQuery}".</Text>
            </View>
          ) : (
            filteredModels.map((model) => {
              const modelId = toId(model);
              const isModelSelected = selectedModelIds.includes(modelId);
              const years = yearsByModel[modelId] || [];
              const isLoadingYrs = loadingYears[modelId];
              const modelSelectedYears = selectedYearsByModel[modelId] || [];

              return (
                <View key={modelId} style={styles.modelBlock}>
                  {/* Model row */}
                  <TouchableOpacity
                    style={[styles.modelRow, isModelSelected && styles.modelRowSelected]}
                    onPress={() => toggleModel(modelId)}
                    activeOpacity={0.8}
                  >
                    <View style={styles.modelLeft}>
                      <View style={[styles.checkbox, isModelSelected && styles.checkboxSelected]}>
                        {isModelSelected && (
                          <Ionicons name="checkmark" size={13} color="#fff" />
                        )}
                      </View>
                      <Text style={[styles.modelName, isModelSelected && styles.modelNameSelected]}>
                        {toName(model)}
                      </Text>
                    </View>
                    {model.brand && (
                      <Text style={styles.brandTag}>{toName(model.brand)}</Text>
                    )}
                  </TouchableOpacity>

                  {/* Years — shown when model is selected */}
                  {isModelSelected && (
                    <View style={styles.yearsContainer}>
                      <Text style={styles.yearsLabel}>
                        Select years{" "}
                        <Text style={styles.yearsOptional}>(optional)</Text>
                        {modelSelectedYears.length > 0 && (
                          <Text style={styles.yearsCount}> — {modelSelectedYears.length} selected</Text>
                        )}
                      </Text>
                      {isLoadingYrs ? (
                        <ActivityIndicator size="small" color="#55625A" style={{ marginTop: 8 }} />
                      ) : years.length === 0 ? (
                        <Text style={styles.noYearsText}>No years available for this model.</Text>
                      ) : (
                        <View style={styles.yearsGrid}>
                          {years.map((yr) => {
                            const yearId = toId(yr);
                            const isYearSelected = modelSelectedYears.includes(yearId);
                            return (
                              <TouchableOpacity
                                key={yearId}
                                style={[styles.yearChip, isYearSelected && styles.yearChipSelected]}
                                onPress={() => toggleYear(modelId, yearId)}
                                activeOpacity={0.8}
                              >
                                <Text style={[styles.yearChipText, isYearSelected && styles.yearChipTextSelected]}>
                                  {yr.year}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      )}
                    </View>
                  )}
                </View>
              );
            })
          )}

          <View style={{ height: 32 }} />
        </ScrollView>

        {/* Continue button — greyed when no model selected */}
        <View style={styles.bottomContainer}>
          <TouchableOpacity
            style={[
              styles.continueButton,
              selectedModelIds.length === 0 && styles.continueButtonDisabled,
            ]}
            onPress={handleContinue}
            activeOpacity={0.9}
          >
            <Text style={styles.continueButtonText}>
              Continue
              {selectedModelIds.length > 0
                ? ` (${selectedModelIds.length} model${selectedModelIds.length > 1 ? "s" : ""})`
                : ""}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default MerchantShopModelsYearsScreen;

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  root: { flex: 1, backgroundColor: "#FFFFFF" },

  progressRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 4,
  },
  progressSegment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#D9E2DC",
    marginRight: 4,
  },
  progressDone: { backgroundColor: "#DC2626" },
  progressActive: { backgroundColor: "#7B8880" },

  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
  },

  logoWrapper: {
    alignItems: "center",
    marginBottom: 18,
  },

  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0D1210",
    textAlign: "center",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    color: "#55625A",
    textAlign: "center",
    marginBottom: 16,
    lineHeight: 19,
  },
  required: {
    color: "#DC2626",
    fontWeight: "700",
  },

  // Search bar
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#D9E2DC",
    borderRadius: 10,
    backgroundColor: "#F5F8F6",
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: "#0D1210",
  },

  loadingBox: {
    alignItems: "center",
    paddingVertical: 40,
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    color: "#7B8880",
    marginTop: 8,
  },

  emptyBox: {
    alignItems: "center",
    paddingVertical: 40,
    gap: 10,
  },
  emptyText: {
    fontSize: 13,
    color: "#7B8880",
    textAlign: "center",
    marginTop: 8,
    maxWidth: 260,
  },

  // Model block
  modelBlock: {
    marginBottom: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#D9E2DC",
    overflow: "hidden",
  },
  modelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 13,
    backgroundColor: "#F5F8F6",
  },
  modelRowSelected: {
    backgroundColor: "#EFF4F1",
    borderBottomWidth: 1,
    borderBottomColor: "#C6D2CA",
  },
  modelLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: "#C6D2CA",
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  checkboxSelected: {
    backgroundColor: "#0D1210",
    borderColor: "#0D1210",
  },
  modelName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#29342E",
  },
  modelNameSelected: {
    color: "#0D1210",
  },
  brandTag: {
    fontSize: 11,
    color: "#55625A",
    backgroundColor: "#EFF4F1",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    marginLeft: 8,
  },

  // Years
  yearsContainer: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  yearsLabel: {
    fontSize: 12,
    color: "#29342E",
    fontWeight: "600",
    marginBottom: 8,
  },
  yearsOptional: {
    color: "#7B8880",
    fontWeight: "400",
  },
  yearsCount: {
    color: "#0D1210",
    fontWeight: "600",
  },
  noYearsText: {
    fontSize: 12,
    color: "#7B8880",
    fontStyle: "italic",
  },
  yearsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  yearChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: "#D9E2DC",
    backgroundColor: "#F5F8F6",
  },
  yearChipSelected: {
    backgroundColor: "#0D1210",
    borderColor: "#0D1210",
  },
  yearChipText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#29342E",
  },
  yearChipTextSelected: {
    color: "#FFFFFF",
  },

  // Bottom
  bottomContainer: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  continueButton: {
    backgroundColor: "#0D1210",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
  },
  continueButtonDisabled: {
    backgroundColor: "#7B8880",
  },
  continueButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },
});
