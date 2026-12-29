import React, { useState, useContext } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Alert,
  ActivityIndicator,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import LogoHeader from "../../components/common/LogoHeader";
import { API_BASE_URL as BASE_URL } from "../../config/api";
import { AuthContext } from "../../context/AuthContext";
import { useTranslation } from "react-i18next";

const API_BASE_URL = BASE_URL;
const MerchantReviewSubmitScreen = ({ navigation, route }) => {
  const { t } = useTranslation();
  const { merchantData, shopData, documents } = route.params || {};
  const { login } = useContext(AuthContext); // Used to auto-login after reg if needed

  const [submitting, setSubmitting] = useState(false);
    const handleSubmit = async () => {
    setSubmitting(true);
    try {
      // Create a single FormData object for the "Combined" Merchant Registration Endpoint
      const formData = new FormData();

      // --- User Fields ---
      formData.append("fullName", merchantData.fullName);
      formData.append("email", merchantData.email);
      formData.append("phone", merchantData.phone);
      formData.append("password", merchantData.password);
      formData.append("confirmPassword", merchantData.confirmPassword || merchantData.password); // ✅ Fix: Send confirmPassword

      // --- Shop Fields ---
      formData.append("shopName", shopData.shopName);
      formData.append("businessType", shopData.businessType);
      formData.append("shortDescription", shopData.shortDescription);
      formData.append("contactPhone", shopData.contactPhone);
      formData.append("industrialAreaName", shopData.industrialAreaName);
      formData.append("fullAddress", shopData.fullAddress);

      // --- Location (JSON String) ---
      if (shopData.location) {
        formData.append("location", JSON.stringify({
          lat: shopData.location.coordinates[1],
          lng: shopData.location.coordinates[0],
          formattedAddress: shopData.location.formattedAddress
        }));
      }

      // --- Industrial Area ID ---
      if (shopData.industrialAreaId) {
        // Backend likely expects array for multi-select, pass one for now
        formData.append("industrialAreaIds[0]", shopData.industrialAreaId);
      }

      if (shopData.brandIds && Array.isArray(shopData.brandIds)) {
        shopData.brandIds.forEach((id, index) => {
          formData.append(`brandIds[${index}]`, id);
        });
      }

      if (shopData.modelIds && Array.isArray(shopData.modelIds)) {
        shopData.modelIds.forEach((id, index) => {
          formData.append(`modelIds[${index}]`, id);
        });
      }

      if (shopData.yearIds && Array.isArray(shopData.yearIds)) {
        shopData.yearIds.forEach((id, index) => {
          formData.append(`yearIds[${index}]`, id);
        });
      }

      // --- Files ---
      if (documents.tradeLicense) {
        formData.append("tradeLicense", {
          uri: Platform.OS === 'android' ? documents.tradeLicense.uri : documents.tradeLicense.uri.replace('file://', ''),
          name: documents.tradeLicense.name,
          type: documents.tradeLicense.type,
        });
      }
      if (documents.nationalId) {
        formData.append("nationalId", {
          uri: Platform.OS === 'android' ? documents.nationalId.uri : documents.nationalId.uri.replace('file://', ''),
          name: documents.nationalId.name,
          type: documents.nationalId.type,
        });
      }
      if (documents.shopFrontPhoto) {
        formData.append("shopFrontPhoto", {
          uri: Platform.OS === 'android' ? documents.shopFrontPhoto.uri : documents.shopFrontPhoto.uri.replace('file://', ''),
          name: documents.shopFrontPhoto.name,
          type: documents.shopFrontPhoto.type,
        });
      }

      // ✅ Call the specific Merchant Registration Endpoint
      const res = await fetch(`${API_BASE_URL}/api/auth/register/merchant`, {
        method: "POST",
        headers: {
          "Content-Type": "multipart/form-data",
        },
        body: formData,
      });

      const json = await res.json();

      if (!res.ok) {
        // Log backend validation errors if available
        console.log("Backend Error Details:", json);
        throw new Error(json.message || t("merchant.review_submit.registration_failed"));
      }

      // Success -> Navigate
      navigation.navigate('MerchantUnderReviewScreen');

    } catch (error) {
      console.error("Submission Error:", error);
      Alert.alert(t("merchant.review_submit.registration_failed_title"), error.message || t("merchant.review_submit.registration_failed"));
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.root}>
        {/* Progress bar */}
       <View style={styles.progressRow}>
          <View style={[styles.progressSegment, styles.progressActive]} />
          <View style={[styles.progressSegment, styles.progressActive]} />
          <View style={[styles.progressSegment, styles.progressActive]} />
          <View style={[styles.progressSegment, styles.progressActive]} />                    
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.logoWrapper}>
             <LogoHeader/>
          </View>

          <Text style={styles.title}>{t('merchant.review_submit.title')}</Text>
          <Text style={styles.subtitle}>{t('merchant.review_submit.subtitle')}</Text>

          {/* Account Details */}
          <SectionTitle>{t('merchant.review_submit.section_account')}</SectionTitle>
          <Row label={t('merchant.review_submit.label_full_name')} value={merchantData?.fullName} />
          <Row label={t('merchant.review_submit.label_email')} value={merchantData?.email} />
          <Row label={t('merchant.review_submit.label_phone')} value={merchantData?.phone} />

          {/* Shop Information */}
          <SectionTitle>{t('merchant.review_submit.section_shop')}</SectionTitle>
          <Row label={t('merchant.review_submit.label_shop_name')} value={shopData?.shopName} />
          <Row label={t('merchant.review_submit.label_business_type')} value={shopData?.businessType} />
          <Row label={t('merchant.review_submit.label_description')} value={shopData?.shortDescription} multiline />

          {/* Contact & Address */}
          <SectionTitle>{t('merchant.review_submit.section_contact')}</SectionTitle>
          <Row label={t('merchant.review_submit.label_contact_phone')} value={shopData?.contactPhone} />
          <Row label={t('merchant.review_submit.label_industrial_area')} value={shopData?.industrialAreaName} />
          <Row label={t('merchant.review_submit.label_brands')} value={shopData.brandNames} />
          <Row label={t('merchant.review_submit.label_address')} value={shopData?.fullAddress} />

          {/* Documents */}
          <SectionTitle>{t('merchant.review_submit.section_documents')}</SectionTitle>
          <Row label={t('merchant.review_submit.label_trade_license')} value={documents?.tradeLicense ? t('merchant.review_submit.attached') : t('merchant.review_submit.missing')} valueColor={documents?.tradeLicense ? "#0E7A43" : "#DC2626"} />
          <Row label={t('merchant.review_submit.label_owner_id')} value={documents?.nationalId ? t('merchant.review_submit.attached') : t('merchant.review_submit.missing')} valueColor={documents?.nationalId ? "#0E7A43" : "#DC2626"} />
          <Row label={t('merchant.review_submit.label_shop_photo')} value={documents?.shopFrontPhoto ? t('merchant.review_submit.attached') : t('merchant.review_submit.optional_doc')} valueColor={documents?.shopFrontPhoto ? "#0E7A43" : "#55625A"} />

          <View style={styles.infoWrapper}>
            <Text style={styles.infoTextPrimary}>{t('merchant.review_submit.info_review')}</Text>
            <Text style={styles.infoTextSecondary}>{t('merchant.review_submit.info_notify')}</Text>
          </View>

          <View style={{ height: 32 }} />
        </ScrollView>

        <View style={styles.bottomContainer}>
          <TouchableOpacity
            style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
            activeOpacity={0.9}
            onPress={handleSubmit}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.submitButtonText}>{t('merchant.review_submit.submit_button')}</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const SectionTitle = ({ children }) => (
  <Text style={styles.sectionTitle}>{children}</Text>
);

