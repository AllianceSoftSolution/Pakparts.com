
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

const MerchantApprovedScreen = ({navigation}) => {
  const { t } = useTranslation();
  const handleGoToApplication = () => {
    console.log("Go To Application pressed");
    // navigation.navigate('MerchantChangesRequiredScreen');
    navigation.navigate('MerchantShopsScreen');
    
    // navigate to main merchant app here
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.root}>
        {/* Top content: logo + center block */}
        <View>
          {/* Logo */}
          <View style={styles.logoWrapper}>
            <LogoHeader/>
          </View>

          {/* Center block */}
          <View style={styles.centerWrapper}>
            {/* Icon in rounded square */}
            <View style={styles.iconWrapper}>
              <Ionicons name="checkmark-circle" size={38} color="#0E7A43" />
            </View>

            {/* Approved pill */}
            <View style={styles.statusPill}>
              <Text style={styles.statusText}>{t('merchant.approved.status')}</Text>
            </View>

            {/* Heading & text */}
            <Text style={styles.title}>{t('merchant.approved.title')}</Text>

            <Text style={styles.subtitle}>{t('merchant.approved.subtitle')}</Text>
          </View>
        </View>

        {/* Bottom button */}
        <View style={styles.bottomWrapper}>
          <TouchableOpacity
            style={styles.primaryButton}
            activeOpacity={0.9}
            onPress={handleGoToApplication}
          >
            <Text style={styles.primaryButtonText}>{t('merchant.approved.button')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default MerchantApprovedScreen;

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

  // Center area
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
  statusPill: {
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
  },

  // Bottom button
  bottomWrapper: {
    marginTop: 24,
  },
  primaryButton: {
    backgroundColor: "#0D1210",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
  },
  primaryButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },
});