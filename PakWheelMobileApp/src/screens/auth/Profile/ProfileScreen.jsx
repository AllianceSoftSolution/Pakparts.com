// screens/Profile/ProfileScreen.jsx
import React, { useState, useContext, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  RefreshControl,
  Linking,
} from "react-native";
// ✅ Import used for edge handling
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import ProfileCard from "./components/ProfileCard.jsx";
import ProfileOptionItem from "./components/ProfileOptionItem.jsx";
import BottomTab from "../Home/components/BottomTab.jsx";
import LogoHeader from "../../../components/common/LogoHeader.jsx";
import GuestCard from "./components/GuestCard.jsx";
import ProfileHeader from "./components/ProfileHeader.jsx";
import { AuthContext } from "../../../context/AuthContext";
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../../context/LanguageContext';

const ProfileScreen = ({ navigation }) => {
  const [locationEnabled, setLocationEnabled] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const { user, logout, refreshUser, isAuthenticated } = useContext(AuthContext);
  const { t } = useTranslation();
  const { language, changeLanguage } = useLanguage();

  // Refresh user data when screen is focused
  useFocusEffect(
    useCallback(() => {
      if (isAuthenticated) {
        refreshUser();
      }
    }, [isAuthenticated, refreshUser])
  );

  // Pull to refresh
  const handleRefresh = useCallback(async () => {
    if (isAuthenticated) {
      setRefreshing(true);
      await refreshUser();
      setRefreshing(false);
    }
  }, [isAuthenticated, refreshUser]);

  const handleSignIn = () => {
    navigation.navigate("Login");
  };

  // ✅ Proper logout with confirmation
  const handleLogout = () => {
    Alert.alert(
      t('profile.logout_confirm_title'),
      t('profile.logout_confirm_message'),
      [
        {
          text: t('profile.logout_cancel'),
          style: "cancel",
        },
        {
          text: t('profile.logout_confirm'),
          style: "destructive",
          onPress: async () => {
            await logout();
            navigation.reset({
              index: 0,
              routes: [{ name: "Home" }],
            });
          },
        },
      ]
    );
  };

  const handleManageProfile = () => {
    if (isAuthenticated) {
      navigation.navigate("ProfileDetailScreen");
    } else {
      navigation.navigate("Login");
    }
  };

  const handleNotification = () => {
    navigation.navigate("NotificationScreen");
  };

  return (
    // ✅ Change: Use edges to prevent SafeAreaView from adding padding to the bottom.
    // This allows the BottomTab component to handle the spacing dynamically for 
    // Android navigation bars and iOS Home Indicators.
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={styles.container}>
        <LogoHeader />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={["#0E7A43"]}
              tintColor="#0E7A43"
            />
          }
        >
          <ProfileHeader navigation={navigation} filterIcon={false} />

          {isAuthenticated ? (
            <ProfileCard user={user} onPress={handleManageProfile} />
          ) : (
            <GuestCard onSignInPress={handleSignIn} />
          )}

          <View style={styles.optionsWrapper}>
            {isAuthenticated && (
              <ProfileOptionItem
                iconName="user"
                label={t('profile.manage_profile')}
                onPress={handleManageProfile}
              />
            )}

            <ProfileOptionItem
              iconName="bell"
              label={t('profile.notification')}
              onPress={handleNotification}
            />

            <ProfileOptionItem
              iconName="sun"
              label={t('profile.location_preferences')}
              switchValue={locationEnabled}
              onToggleSwitch={() => setLocationEnabled((prev) => !prev)}
            />

            <ProfileOptionItem
              iconName="globe"
              label={t('profile.language')}
              rightLabel={language === 'ar' ? 'العربية' : 'English'}
              onPress={() =>
                Alert.alert(
                  t('language.select'),
                  '',
                  [
                    { text: t('language.english'), onPress: () => changeLanguage('en') },
                    { text: t('language.arabic'), onPress: () => changeLanguage('ar') },
                    { text: t('common.cancel'), style: 'cancel' },
                  ]
                )
              }
            />

            {isAuthenticated && (
              <ProfileOptionItem
                iconName="logout"
                label={t('profile.logout')}
                isLast
                onPress={handleLogout}
              />
            )}
          </View>

          <Text
            style={[styles.creditText, { textDecorationLine: 'underline' }]}
            onPress={() => Linking.openURL('https://alliancesoftwaresolutions.com/')}
          >
            {t('common.developed_by')}
          </Text>
        </ScrollView>

        {/* ✅ This component now sits perfectly above the system navigation */}
        <BottomTab navigation={navigation} />
      </View>
    </SafeAreaView>
  );
};

export default ProfileScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  scrollContent: {
    paddingHorizontal: 16,
    // ✅ Increased padding to ensure the last list items 
    // are fully visible above the floating BottomTab
    paddingBottom: 160, 
  },
  optionsWrapper: {
    marginTop: 16,
  },
  creditText: {
    fontSize: 11,
    color: "#7B8880",
    textAlign: "center",
    marginTop: 20,
    letterSpacing: 0.3,
  },
});