const Row = ({ label, value, valueColor = "#0D1210", multiline = false }) => (
  <View style={styles.rowWrapper}>
    <Text style={styles.rowLabel}>{label}</Text>
    <Text
      style={[styles.rowValue, { color: valueColor }]}
      numberOfLines={multiline ? 2 : 1}
    >
      {value || "-"}
    </Text>
  </View>
);

export default MerchantReviewSubmitScreen;

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  root: { flex: 1, backgroundColor: "#FFFFFF" },
  progressRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingTop: 6, paddingBottom: 4 },
  progressSegment: { flex: 1, height: 4, borderRadius: 2, backgroundColor: "#D9E2DC", marginRight: 4 },
  progressActive: { backgroundColor: "#DC2626" },
  scrollContent: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 40 },
  logoWrapper: { alignItems: "center", marginBottom: 18 },
  title: { fontSize: 18, fontWeight: "700", color: "#0D1210", textAlign: "center", marginBottom: 4 },
  subtitle: { fontSize: 13, color: "#55625A", textAlign: "center", marginBottom: 22 },
  sectionTitle: { fontSize: 14, fontWeight: "700", color: "#0D1210", marginTop: 10, marginBottom: 8 },
  rowWrapper: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  rowLabel: { fontSize: 13, color: "#0D1210", flex: 1.2 },
  rowValue: { fontSize: 13, color: "#0D1210", textAlign: "right", flex: 1 },
  infoWrapper: { marginTop: 40 },
  infoTextPrimary: { fontSize: 12, color: "#B91C1C", marginBottom: 4 },
  infoTextSecondary: { fontSize: 12, color: "#B91C1C" },
  bottomContainer: { paddingHorizontal: 16, paddingBottom: 24 },
  submitButton: { backgroundColor: "#0E7A43", borderRadius: 10, paddingVertical: 14, alignItems: "center" },
  submitButtonDisabled: { backgroundColor: "#7B8880" },
  submitButtonText: { fontSize: 14, fontWeight: "600", color: "#FFFFFF" },
});