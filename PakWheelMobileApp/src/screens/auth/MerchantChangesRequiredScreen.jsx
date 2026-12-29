
import React from "react";
import {
  
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import LogoHeader from "../../components/common/LogoHeader";
import { useTranslation } from 'react-i18next';


const MerchantChangesRequiredScreen = ({navigation}) => {
  const { t } = useTranslation();
  const handleReUpload = () => {
    navigation.navigate('MerchantUploadDocumentsScreen');
    console.log("Re-Upload Documents pressed");
  };

  const handleEditAllDetails = () => {
    console.log("Edit All Details pressed");
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.root}>
        {/* Top & center content */}
        <View>
          {/* Logo */}
          <View style={styles.logoWrapper}>
            <LogoHeader/>
          </View>

          <View style={styles.centerWrapper}>
            {/* Icon in soft square */}
            <View style={styles.iconWrapper}>
              <View style={styles.iconCircle}>
                <Ionicons name="close" size={26} color="#B91C1C" />
              </View>
            </View>

            {/* Pill */}
            <View style={styles.statusPill}>
              <Ionicons
                name="close"
                size={14}
                color="#0D1210"
                style={{ marginRight: 6 }}
              />
              <Text style={styles.statusText}>{t('merchant.changes_required.action_required')}</Text>
            </View>

            {/* Title & subtitle */}
            <Text style={styles.title}>{t('merchant.changes_required.title')}</Text>
            <Text style={styles.subtitle}>{t('merchant.changes_required.subtitle')}</Text>

            {/* Feedback card */}
            <View style={styles.feedbackCard}>
              <Text style={styles.feedbackTitle}>{t('merchant.changes_required.admin_feedback')}</Text>
              <Text style={styles.feedbackText}>
                Please upload a clearer image of your Trade License.
              </Text>
              <Text style={styles.feedbackText}>
                The document appears to be expired or illegible.
              </Text>
            </View>
          </View>
        </View>

        {/* Bottom buttons */}
        <View style={styles.bottomWrapper}>
          <TouchableOpacity
            style={styles.primaryButton}
            activeOpacity={0.9}
            onPress={handleReUpload}
          >
            <Text style={styles.primaryButtonText}>{t('merchant.changes_required.button')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            activeOpacity={0.85}
            onPress={handleEditAllDetails}
          >
            <Text style={styles.secondaryButtonText}>{t('merchant.changes_required.edit_all_details')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default MerchantChangesRequiredScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  root: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
    justifyContent: "space-between",
  },

  // Logo
  logoWrapper: {
    alignItems: "center",
    marginTop: 4,
  },
  logoMain: {
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: 2,
    color: "#0D1210",
  },
  logoSub: {
    fontSize: 10,
    letterSpacing: 2,
    color: "#3E4A43",
  },

  // Center block
  centerWrapper: {
    alignItems: "center",
    marginTop: 28,
  },
  iconWrapper: {
    width: 88,
    height: 88,
    borderRadius: 24,
    backgroundColor: "#F5F8F6",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 18,
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 2,
    borderColor: "#B91C1C",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#D9E2DC",
    paddingHorizontal: 18,
    paddingVertical: 6,
    backgroundColor: "#FFFFFF",
    marginBottom: 18,
  },
  statusText: {
    fontSize: 13,
    color: "#0D1210",
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0D1210",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 13,
    color: "#55625A",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 22,
  },

  // Feedback card
  feedbackCard: {
    width: "100%",
    borderRadius: 16,
    backgroundColor: "#F5F8F6",
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  feedbackTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0D1210",
    marginBottom: 6,
  },
  feedbackText: {
    fontSize: 13,
    color: "#3E4A43",
    lineHeight: 20,
  },

  // Bottom buttons
  bottomWrapper: {
    marginTop: 24,
  },
  primaryButton: {
    backgroundColor: "#0D1210",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    marginBottom: 10,
  },
  primaryButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  secondaryButton: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#0D1210",
    paddingVertical: 14,
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#0D1210",
  },
});