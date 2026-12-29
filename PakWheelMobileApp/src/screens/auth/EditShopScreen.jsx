import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Alert,
  ActivityIndicator,
  Image,
  Platform,
  KeyboardAvoidingView,
  Modal,
  FlatList
} from "react-native";
import { Ionicons, Feather } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps';
import * as Location from 'expo-location';
import AsyncStorage from "@react-native-async-storage/async-storage";

import { API_BASE_URL } from "../../config/api";
import PhoneInputField, { COUNTRIES, DEFAULT_COUNTRY } from "../../components/common/PhoneInputField";
import { useTranslation } from "react-i18next";

const MAX_DESC = 500;

// Helper to resolve image URL
const resolveUrl = (base, maybePath) => {
  if (!maybePath || typeof maybePath !== "string") return null;
  if (maybePath.startsWith("http")) return maybePath;
  return `${base}${maybePath.startsWith("/") ? "" : "/"}${maybePath}`;
};

const EditShopScreen = () => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const route = useRoute();
  const { shopId } = route.params || {};

  // --- OWNER DETAILS ---
  const [fullName, setFullName] = useState("");
  const [merchantId, setMerchantId] = useState("");
  const [email, setEmail] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");
  const [ownerPhoneCountry, setOwnerPhoneCountry] = useState(DEFAULT_COUNTRY);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // --- SHOP DETAILS ---
  const [shopName, setShopName] = useState("");
  const [description, setDescription] = useState("");
  
  // --- CONTACT & ADDRESS ---
  const [contactPhone, setContactPhone] = useState("");
  const [contactPhoneCountry, setContactPhoneCountry] = useState(DEFAULT_COUNTRY);
  const [fullAddress, setFullAddress] = useState("");
  
  // --- DROPDOWNS DATA ---
  const [allBrands, setAllBrands] = useState([]);
  const [selectedBrands, setSelectedBrands] = useState([]);
  const [showBrandModal, setShowBrandModal] = useState(false);

  // --- MODELS & YEARS ---
  const [allModels, setAllModels] = useState([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [selectedModelIds, setSelectedModelIds] = useState([]);
  const [modelSearch, setModelSearch] = useState("");
  const [yearsByModel, setYearsByModel] = useState({});         // { modelId: [year docs] }
  const [loadingYears, setLoadingYears] = useState({});         // { modelId: bool }
  const [selectedYearsByModel, setSelectedYearsByModel] = useState({}); // { modelId: [yearId, …] }

  const [allAreas, setAllAreas] = useState([]);
  const [selectedArea, setSelectedArea] = useState(null);
  const [showAreaModal, setShowAreaModal] = useState(false);

  // --- LOCATION ---
  const [region, setRegion] = useState(null);
  
  // --- DOCUMENTS ---
  const [newTradeLicense, setNewTradeLicense] = useState(null);
  const [newNationalId, setNewNationalId] = useState(null);
  const [newShopFront, setNewShopFront] = useState(null);
  const [existingDocs, setExistingDocs] = useState({});

  // --- UI STATE ---
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Fetch models whenever selected brands change
  useEffect(() => {
    if (selectedBrands.length === 0) {
      setAllModels([]);
      return;
    }
    const fetchModels = async () => {
      setLoadingModels(true);
      try {
        const results = await Promise.all(
          selectedBrands.map((brand) =>
            fetch(`${API_BASE_URL}/api/models?brand=${brand._id}`)
              .then((r) => r.json())
              .then((j) => j.models || [])
              .catch(() => [])
          )
        );
        const flat = results.flat();
        const unique = flat.filter(
          (m, i, a) => a.findIndex((x) => x._id === m._id) === i
        );
        setAllModels(unique);
      } catch (err) {
        console.error("fetchModels error:", err);
      } finally {
        setLoadingModels(false);
      }
    };
    fetchModels();
  }, [selectedBrands]);

  const fetchYearsForModel = useCallback(async (modelId) => {
    if (yearsByModel[modelId] !== undefined || loadingYears[modelId]) return;
    setLoadingYears((prev) => ({ ...prev, [modelId]: true }));
    try {
      const res = await fetch(`${API_BASE_URL}/api/years?model=${modelId}`);
      const json = await res.json();
      setYearsByModel((prev) => ({ ...prev, [modelId]: json.years || [] }));
    } catch (err) {
      setYearsByModel((prev) => ({ ...prev, [modelId]: [] }));
    } finally {
      setLoadingYears((prev) => ({ ...prev, [modelId]: false }));
    }
  }, [yearsByModel, loadingYears]);

  const toggleModelEdit = (modelId) => {
    const isSelected = selectedModelIds.includes(modelId);
    if (isSelected) {
      setSelectedModelIds((prev) => prev.filter((id) => id !== modelId));
      setSelectedYearsByModel((prev) => { const next = { ...prev }; delete next[modelId]; return next; });
    } else {
      setSelectedModelIds((prev) => [...prev, modelId]);
      fetchYearsForModel(modelId);
    }
  };

  const toggleYearEdit = (modelId, yearId) => {
    setSelectedYearsByModel((prev) => {
      const current = prev[modelId] || [];
      const updated = current.includes(yearId)
        ? current.filter((id) => id !== yearId)
        : [...current, yearId];
      return { ...prev, [modelId]: updated };
    });
  };

  // Fetch Dropdown Data (Brands & Areas)
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [brandsRes, areasRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/brands`),
          fetch(`${API_BASE_URL}/api/industrial-areas`)
        ]);
        
        const brandsJson = await brandsRes.json();
        const areasJson = await areasRes.json();

        if (brandsRes.ok) setAllBrands(brandsJson.data || []);
        if (areasRes.ok) setAllAreas(areasJson.data || []);
      } catch (e) {
        console.error("Failed to load dropdown data");
      }
    };
    fetchData();
  }, []);

  // Fetch Shop Data
  useEffect(() => {
    const fetchShop = async () => {
      try {
        const token = await AsyncStorage.getItem("authToken");
        const res = await fetch(`${API_BASE_URL}/api/shops/${shopId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = await res.json();
        if (res.ok) {
          const shop = json.data;
          
          // Owner
          if (shop.merchant) {
            setFullName(shop.merchant.fullName || "");
            setEmail(shop.merchant.email || "");
            
            // Handle Phone — detect country from stored dial code
            let rawPhone = shop.merchant.phone || "";
            const matchedOwnerCountry = COUNTRIES.find(c => rawPhone.startsWith(c.dialCode));
            if (matchedOwnerCountry) {
              setOwnerPhoneCountry(matchedOwnerCountry);
              rawPhone = rawPhone.slice(matchedOwnerCountry.dialCode.length);
            }
            setOwnerPhone(rawPhone);

            setMerchantId(shop.merchant._id || "");
          }

          // Shop
          setShopName(shop.shopName);
          setDescription(shop.shortDescription);
          
          // Contact Phone — detect country from stored dial code
          let rawContact = shop.contactPhone || "";
          const matchedContactCountry = COUNTRIES.find(c => rawContact.startsWith(c.dialCode));
          if (matchedContactCountry) {
            setContactPhoneCountry(matchedContactCountry);
            rawContact = rawContact.slice(matchedContactCountry.dialCode.length);
          }
          setContactPhone(rawContact);

          setFullAddress(shop.fullAddress);

          // Dropdowns Pre-fill
          if (shop.brands && Array.isArray(shop.brands)) {
            setSelectedBrands(shop.brands);
          }

          // Models & Years Pre-fill
          if (shop.models && Array.isArray(shop.models)) {
            setSelectedModelIds(shop.models.map(m => m._id || m));
          }
          if (shop.years && Array.isArray(shop.years)) {
            const yearMap = {};
            shop.years.forEach(yr => {
              const mid = yr.model?._id || yr.model;
              if (mid) {
                if (!yearMap[mid]) yearMap[mid] = [];
                yearMap[mid].push(yr._id);
              }
            });
            setSelectedYearsByModel(yearMap);
          }
          if (shop.industrialAreas && Array.isArray(shop.industrialAreas) && shop.industrialAreas.length > 0) {
            setSelectedArea(shop.industrialAreas[0]);
          } else if (shop.industrialAreaName) {
             setSelectedArea({ name: shop.industrialAreaName });
          }

          // Location
          if (shop.location?.coordinates) {
            setRegion({
              latitude: shop.location.coordinates[1],
              longitude: shop.location.coordinates[0],
              latitudeDelta: 0.005,
              longitudeDelta: 0.005,
            });
          }

          // Existing Docs
          setExistingDocs({
            tradeLicense: resolveUrl(API_BASE_URL, shop.tradeLicense),
            nationalId: resolveUrl(API_BASE_URL, shop.nationalId),
            shopFrontPhoto: resolveUrl(API_BASE_URL, shop.shopFrontPhoto),
          });
        } else {
          Alert.alert(t("common.error"), json.message || t("merchant.edit_shop.load_failed"));
          navigation.goBack();
        }
      } catch (err) {
        Alert.alert(t("common.error"), t("merchant.edit_shop.network_error"));
        navigation.goBack();
      } finally {
        setLoading(false);
      }
    };

    if (shopId) fetchShop();
  }, [shopId, navigation]);

  // --- Handlers ---

  const toggleBrand = (brand) => {
    setSelectedBrands(prev => {
      const exists = prev.find(b => b._id === brand._id);
      return exists ? prev.filter(b => b._id !== brand._id) : [...prev, brand];
    });
  };

  const handleUseCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return Alert.alert(t('merchant.pin_location.permission_denied_title'));
      const location = await Location.getCurrentPositionAsync({});
      setRegion({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      });
    } catch (e) {
      Alert.alert(t("common.error"), t("merchant.pin_location.fetch_location_failed"));
    }
  };

  const handleUpload = async (setter) => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 0.8,
      });
      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        setter({
          uri: asset.uri,
          type: asset.mimeType || 'image/jpeg',
          name: asset.fileName || `upload_${Date.now()}.jpg`,
        });
      }
    } catch (error) {
      Alert.alert(t("common.error"), t("merchant.upload_documents.pick_image_failed"));
    }
  };

  const handleSaveUpdate = async () => {
    if (password && password !== confirmPassword) {
      return Alert.alert(t("common.error"), t("auth.register.confirm_password_mismatch"));
    }
    if (selectedBrands.length === 0) {
      return Alert.alert(t("common.error"), t("merchant.shop_info.brands_required"));
    }

    setSaving(true);
    try {
      const token = await AsyncStorage.getItem("authToken");
      const formData = new FormData();

      // Owner Fields
      formData.append("fullName", fullName);
      formData.append("email", email);
      formData.append("merchantId", merchantId);
      // ✅ Prepend selected country dial code for backend
      formData.append("ownerPhone", `${ownerPhoneCountry.dialCode}${ownerPhone}`); 
      if (password) formData.append("password", password);

      // Shop Fields
      formData.append("shopName", shopName);
      formData.append("shortDescription", description);
      // ✅ Prepend selected country dial code for backend
      formData.append("contactPhone", `${contactPhoneCountry.dialCode}${contactPhone}`);
      formData.append("fullAddress", fullAddress);
      
      if (selectedArea) {
        formData.append("industrialAreaName", selectedArea.name);
        formData.append("industrialAreaIds", selectedArea._id); 
      }

      // Brands
      selectedBrands.forEach(b => formData.append("brandIds", b._id));

      // Models
      selectedModelIds.forEach((id, idx) => formData.append(`modelIds[${idx}]`, id));

      // Years (flatten all per-model year selections)
      const allYearIds = [...new Set(Object.values(selectedYearsByModel).flat())];
      allYearIds.forEach((id, idx) => formData.append(`yearIds[${idx}]`, id)); 

      // Location
      if (region) {
        formData.append("location", JSON.stringify({
          lat: region.latitude,
          lng: region.longitude,
          formattedAddress: fullAddress
        }));
      }

      // Files
      if (newTradeLicense) {
        formData.append("tradeLicense", {
          uri: Platform.OS === 'android' ? newTradeLicense.uri : newTradeLicense.uri.replace('file://', ''),
          name: newTradeLicense.name,
          type: newTradeLicense.type,
        });
      }
      if (newNationalId) {
        formData.append("nationalId", {
          uri: Platform.OS === 'android' ? newNationalId.uri : newNationalId.uri.replace('file://', ''),
          name: newNationalId.name,
          type: newNationalId.type,
        });
      }
      if (newShopFront) {
        formData.append("shopFrontPhoto", {
          uri: Platform.OS === 'android' ? newShopFront.uri : newShopFront.uri.replace('file://', ''),
          name: newShopFront.name,
          type: newShopFront.type,
        });
      }

      const res = await fetch(`${API_BASE_URL}/api/shops/${shopId}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const json = await res.json();

      if (res.ok) {
        Alert.alert(t("common.success"), t("merchant.edit_shop.update_success"), [
          { text: t("common.ok"), onPress: () => navigation.navigate("Home") }
        ]);
      } else {
        throw new Error(json.message || t("merchant.edit_shop.update_failed"));
      }
    } catch (err) {
      Alert.alert(t("common.error"), err.message || t("merchant.edit_shop.update_failed"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.safeArea, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#0D1210" />
      </View>
    );
  }

  // Progress UI
  const uploadedCount = [
    newTradeLicense || existingDocs.tradeLicense,
    newNationalId || existingDocs.nationalId,
    newShopFront || existingDocs.shopFrontPhoto
  ].filter(Boolean).length;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <View style={styles.root}>
          {/* Header */}
          <View style={styles.headerRow}>
            <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
              <Ionicons name="chevron-back" size={20} color="#0D1210" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>{t('merchant.edit_shop.header_title')}</Text>
          </View>
          <View style={styles.headerDivider} />

          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            
            <Text style={styles.sectionTitle}>{t('merchant.edit_shop.section_owner')}</Text>
            <Field label="Full Name"><TextInput style={styles.input} value={fullName} onChangeText={setFullName} /></Field>
            <Field label="Email Address"><TextInput style={styles.input} value={email} onChangeText={setEmail} keyboardType="email-address" /></Field>
            
            {/* Owner Phone with Country Picker */}
            <Field label="Phone number">
              <PhoneInputField
                country={ownerPhoneCountry}
                onCountryChange={setOwnerPhoneCountry}
                phone={ownerPhone}
                onPhoneChange={setOwnerPhone}
              />
            </Field>

            <Field label="New Password (Optional)"><TextInput style={styles.input} secureTextEntry value={password} onChangeText={setPassword} placeholder="Leave empty to keep current" /></Field>
            <Field label="Confirm Password"><TextInput style={styles.input} secureTextEntry value={confirmPassword} onChangeText={setConfirmPassword} /></Field>

            {/* 2) Shop Information */}
            <Text style={styles.sectionTitle}>{t('merchant.edit_shop.section_shop_info')}</Text>
            <Field label="Shop Name"><TextInput style={styles.input} value={shopName} onChangeText={setShopName} /></Field>
            
            {/* Brands Dropdown */}
            <Field label="Supported Brands">
              <TouchableOpacity style={styles.dropdownBtn} onPress={() => setShowBrandModal(true)}>
                <Text style={[styles.dropdownText, selectedBrands.length === 0 && {color:'#7B8880'}]} numberOfLines={1}>
                  {selectedBrands.length > 0 ? selectedBrands.map(b => b.name).join(", ") : "Select Brands"}
                </Text>
                <Ionicons name="chevron-down" size={20} color="#55625A" />
              </TouchableOpacity>
            </Field>

            {/* Models & Years Section */}
            <Text style={styles.sectionTitle}>{t('merchant.edit_shop.section_models')}</Text>
            {selectedBrands.length === 0 ? (
              <Text style={styles.modelsHint}>{t('merchant.edit_shop.hint_no_models')}</Text>
            ) : loadingModels ? (
              <View style={styles.modelsLoadingRow}>
                <ActivityIndicator size="small" color="#0D1210" />
                <Text style={styles.modelsLoadingText}>Loading models…</Text>
              </View>
            ) : allModels.length === 0 ? (
              <Text style={styles.modelsHint}>No models available for the selected brands.</Text>
            ) : (
              <View>
                {/* Model search */}
                <View style={styles.modelSearchBar}>
                  <Ionicons name="search-outline" size={16} color="#7B8880" style={{ marginRight: 6 }} />
                  <TextInput
                    style={styles.modelSearchInput}
                    placeholder="Search models…"
                    placeholderTextColor="#7B8880"
                    value={modelSearch}
                    onChangeText={setModelSearch}
                    returnKeyType="search"
                  />
                  {modelSearch.length > 0 && (
                    <TouchableOpacity onPress={() => setModelSearch("")} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                      <Ionicons name="close-circle" size={16} color="#7B8880" />
                    </TouchableOpacity>
                  )}
                </View>
                {(modelSearch.trim()
                  ? allModels.filter(m => m.name?.toLowerCase().includes(modelSearch.toLowerCase()))
                  : allModels
                ).map((model) => {
                  const modelId = model._id;
                  const isModelSelected = selectedModelIds.includes(modelId);
                  const years = yearsByModel[modelId] || [];
                  const isLoadingYrs = loadingYears[modelId];
                  const modelSelectedYears = selectedYearsByModel[modelId] || [];
                  return (
                    <View key={modelId} style={styles.modelBlock}>
                      <TouchableOpacity
                        style={[styles.modelRow, isModelSelected && styles.modelRowSelected]}
                        onPress={() => toggleModelEdit(modelId)}
                        activeOpacity={0.8}
                      >
                        <View style={styles.modelLeft}>
                          <View style={[styles.modelCheckbox, isModelSelected && styles.modelCheckboxSelected]}>
                            {isModelSelected && <Ionicons name="checkmark" size={12} color="#fff" />}
                          </View>
                          <Text style={[styles.modelNameText, isModelSelected && styles.modelNameSelected]}>
                            {model.name}
                          </Text>
                        </View>
                        {model.brand && (
                          <Text style={styles.brandTag}>
                            {model.brand?.name || model.brand}
                          </Text>
                        )}
                      </TouchableOpacity>
                      {isModelSelected && (
                        <View style={styles.yearsContainer}>
                          <Text style={styles.yearsLabel}>
                            Years{" "}
                            <Text style={styles.yearsOptional}>(optional)</Text>
                            {modelSelectedYears.length > 0 && (
                              <Text style={styles.yearsCount}> — {modelSelectedYears.length} selected</Text>
                            )}
                          </Text>
                          {isLoadingYrs ? (
                            <ActivityIndicator size="small" color="#55625A" style={{ marginTop: 6 }} />
                          ) : years.length === 0 ? (
                            <Text style={styles.noYearsText}>{t('merchant.edit_shop.hint_no_years')}</Text>
                          ) : (
                            <View style={styles.yearsGrid}>
                              {years.map((yr) => {
                                const yearId = yr._id;
                                const isYearSelected = modelSelectedYears.includes(yearId);
                                return (
                                  <TouchableOpacity
                                    key={yearId}
                                    style={[styles.yearChip, isYearSelected && styles.yearChipSelected]}
                                    onPress={() => toggleYearEdit(modelId, yearId)}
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
                })}
              </View>
            )}

            <Field label="Shop Description">
              <View style={styles.textAreaWrapper}>
                <TextInput style={styles.textArea} multiline value={description} onChangeText={setDescription} />
              </View>
            </Field>

            {/* 3) Contact */}
            <Text style={styles.sectionTitle}>{t('merchant.edit_shop.section_contact')}</Text>
            
            {/* Contact Phone with Country Picker */}
            <Field label="Contact Phone Number">
              <PhoneInputField
                country={contactPhoneCountry}
                onCountryChange={setContactPhoneCountry}
                phone={contactPhone}
                onPhoneChange={setContactPhone}
              />
            </Field>

            {/* Industrial Area Dropdown */}
            <Field label="Industrial Area">
              <TouchableOpacity style={styles.dropdownBtn} onPress={() => setShowAreaModal(true)}>
                <Text style={[styles.dropdownText, !selectedArea && {color:'#7B8880'}]}>
                  {selectedArea ? selectedArea.name : "Select Area"}
                </Text>
                <Ionicons name="chevron-down" size={20} color="#55625A" />
              </TouchableOpacity>
            </Field>

            <Field label="Full Address"><TextInput style={styles.input} value={fullAddress} onChangeText={setFullAddress} /></Field>

            {/* 4) Location */}
            <Text style={styles.sectionTitle}>{t('merchant.edit_shop.section_location')}</Text>
            <View style={styles.mapCard}>
              <MapView
                provider={PROVIDER_GOOGLE}
                style={styles.map}
                region={region || { latitude: 25.2048, longitude: 55.2708, latitudeDelta: 0.05, longitudeDelta: 0.05 }}
                onRegionChangeComplete={setRegion}
              />
              <View style={styles.markerFixed}><Ionicons name="location" size={36} color="#DC2626" /></View>
            </View>
            <TouchableOpacity style={styles.useLocationButton} onPress={handleUseCurrentLocation}>
              <Text style={styles.useLocationText}>{t('merchant.edit_shop.use_current_location')}</Text>
            </TouchableOpacity>

            {/* 5) Documents */}
            <Text style={[styles.sectionTitle, { marginTop: 26 }]}>{t('merchant.edit_shop.documents_count')}</Text>
            <View style={styles.docsHeaderRow}>
              <Text style={styles.docsHeaderText}>Documents Uploaded</Text>
              <Text style={styles.docsHeaderText}>{uploadedCount}/3</Text>
            </View>
            <View style={styles.docsProgressBarBg}><View style={[styles.docsProgressBarFill, { width: `${(uploadedCount/3)*100}%` }]} /></View>

            <UploadField label="Trade License" file={newTradeLicense} existingUrl={existingDocs.tradeLicense} onPress={() => handleUpload(setNewTradeLicense)} />
            <UploadField label="National ID" file={newNationalId} existingUrl={existingDocs.nationalId} onPress={() => handleUpload(setNewNationalId)} />
            <UploadField label="Shop Front Photo" file={newShopFront} existingUrl={existingDocs.shopFrontPhoto} onPress={() => handleUpload(setNewShopFront)} />

            <View style={{ height: 32 }} />
          </ScrollView>

          {/* Save */}
          <View style={styles.bottomContainer}>
            <TouchableOpacity style={styles.primaryButton} onPress={handleSaveUpdate} disabled={saving}>
              {saving ? <ActivityIndicator color="#FFF" /> : <Text style={styles.primaryButtonText}>{t('merchant.edit_shop.save_button')}</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>

      {/* Brands Modal */}
      <SelectionModal 
        visible={showBrandModal} 
        onClose={() => setShowBrandModal(false)}
        title="Select Brands"
        data={allBrands}
        selectedItems={selectedBrands}
        onSelect={toggleBrand}
        multiSelect={true}
      />

      {/* Areas Modal */}
      <SelectionModal 
        visible={showAreaModal} 
        onClose={() => setShowAreaModal(false)}
        title="Select Area"
        data={allAreas}
        selectedItems={[selectedArea].filter(Boolean)}
        onSelect={(item) => { setSelectedArea(item); setShowAreaModal(false); }}
        multiSelect={false}
      />

    </SafeAreaView>
  );
};

// --- Subcomponents ---

const Field = ({ label, children }) => (
  <View style={styles.fieldWrapper}>
    <Text style={styles.fieldLabel}>{label}</Text>
    {children}
  </View>
);

const UploadField = ({ label, file, existingUrl, onPress }) => {
  const { t } = useTranslation();
  return (
  <View style={styles.uploadFieldWrapper}>
    <Text style={styles.uploadFieldLabel}>{label}</Text>
    {file ? (
      <View style={styles.previewBox}>
        <Image source={{ uri: file.uri }} style={styles.previewImage} />
        <View style={{ flex: 1 }}>
          <Text style={styles.previewName} numberOfLines={1}>{file.name}</Text>
          <Text style={styles.previewTag}>{t('merchant.edit_shop.new_upload')}</Text>
        </View>
        <TouchableOpacity onPress={onPress}><Feather name="refresh-cw" size={18} color="#0E7A43" /></TouchableOpacity>
      </View>
    ) : existingUrl ? (
      <View style={styles.previewBox}>
        <Image source={{ uri: existingUrl }} style={styles.previewImage} />
        <View style={{ flex: 1 }}>
          <Text style={styles.previewName}>{t('merchant.edit_shop.current_doc')}</Text>
          <Text style={styles.previewTagExisting}>{t('merchant.edit_shop.uploaded_status')}</Text>
        </View>
        <TouchableOpacity onPress={onPress}><Text style={{ color: '#0E7A43', fontWeight: '600', fontSize: 12 }}>{t('common.change')}</Text></TouchableOpacity>
      </View>
    ) : (
      <TouchableOpacity style={styles.uploadBox} onPress={onPress}>
        <Feather name="upload-cloud" size={20} color="#3E4A43" />
        <Text style={styles.uploadTitle}>{t('merchant.edit_shop.tap_to_upload')}</Text>
      </TouchableOpacity>
    )}
  </View>
  );
};


const SelectionModal = ({ visible, onClose, title, data, selectedItems, onSelect, multiSelect }) => (
  <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
    <View style={styles.modalContent}>
      <View style={styles.modalHeader}>
        <Text style={styles.modalTitle}>{title}</Text>
        <TouchableOpacity onPress={onClose}><Text style={styles.doneText}>Done</Text></TouchableOpacity>
      </View>
      <FlatList
        data={data}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => {
          const isSelected = selectedItems.some(i => i._id === item._id);
          return (
            <TouchableOpacity style={[styles.listItem, isSelected && styles.listItemSelected]} onPress={() => onSelect(item)}>
              <Text style={[styles.listItemText, isSelected && styles.listItemTextSelected]}>{item.name}</Text>
              {isSelected && <Ionicons name="checkmark" size={18} color="#0E7A43" />}
            </TouchableOpacity>
          );
        }}
      />
    </View>
  </Modal>
);

export default EditShopScreen;

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  root: { flex: 1, backgroundColor: "#FFFFFF" },
  headerRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12 },
  backButton: { paddingRight: 10 },
  headerTitle: { fontSize: 16, fontWeight: "600", color: "#0D1210" },
  headerDivider: { height: 1, backgroundColor: "#D9E2DC" },
  scrollContent: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 40 },
  sectionTitle: { fontSize: 14, fontWeight: "700", color: "#0D1210", marginTop: 12, marginBottom: 10 },
  fieldWrapper: { marginBottom: 14 },
  fieldLabel: { fontSize: 13, color: "#0D1210", marginBottom: 6, fontWeight: "500" },
  input: { borderRadius: 10, borderWidth: 1, borderColor: "#D9E2DC", backgroundColor: "#F5F8F6", paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, color: "#0D1210" },
  inputDisabled: { color: "#7B8880" },
  dropdownBtn: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderRadius: 10, borderWidth: 1, borderColor: "#D9E2DC", backgroundColor: "#F5F8F6", paddingHorizontal: 12, paddingVertical: 12 },
  dropdownText: { fontSize: 13, color: "#0D1210", flex: 1, marginRight: 8 },
  
  // ✅ Fixed Phone Styles
  phoneRow: { flexDirection: "row", alignItems: "center", borderRadius: 10, borderWidth: 1, borderColor: "#D9E2DC", backgroundColor: "#F5F8F6", paddingHorizontal: 10, paddingVertical: 6 },
  countryWrapper: { flexDirection: "row", alignItems: "center" },
  flagBox: { width: 32, height: 24, borderRadius: 4, borderWidth: 1, borderColor: "#D9E2DC", justifyContent: "center", alignItems: "center", backgroundColor: "#FFFFFF", marginRight: 6 },
  flagText: { fontSize: 16 },
  countryCode: { fontSize: 13, color: "#0D1210", fontWeight: "600" },
  phoneDivider: { width: 1, height: 20, backgroundColor: "#C6D2CA", marginHorizontal: 10 },
  phoneInput: { flex: 1, fontSize: 13, color: "#0D1210", paddingVertical: 4 },

  textAreaWrapper: { borderRadius: 10, borderWidth: 1, borderColor: "#D9E2DC", backgroundColor: "#F5F8F6", paddingHorizontal: 12, paddingVertical: 8, minHeight: 110 },
  textArea: { flex: 1, fontSize: 13, color: "#0D1210", textAlignVertical: "top" },
  mapCard: { height: 200, borderRadius: 16, overflow: "hidden", marginBottom: 12, borderWidth: 1, borderColor: "#D9E2DC", position: 'relative' },
  map: { ...StyleSheet.absoluteFillObject },
  markerFixed: { position: 'absolute', top: '50%', left: '50%', marginLeft: -18, marginTop: -36 },
  useLocationButton: { borderRadius: 10, borderWidth: 1, borderColor: "#0D1210", paddingVertical: 12, alignItems: "center", backgroundColor: "#FFFFFF", marginTop: 4 },
  useLocationText: { fontSize: 14, fontWeight: "600", color: "#0D1210" },
  
  // Uploads
  uploadFieldWrapper: { marginBottom: 18 },
  uploadFieldLabel: { fontSize: 13, color: "#0D1210", marginBottom: 8, fontWeight: "500" },
  requiredStar: { color: "#DC2626" },
  uploadBox: { borderRadius: 12, borderWidth: 1, borderColor: "#D9E2DC", borderStyle: "dashed", paddingVertical: 16, alignItems: "center", backgroundColor: "#FFFFFF" },
  uploadTitle: { fontSize: 13, color: "#0D1210", marginTop: 4 },
  previewBox: { flexDirection: 'row', alignItems: 'center', padding: 10, backgroundColor: '#F5F8F6', borderRadius: 10, borderWidth: 1, borderColor: '#D9E2DC' },
  previewImage: { width: 40, height: 40, borderRadius: 6, marginRight: 10 },
  previewName: { fontSize: 13, fontWeight: '500', color: '#0D1210' },
  previewTag: { fontSize: 11, color: '#0E7A43' },
  previewTagExisting: { fontSize: 11, color: '#55625A' },
  docsHeaderRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
  docsHeaderText: { fontSize: 12, color: "#3E4A43" },
  docsProgressBarBg: { height: 6, borderRadius: 3, backgroundColor: "#D9E2DC", marginBottom: 18, overflow: 'hidden' },
  docsProgressBarFill: { height: '100%', backgroundColor: '#0D1210' },

  // Modals
  modalContent: { flex: 1, backgroundColor: "#FFF", paddingTop: 20 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: "700", color: "#0D1210" },
  doneText: { fontSize: 16, fontWeight: "600", color: "#0E7A43" },
  listItem: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 14, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: "#EFF4F1" },
  listItemSelected: { backgroundColor: "#EAF6EF" },
  listItemText: { fontSize: 14, color: "#29342E" },
  listItemTextSelected: { color: "#0D1210", fontWeight: "600" },

  // Models & Years
  modelsHint: { fontSize: 12, color: "#7B8880", fontStyle: "italic", marginBottom: 14 },
  modelsLoadingRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 14 },
  modelsLoadingText: { fontSize: 12, color: "#7B8880" },
  modelSearchBar: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "#D9E2DC", borderRadius: 10, backgroundColor: "#F5F8F6", paddingHorizontal: 10, paddingVertical: 8, marginBottom: 10 },
  modelSearchInput: { flex: 1, fontSize: 13, color: "#0D1210" },
  modelBlock: { marginBottom: 8, borderRadius: 10, borderWidth: 1, borderColor: "#D9E2DC", overflow: "hidden" },
  modelRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, paddingVertical: 11, backgroundColor: "#F5F8F6" },
  modelRowSelected: { backgroundColor: "#EFF4F1", borderBottomWidth: 1, borderBottomColor: "#C6D2CA" },
  modelLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
  modelCheckbox: { width: 20, height: 20, borderRadius: 5, borderWidth: 1.5, borderColor: "#C6D2CA", backgroundColor: "#fff", alignItems: "center", justifyContent: "center", marginRight: 8 },
  modelCheckboxSelected: { backgroundColor: "#0D1210", borderColor: "#0D1210" },
  modelNameText: { fontSize: 13, fontWeight: "600", color: "#29342E" },
  modelNameSelected: { color: "#0D1210" },
  brandTag: { fontSize: 11, color: "#55625A", backgroundColor: "#EFF4F1", paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999, marginLeft: 6 },
  yearsContainer: { backgroundColor: "#FFFFFF", paddingHorizontal: 12, paddingVertical: 10 },
  yearsLabel: { fontSize: 11, color: "#29342E", fontWeight: "600", marginBottom: 6 },
  yearsOptional: { color: "#7B8880", fontWeight: "400" },
  yearsCount: { color: "#0D1210", fontWeight: "600" },
  noYearsText: { fontSize: 11, color: "#7B8880", fontStyle: "italic" },
  yearsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  yearChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 7, borderWidth: 1.5, borderColor: "#D9E2DC", backgroundColor: "#F5F8F6" },
  yearChipSelected: { backgroundColor: "#0D1210", borderColor: "#0D1210" },
  yearChipText: { fontSize: 12, fontWeight: "600", color: "#29342E" },
  yearChipTextSelected: { color: "#FFFFFF" },

  bottomContainer: { paddingHorizontal: 16, paddingBottom: 24 },
  primaryButton: { backgroundColor: "#0E7A43", borderRadius: 10, paddingVertical: 14, alignItems: "center" },
  primaryButtonText: { fontSize: 14, fontWeight: "600", color: "#FFFFFF" },
});