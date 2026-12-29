// src/screens/Shop/ShopReviewScreen.jsx
import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { API_BASE_URL } from "../../../config/api"; 
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useTranslation } from "react-i18next";

import { markShopReviewed } from "../../../services/reviewReminderService";
export default function ShopReviewScreen({ navigation, route }) {
  const { t } = useTranslation();
  const { shopId, shopName } = route.params || {};

  const [sentiment, setSentiment] = useState(null); // 'up' | 'down'
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!sentiment) return;
    
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem("authToken");
      if (!token) {
        Alert.alert(t("shop_review.login_required_title"), t("shop_review.login_required_message"), [
            { text: t("shop_review.login"), onPress: () => navigation.navigate("Login") },
            { text: t("common.cancel"), style: "cancel" }
        ]);
        setLoading(false);
        return;
      }

      // ✅ Prepare payload matches our new backend logic
      const payload = {
        shopId: shopId,
        sentiment: sentiment, // 'up' or 'down'
        reason: reason,       // Text reason if 'down'
        // You can also send 'reviewDetail' instead of 'reason' if you prefer
      };

      const res = await fetch(`${API_BASE_URL}/api/reviews`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      const json = await res.json();

      // Reviewed now (or already reviewed before): stop any pending review reminder.
      if (res.ok || /already reviewed/i.test(json?.message || "")) markShopReviewed(shopId);

      if (res.ok) {
        Alert.alert(t("shop_review.thank_you_title"), t("shop_review.feedback_submitted"), [
          { text: t("common.ok"), onPress: () => navigation.navigate("Home") }
        ]);
      } else {
        // Handle "Already reviewed" specifically
        Alert.alert(t("common.notice"), json.message || t("shop_review.submit_failed"));
      }

    } catch (error) {
      console.error(error);
      Alert.alert(t("common.error"), t("shop_review.network_error"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="chevron-back" size={24} color="#0D1210" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t("shop_detail.write_review")}</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.shopLabel}>{t("shop_review.reviewing_shop")}</Text>
          <Text style={styles.shopName}>{shopName || t("shop_review.shop_fallback")}</Text>

          {/* Sentiment Selection */}
          <View style={styles.sentimentContainer}>
            <TouchableOpacity
              onPress={() => setSentiment("up")}
              style={[
                styles.sentimentBtn,
                sentiment === "up" && styles.sentimentBtnUpActive,
              ]}
            >
              <Ionicons
                name={sentiment === "up" ? "thumbs-up" : "thumbs-up-outline"}
                size={40}
                color={sentiment === "up" ? "#FFFFFF" : "#0E7A43"}
              />
              <Text style={[styles.sentimentText, sentiment === "up" && styles.textWhite]}>
                {t("shop_review.good")}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setSentiment("down")}
              style={[
                styles.sentimentBtn,
                sentiment === "down" && styles.sentimentBtnDownActive,
              ]}
            >
              <Ionicons
                name={sentiment === "down" ? "thumbs-down" : "thumbs-down-outline"}
                size={40}
                color={sentiment === "down" ? "#FFFFFF" : "#DC2626"}
              />
              <Text style={[styles.sentimentText, sentiment === "down" && styles.textWhite]}>
                {t("shop_review.bad")}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Conditional Reason Input */}
          {sentiment === "down" && (
            <View style={styles.reasonContainer}>
              <Text style={styles.reasonLabel}>{t("shop_review.what_issue")}</Text>
              <TextInput
                style={styles.textInput}
                placeholder={t("shop_review.reason_placeholder")}
                multiline
                numberOfLines={4}
                value={reason}
                onChangeText={setReason}
                textAlignVertical="top"
              />
            </View>
          )}

          <TouchableOpacity
            style={[styles.submitBtn, !sentiment && styles.submitBtnDisabled]}
            onPress={handleSubmit}
            disabled={!sentiment || loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.submitBtnText}>{t("shop_review.submit_feedback")}</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#EFF4F1",
  },
  headerTitle: { fontSize: 18, fontWeight: "700", color: "#0D1210" },
  content: { padding: 24, alignItems: "center" },
  shopLabel: { fontSize: 14, color: "#55625A" },
  shopName: { fontSize: 22, fontWeight: "800", color: "#0D1210", marginTop: 4, textAlign: "center" },
  sentimentContainer: {
    flexDirection: "row",
    gap: 20,
    marginTop: 40,
    width: "100%",
    justifyContent: "center",
  },
  sentimentBtn: {
    width: 130,
    height: 130,
    borderRadius: 24,
    backgroundColor: "#F5F8F6",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "transparent",
  },
  sentimentBtnUpActive: { backgroundColor: "#0E7A43", borderColor: "#0E7A43" },
  sentimentBtnDownActive: { backgroundColor: "#DC2626", borderColor: "#DC2626" },
  sentimentText: { marginTop: 8, fontWeight: "700", fontSize: 16, color: "#3E4A43" },
  textWhite: { color: "#FFFFFF" },
  reasonContainer: { width: "100%", marginTop: 30 },
  reasonLabel: { fontSize: 14, fontWeight: "600", color: "#0D1210", marginBottom: 8 },
  textInput: {
    width: "100%",
    backgroundColor: "#EFF4F1",
    borderRadius: 12,
    padding: 16,
    height: 120,
    fontSize: 15,
    color: "#0D1210",
  },
  submitBtn: {
    marginTop: 40,
    backgroundColor: "#0D1210",
    width: "100%",
    height: 56,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  submitBtnDisabled: { backgroundColor: "#7B8880" },
  submitBtnText: { color: "#FFF", fontSize: 16, fontWeight: "700" },
});