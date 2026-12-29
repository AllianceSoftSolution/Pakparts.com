import React, { useContext } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Linking,
  Platform,
} from "react-native";
import { FontAwesome5, Ionicons } from "@expo/vector-icons";
import { scheduleReviewReminder } from "../../../../services/reviewReminderService";
import { AuthContext } from "../../../../context/AuthContext";
import { API_BASE_URL as BASE_URL } from "../../../../config/api";
import { useTranslation } from "react-i18next";

const BottomActions = ({ phone, coordinates, shopName, shopId }) => {
  const { t } = useTranslation();
  const { user } = useContext(AuthContext);
  const API_BASE_URL = BASE_URL || "http://localhost:8001";

  // ✅ Track button clicks (only for customers/guests)
  const trackButtonClick = async (buttonType) => {
    try {
      // Only track if user is NOT a merchant (customers/guests only)
      if (user?.role === "merchant") {
        return; // Don't track for merchants
      }

      const response = await fetch(
        `${API_BASE_URL}/api/shops/${shopId}/analytics/track`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            buttonType, // "call" or "directions"
          }),
        }
      );

      if (!response.ok) {
        console.warn("Failed to track button click");
      }
    } catch (err) {
      console.warn("Error tracking button click:", err.message);
      // Don't block user action even if tracking fails
    }
  };

  const handleCall = async () => {
    if (!phone) return;
    
    // ✅ Track the click
    await trackButtonClick("call");
    
    const normalized = phone.replace(/\s+/g, "");
    Linking.openURL(`tel:${normalized}`);
  };

  const handleDirections = async () => {
    if (!coordinates) return;

    // ✅ Track the click BEFORE opening maps
    await trackButtonClick("directions");

    const { latitude, longitude } = coordinates;

    // Open Maps first — directions must never depend on notification permission.
    const url = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
    Linking.openURL(url);

    // One "How was your visit?" reminder per shop (deduped, skipped if already
    // reviewed, customers only). See services/reviewReminderService.js.
    scheduleReviewReminder({ user, shopId, shopName });
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.callButton} onPress={handleCall}>
        <FontAwesome5 name="phone-alt" size={16} color="#FFFFFF" />
        <Text style={styles.callText}>{t('shop_detail.call')}</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.directionsButton}
        onPress={handleDirections}
      >
        <Ionicons name="navigate" size={18} color="#FFFFFF" />
        <Text style={styles.directionsText}>{t('shop_detail.directions')}</Text>
      </TouchableOpacity>
    </View>
  );
};

export default BottomActions;
const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: Platform.OS === "ios" ? 24 : 12,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  callButton: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "#0E7A43",
    borderRadius: 10,
    paddingVertical: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  callText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
    marginLeft: 8,
  },
  directionsButton: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "#0D1210",
    borderRadius: 10,
    paddingVertical: 12,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },
  directionsText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
    marginLeft: 8,
  },
});