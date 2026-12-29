import React from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
} from "react-native";
import { SafeAreaView } from 'react-native-safe-area-context';
import LogoHeader from "../../components/common/LogoHeader";
import { useTranslation } from 'react-i18next';

const MerchantOnboardingScreen = ({navigation}) => {
  const { t } = useTranslation();
  const handleStartRegistration = () => {
    // Navigate to merchant registration flow
    console.log("Start Registration pressed");
    navigation.navigate('MerchantCreateAccountScreen');
  };

  const handleBackToUserApp = () => {
    // Navigate back to user side of the app
    navigation.goBack()
    console.log("Back To User App pressed");
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.root}>
        {/* Top logo */}
        <View style={styles.logoWrapper}>
        <LogoHeader  />
        </View>

        {/* Middle content */}
        <View style={styles.centerContent}>
          <Image
            source={require("../../../assets/icon.png")}
            style={styles.appIcon}
            resizeMode="contain"
          />

          <Text style={styles.title}>{t('merchant.onboarding.title')}</Text>

          <Text style={styles.subtitle}>{t('merchant.onboarding.subtitle')}</Text>
        </View>

        {/* Bottom buttons */}
        <View style={styles.bottomContainer}>
          <TouchableOpacity
            style={styles.primaryButton}
            activeOpacity={0.9}
            onPress={handleStartRegistration}
          >
            <Text style={styles.primaryButtonText}>{t('merchant.onboarding.start_registration')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            activeOpacity={0.85}
            onPress={handleBackToUserApp}
          >
            <Text style={styles.secondaryButtonText}>{t('merchant.onboarding.back_to_user_app')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default MerchantOnboardingScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  root: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  // Logo
  logoWrapper: {
    alignItems: "center",
    marginTop: 24,
  },


  // Center content
  centerContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-start",
  },
  appIcon: {
    width: 140,
    height: 150,
    borderRadius: 28,
    marginBottom: 40,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0D1210", // deep navy like Figma
    textAlign: "center",
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 13,
    color: "#55625A",
    textAlign: "center",
    lineHeight: 20,
  },

  // Bottom buttons
  bottomContainer: {
    paddingHorizontal: 16,
    paddingBottom: 26,
  },
  primaryButton: {
    backgroundColor: "#0E7A43",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    marginBottom: 10,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
  secondaryButton: {
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#0D1210",
  },
  secondaryButtonText: {
    color: "#0D1210",
    fontSize: 14,
    fontWeight: "600",
  },
});