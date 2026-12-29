import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons, Feather, MaterialIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

const InfoSection = ({ info }) => {
  const { t } = useTranslation();
  return (
    <View style={styles.section}>
      <Text style={styles.title}>{t('shop_detail.information')}</Text>

      <View style={styles.list}>
        <InfoRow
          icon={<Ionicons name="location-outline" size={18} color="#0D1210" />}
          label={t('shop_detail.location')}
          value={info.location}
        />
        <InfoRow
          icon={<Feather name="phone" size={18} color="#0D1210" />}
          label={t('shop_detail.phone')}
          value={info.phone}
        />
        <InfoRow
          icon={<MaterialIcons name="access-time" size={18} color="#0D1210" />}
          label={t('shop_detail.opening_hours')}
          value={info.openingHours}
        />
      </View>

      <View style={styles.divider} />
    </View>
  );
};

const InfoRow = ({ icon, label, value }) => (
  <View style={styles.row}>
    <View style={styles.iconWrapper}>{icon}</View>
    <View style={styles.textWrapper}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  </View>
);

export default InfoSection;

const styles = StyleSheet.create({
  section: {
    marginTop: 20,
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    color: "#0D1210",
    marginBottom: 12,
  },
  list: {
    marginTop: 4,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  iconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 5,
    backgroundColor: "#EFF4F1",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  textWrapper: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    color: "#55625A",
    marginBottom: 2,
  },
  value: {
    fontSize: 14,
    color: "#0D1210",
    fontWeight: "600", // bold values
  },
  divider: {
    height: 1,
    backgroundColor: "#D9E2DC",
    marginTop: 16,
  },
});