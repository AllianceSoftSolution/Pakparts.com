// src/screens/Profile/ProfileDetailScreen.jsx
import React, { useContext, useEffect, useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  StatusBar,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import useRefresh, { REFRESH_COLORS } from "../../../hooks/useRefresh";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { AuthContext } from "../../../context/AuthContext";
import { API_BASE_URL } from "../../../config/api";
import { useTranslation } from "react-i18next";

const ProfileDetailScreen = () => {
  const navigation = useNavigation();
  const { user, updateUser, logout } = useContext(AuthContext);
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);

  const fetchProfile = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem("authToken");
      if (!token) return;

      const response = await fetch(`${API_BASE_URL}/api/users/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const json = await response.json();

      if (response.ok) {
        await updateUser(json.data); // Update context with fresh data
      } else if (response.status === 401) {
        // Token expired
        await logout();
        navigation.reset({ index: 0, routes: [{ name: "Login" }] });
      } else {
        console.error("Failed to fetch profile:", json.message);
      }
    } catch (error) {
      console.error("Profile fetch error:", error);
    } finally {
      setLoading(false);
    }
  }, [updateUser, logout, navigation]);

  // Fetch when screen comes into focus (e.g., returning from Edit).
  // Via a ref: fetchProfile changes identity whenever the user object updates
  // (updateUser depends on user), which used to re-run this effect after every
  // fetch -> repeated /api/users/me calls while the screen was open.
  const fetchProfileRef = useRef(fetchProfile);
  fetchProfileRef.current = fetchProfile;
  useFocusEffect(
    useCallback(() => {
      fetchProfileRef.current();
    }, [])
  );

  const { refreshing, onRefresh } = useRefresh(() => fetchProfileRef.current());

  if (loading && !user) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#0E7A43" />
          <Text style={styles.loadingText}>{t('profile.loading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!user) return null;

  // Build display values
  const displayName = user.fullName || "Member";

  const avatarLetter = user.fullName
    ? user.fullName.charAt(0).toUpperCase()
    : "U";

  const country = user.location || "Location not set";

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.root}>
        {/* Header */}
        <View style={styles.headerContainer}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-back" size={20} color="#0D1210" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.editButton}
            activeOpacity={0.8}
            onPress={() => navigation.navigate("EditProfileScreen")}
          >
            <Text style={styles.editButtonText}>{t('profile.edit_button')}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.headerDivider} />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl {...REFRESH_COLORS} refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {/* Profile Card */}
          <View style={styles.card}>
            <View style={styles.avatarWrapper}>
              {user.avatar ? (
                <Image source={{ uri: user.avatar }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarText}>{avatarLetter}</Text>
                </View>
              )}
            </View>
            <Text style={styles.memberName}>{displayName}</Text>
            <Text style={styles.memberCountry}>{country}</Text>

            {user.isEmailVerified && (
              <View style={styles.verifiedBadge}>
                <Ionicons name="checkmark-circle" size={14} color="#1BC35E" />
                <Text style={styles.verifiedText}>{t('profile.verified')}</Text>
              </View>
            )}
          </View>

          {/* Personal Information */}
          <Text style={styles.sectionTitle}>{t('profile.personal_information')}</Text>

          <View style={styles.infoWrapper}>
            <InfoRow label={t('profile.first_name')} value={user.fullName || "-"} />
            <InfoRow label={t('profile.last_name')} value={user.lastName || "-"} />
            <InfoRow label={t('profile.email')} value={user.email || "-"} />
            <InfoRow label={t('profile.phone')} value={user.phone || "-"} />
            <InfoRow label={t('profile.location')} value={user.location || "-"} />
          </View>

          {/* Account Information */}
          <Text style={styles.sectionTitle}>{t('profile.account_information')}</Text>

          <View style={styles.infoWrapper}>
            <InfoRow
              label={t('profile.member_since')}
              value={
                user.createdAt
                  ? new Date(user.createdAt).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })
                  : t('profile.never')
              }
            />
            <InfoRow
              label={t('profile.last_login')}
              value={
                user.lastLoginAt
                  ? new Date(user.lastLoginAt).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "Never"
              }
            />
            <InfoRow
              label={t('profile.account_status')}
              value={
                <View style={styles.statusBadge}>
                  <View
                    style={[
                      styles.statusDot,
                      {
                        backgroundColor:
                          user.status === "active" ? "#1BC35E" : "#F59E0B",
                      },
                    ]}
                  />
                  <Text style={styles.statusText}>
                    {user.status
                      ? user.status.charAt(0).toUpperCase() + user.status.slice(1)
                      : "Unknown"}
                  </Text>
                </View>
              }
            />
          </View>

          <View style={{ height: 40 }} />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

const InfoRow = ({ label, value }) => (
  <View style={styles.infoRow}>
    <Text style={styles.infoLabel}>{label}</Text>
    {typeof value === "string" ? (
      <Text style={styles.infoValue}>{value}</Text>
    ) : (
      value
    )}
  </View>
);

export default ProfileDetailScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  root: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: "#55625A",
  },
  headerContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 10,
    justifyContent: "space-between",
  },
  backButton: {
    paddingVertical: 4,
    paddingRight: 10,
  },
  editButton: {
    paddingHorizontal: 18,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#eff4ffff",
    backgroundColor: "#f6f6f6ff",
  },
  editButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#0D1210",
  },
  headerDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#D9E2DC",
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: "#f1f1f1ff",
    borderRadius: 24,
    paddingVertical: 24,
    paddingHorizontal: 16,
    alignItems: "center",
    marginBottom: 28,
  },
  avatarWrapper: {
    width: 96,
    height: 96,
    borderRadius: 48,
    overflow: "hidden",
    marginBottom: 18,
  },
  avatar: {
    width: "100%",
    height: "100%",
  },
  avatarPlaceholder: {
    width: "100%",
    height: "100%",
    backgroundColor: "#0E7A43",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: 36,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  memberName: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0D1210",
    marginBottom: 4,
  },
  memberCountry: {
    fontSize: 13,
    color: "#7B8880",
  },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: "#ECFDF5",
    borderRadius: 12,
  },
  verifiedText: {
    fontSize: 12,
    color: "#1BC35E",
    marginLeft: 4,
    fontWeight: "500",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0D1210",
    marginBottom: 18,
  },
  infoWrapper: {},
  infoRow: {
    flexDirection: "row",
    marginBottom: 20,
    alignItems: "center",
  },
  infoLabel: {
    width: 120,
    fontSize: 13,
    fontWeight: "600",
    color: "#0D1210",
  },
  infoValue: {
    flex: 1,
    fontSize: 13,
    color: "#55625A",
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 13,
    color: "#55625A",
  },
});