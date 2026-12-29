// screens/Profile/components/ProfileCard.jsx
import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

// Calculate member duration
const getMemberDuration = (createdAt) => {
  if (!createdAt) return "New member";

  const created = new Date(createdAt);
  const now = new Date();
  const diffMs = now - created;
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays < 1) return "Joined today";
  if (diffDays < 30) return `${diffDays} day${diffDays > 1 ? "s" : ""}`;
  if (diffDays < 365) {
    const months = Math.floor(diffDays / 30);
    return `${months} month${months > 1 ? "s" : ""}`;
  }

  const years = Math.floor(diffDays / 365);
  return `${years} year${years > 1 ? "s" : ""}`;
};

const ProfileCard = ({ user, onPress }) => {
  const { t } = useTranslation();
  console.log(user,'user')
  const fullName = user?.fullName || "User";
  const lastName = user?.lastName || "";
  const displayName =fullName
  const memberDuration = getMemberDuration(user?.createdAt);
  const isVerified = user?.isEmailVerified;
  const avatar = user?.avatar; // If you add avatar support later
  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.8}
      onPress={onPress}
    >
      <View style={styles.row}>
        <View style={styles.avatarCircle}>
          {avatar ? (
            <Image source={{ uri: avatar }} style={styles.avatarImage} />
          ) : (
            <Text style={styles.avatarText}>
              {fullName.charAt(0).toUpperCase()}
            </Text>
          )}
        </View>

        <View style={styles.textWrapper}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>
              {displayName}
            </Text>
            {isVerified && (
              <Ionicons
                name="checkmark-circle"
                size={16}
                color="#1BC35E"
                style={styles.verifiedIcon}
              />
            )}
          </View>
          <Text style={styles.subtitle}>{t('profile.member_for', { duration: memberDuration })}</Text>
          {user?.email && (
            <Text style={styles.email} numberOfLines={1}>
              {user.email}
            </Text>
          )}
        </View>

        <Ionicons name="chevron-forward" size={20} color="#7B8880" />
      </View>
    </TouchableOpacity>
  );
};

export default ProfileCard;

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1.2,
    borderColor: "#D9E2DC",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    backgroundColor: "#0E7A43",
  },
  avatarImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  avatarText: {
    fontSize: 24,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  textWrapper: {
    flex: 1,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  name: {
    fontSize: 16,
    fontWeight: "600",
    color: "#0D1210",
  },
  verifiedIcon: {
    marginLeft: 6,
  },
  subtitle: {
    fontSize: 12,
    color: "#55625A",
    marginTop: 2,
  },
  email: {
    fontSize: 12,
    color: "#7B8880",
    marginTop: 2,
  },
});