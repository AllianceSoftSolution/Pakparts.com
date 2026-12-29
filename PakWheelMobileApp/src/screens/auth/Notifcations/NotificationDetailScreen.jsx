import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { SafeAreaView } from 'react-native-safe-area-context';
import { markNotificationsRead } from '../../../services/notificationStateService';

const NotificationDetailScreen = () => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const route = useRoute();

  // You can pass data via route.params; here we provide defaults
  const notification =
    route.params?.notification ||
    {
      title: route.params?.title || "New Security Update! 🔔",
      body1: route.params?.body || "New enhanced account protection.",
      body2: "",
      time: route.params?.time || "",
      id: route.params?.notificationId || route.params?.id,
    };

  // Opening a notification (from the list or a push tap) marks it read for this user.
  const notificationId = notification?.id || route.params?.notificationId || route.params?.id;
  useEffect(() => {
    if (notificationId) markNotificationsRead([notificationId]).catch(() => {});
  }, [notificationId]);

  // const handleDelete = () => {
  //   // delete logic here
  //   console.log("Delete notification");
  //   navigation.goBack();
  // };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.root}>
        {/* Header row with back + delete pill */}
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <Ionicons name="chevron-back" size={20} color="#0D1210" />
          </TouchableOpacity>     
        </View>

        {/* Title */}
        <View style={styles.headerRow}>
        <Text style={styles.screenTitle}>{t('notification.detail_title')}</Text>
         {/* <TouchableOpacity
            style={styles.deletePill}
            onPress={handleDelete}
            activeOpacity={0.8}
          >
            <Ionicons name="trash-outline" size={18} color="#0D1210" />
          </TouchableOpacity> */}
        </View>

        <View style={styles.headerDivider} />

        {/* Content */}
        <View style={styles.contentWrapper}>
          <Text style={styles.notificationTitle}>{notification.title || notification?.title}</Text>

          <Text style={styles.notificationBody}>{notification.body1 || notification?.body}</Text>
          <Text style={styles.notificationBody}>{notification.body2}</Text>

          <Text style={styles.notificationTime}>{notification.time}</Text>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default NotificationDetailScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  root: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  // Header
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 4,
    
  },
  backButton: {
    paddingVertical: 4,
    paddingRight: 10,
  },
  deletePill: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#EFF4F1",
    justifyContent: "center",
    alignItems: "center",
  },

  screenTitle: {
    fontSize: 24,
    fontWeight: "600",
    color: "#0D1210",
    paddingHorizontal: 16,
    marginTop: 18,
    marginBottom: 10,
  },
  headerDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#D9E2DC",
    marginBottom: 30,
  },

  // Content
  contentWrapper: {
    paddingHorizontal: 16,
    paddingTop: 18,
  },
  notificationTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0D1210",
    marginBottom: 12,
  },
  notificationBody: {
    fontSize: 13,
    color: "#3E4A43",
    lineHeight: 20,
  },
  notificationTime: {
    fontSize: 11,
    color: "#7B8880",
    marginTop: 14,
  },
});