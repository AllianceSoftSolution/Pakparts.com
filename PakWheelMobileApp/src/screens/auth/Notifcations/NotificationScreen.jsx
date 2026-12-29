import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_BASE_URL as BASE_URL } from "../../../config/api";
import { refreshNotificationBadge } from '../../../services/notificationBadgeService';
import {
  getLocalReadIds,
  getLocalDeletedIds,
  markNotificationsRead,
  markAllNotificationsRead,
  deleteNotificationsForMe,
} from '../../../services/notificationStateService';
import { useTranslation } from 'react-i18next';

const API_BASE_URL = BASE_URL

// ============================================
// DATE HELPERS
// ============================================

const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const sectionLabel = (key, t, locale) => {
  const now = new Date();
  const today = dayKey(now);
  const y = new Date(now); y.setDate(now.getDate() - 1);
  if (key === today) return { label: t("notification.today"), isToday: true };
  if (key === dayKey(y)) return { label: t("notification.yesterday"), isToday: false };
  const [yy, mm, dd] = key.split("-").map(Number);
  return { label: new Date(yy, mm - 1, dd).toLocaleDateString(locale, { month: "long", day: "numeric", year: "numeric" }), isToday: false };
};

const formatTime = (dateString, locale) =>
  new Date(dateString).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", hour12: true });

// Group by calendar day (newest first); labels are localized.
const groupNotificationsByDate = (notifications, t, locale) => {
  const groups = new Map();
  notifications.forEach((n) => {
    const key = dayKey(new Date(n.createdAt));
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ ...n, time: formatTime(n.createdAt, locale) });
  });
  return [...groups.entries()]
    .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
    .map(([key, items]) => ({ key, ...sectionLabel(key, t, locale), items }));
};

// ============================================
// MAIN COMPONENT
// ============================================

const NotificationScreen = () => {
  const navigation = useNavigation();
  const { t, i18n } = useTranslation();
  const locale = i18n.language === "ar" ? "ar" : "en-US";

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  // Local read/deleted state (also synced per user to the backend when logged in)
  const [readIds, setReadIds] = useState([]);
  const [deletedIds, setDeletedIds] = useState([]);

  // Selection mode (bulk actions)
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState(() => new Set());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.all([getLocalReadIds(), getLocalDeletedIds()]).then(([r, d]) => {
      if (!alive) return;
      setReadIds(r);
      setDeletedIds(d);
    });
    return () => { alive = false; };
  }, []);

  // Clear app icon badge when this screen is focused
  useFocusEffect(
    useCallback(() => {
      refreshNotificationBadge();
    }, [])
  );

  // Fetch notifications from API
  const fetchNotifications = useCallback(
    async (pageNum = 1, isRefresh = false) => {
      try {
        if (isRefresh) {
          setRefreshing(true);
        } else if (pageNum === 1) {
          setLoading(true);
        }
        setError("");

        const token = await AsyncStorage.getItem("authToken").catch(() => null);
        const headers = {};
        if (token) headers["Authorization"] = `Bearer ${token}`;

        const res = await fetch(
          `${API_BASE_URL}/api/notifications?page=${pageNum}&limit=20`,
          { headers }
        );
        const json = await res.json();
        if (!res.ok) throw new Error(json?.message || "Failed to load notifications.");

        const newNotifications = json?.data || [];
        const meta = json?.meta || {};

        if (pageNum === 1 || isRefresh) {
          setNotifications(newNotifications);
        } else {
          setNotifications((prev) => {
            const seen = new Set(prev.map((n) => String(n.id)));
            return [...prev, ...newNotifications.filter((n) => !seen.has(String(n.id)))];
          });
        }

        refreshNotificationBadge();
        setHasMore(pageNum < (meta.totalPages || 1));
        setPage(pageNum);
      } catch (e) {
        console.error("Fetch notifications error:", e);
        setError(e.message || "Failed to load notifications.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchNotifications(1);
  }, [fetchNotifications]);

  const handleRefresh = useCallback(() => {
    fetchNotifications(1, true);
  }, [fetchNotifications]);

  const handleLoadMore = useCallback(() => {
    if (hasMore && !loading && !refreshing) fetchNotifications(page + 1);
  }, [hasMore, loading, refreshing, page, fetchNotifications]);

  // Visible list: drop deleted, compute unread (local OR server per-user state)
  const processedNotifications = useMemo(() => {
    const readSet = new Set(readIds.map(String));
    const delSet = new Set(deletedIds.map(String));
    return notifications
      .filter((n) => !delSet.has(String(n.id)))
      .map((n) => ({ ...n, unread: n.isRead !== true && !readSet.has(String(n.id)) }));
  }, [notifications, readIds, deletedIds]);

  const groupedNotifications = useMemo(
    () => groupNotificationsByDate(processedNotifications, t, locale),
    [processedNotifications, t, locale]
  );
  const unreadCount = processedNotifications.filter((n) => n.unread).length;
  const visibleIds = processedNotifications.map((n) => String(n.id));
  const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selected.has(id));

  // ---------- selection ----------
  const exitSelection = useCallback(() => {
    setSelecting(false);
    setSelected(new Set());
  }, []);

  const toggleSelected = useCallback((id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      const k = String(id);
      if (next.has(k)) next.delete(k); else next.add(k);
      return next;
    });
  }, []);

  const startSelection = useCallback((id) => {
    setSelecting(true);
    setSelected(new Set(id ? [String(id)] : []));
  }, []);

  const toggleSelectAll = useCallback(() => {
    setSelected(allSelected ? new Set() : new Set(visibleIds));
  }, [allSelected, visibleIds]);

  // Drop selections that are no longer visible (e.g. after refresh/delete)
  useEffect(() => {
    if (!selected.size) return;
    const vis = new Set(visibleIds);
    if ([...selected].some((id) => !vis.has(id))) setSelected(new Set([...selected].filter((id) => vis.has(id))));
  }, [visibleIds, selected]);

  // ---------- actions ----------
  const runAction = useCallback(async (fn) => {
    if (busy) return;
    setBusy(true);
    try {
      const { synced } = await fn();
      if (!synced) Alert.alert(t("common.error"), t("notification.action_failed"));
    } catch {
      Alert.alert(t("common.error"), t("notification.action_failed"));
    } finally {
      setBusy(false);
    }
  }, [busy, t]);

  const markSelectedRead = useCallback(() => {
    const ids = [...selected];
    if (!ids.length) return;
    runAction(async () => {
      const r = await markNotificationsRead(ids);
      setReadIds(r.readIds);
      exitSelection();
      return r;
    });
  }, [selected, runAction, exitSelection]);

  const markAllRead = useCallback(() => {
    runAction(async () => {
      const r = await markAllNotificationsRead(notifications.map((n) => String(n.id)));
      setReadIds(r.readIds);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      exitSelection();
      return r;
    });
  }, [notifications, runAction, exitSelection]);

  const confirmDelete = useCallback((ids, single = false) => {
    if (!ids.length) return;
    Alert.alert(
      single ? t("notification.delete_one_title") : t("notification.delete_title"),
      single ? t("notification.delete_single_confirm") : t("notification.delete_confirm", { count: ids.length }),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("notification.delete"),
          style: "destructive",
          onPress: () =>
            runAction(async () => {
              const r = await deleteNotificationsForMe(ids);
              setDeletedIds(r.deletedIds);
              exitSelection();
              return r;
            }),
        },
      ]
    );
  }, [t, runAction, exitSelection]);

  // ---------- item press ----------
  const handleNotificationPress = useCallback(
    (notification) => {
      if (selecting) {
        toggleSelected(notification.id);
        return;
      }
      if (notification.unread) {
        markNotificationsRead([notification.id]).then((r) => setReadIds(r.readIds)).catch(() => {});
      }
      navigation.navigate("NotificationDetailScreen", {
        notification: { ...notification, unread: false },
      });
    },
    [selecting, toggleSelected, navigation]
  );

  // Render loading state
  if (loading && notifications.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.root}>
          <Header navigation={navigation} />
          <View style={styles.centerContent}>
            <ActivityIndicator size="large" color="#0E7A43" />
            <Text style={styles.loadingText}>{t('notification.loading')}</Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // Render error state
  if (error && notifications.length === 0) {
    const isLoginError =
      error.toLowerCase().includes("login") ||
      error.toLowerCase().includes("authentication");

    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.root}>
          <Header navigation={navigation} />
          <View style={styles.centerContent}>
            <Ionicons
              name={isLoginError ? "log-in-outline" : "notifications-off-outline"}
              size={48}
              color="#7B8880"
            />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => {
                if (isLoginError) navigation.navigate("Login");
                else fetchNotifications(1);
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.retryButtonText}>
                {isLoginError ? t('notification.login_now') : t('notification.try_again')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // Render empty state
  if (!loading && processedNotifications.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.root}>
          <Header navigation={navigation} />
          <View style={styles.centerContent}>
            <Image
              source={require('../../../../assets/images/NotificationPermissionImage.png')}
              style={styles.ownerAvatar}
            />
            <Text style={styles.emptyText}>{t('notification.no_notifications')}</Text>
            <Text style={styles.emptySubText}>
              {t('notification.no_notifications_subtitle')}
            </Text>
            <TouchableOpacity
              style={[styles.retryButton, { backgroundColor: "#EFF4F1" }]}
              onPress={() => fetchNotifications(1)}
              activeOpacity={0.7}
            >
              <Text style={[styles.retryButtonText, { color: "#29342E" }]}>
                {t('notification.refresh')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const selCount = selected.size;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.root}>
        <Header
          navigation={navigation}
          right={
            selecting ? (
              <TouchableOpacity onPress={exitSelection} style={styles.headerAction} disabled={busy} accessibilityRole="button">
                <Text style={styles.headerActionText}>{t("notification.cancel_selection")}</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={() => startSelection()} style={styles.headerAction} accessibilityRole="button">
                <Ionicons name="checkmark-circle-outline" size={18} color="#0D1210" />
                <Text style={styles.headerActionText}>{t("notification.select")}</Text>
              </TouchableOpacity>
            )
          }
        />

        {/* Toolbar: selection info / mark all */}
        <View style={styles.toolbar}>
          {selecting ? (
            <>
              <Text style={styles.toolbarText}>{t("notification.selected_count", { count: selCount })}</Text>
              <TouchableOpacity onPress={toggleSelectAll} disabled={busy} style={styles.toolbarBtn} accessibilityRole="button">
                <Ionicons name={allSelected ? "remove-circle-outline" : "checkmark-done-outline"} size={16} color="#0E7A43" />
                <Text style={styles.toolbarBtnText}>{allSelected ? t("notification.deselect_all") : t("notification.select_all")}</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={styles.toolbarHint} numberOfLines={1}>{t("notification.long_press_hint")}</Text>
              {unreadCount > 0 && (
                <TouchableOpacity onPress={markAllRead} disabled={busy} style={styles.toolbarBtn} accessibilityRole="button">
                  <Ionicons name="checkmark-done-outline" size={16} color="#0E7A43" />
                  <Text style={styles.toolbarBtnText}>{t("notification.mark_all_read")}</Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              enabled={!selecting}
              colors={["#0E7A43"]}
              tintColor="#0E7A43"
            />
          }
        >
          {groupedNotifications.map((group, index) => (
            <View key={group.key}>
              <SectionHeader
                label={group.label}
                muted={!group.isToday}
                style={index > 0 ? { marginTop: 12 } : undefined}
              />

              {group.items.map((item) => (
                <NotificationItem
                  key={item.id}
                  notification={item}
                  selecting={selecting}
                  checked={selected.has(String(item.id))}
                  onPress={() => handleNotificationPress(item)}
                  onLongPress={() => (selecting ? toggleSelected(item.id) : startSelection(item.id))}
                />
              ))}
            </View>
          ))}

          {hasMore && (
            <TouchableOpacity style={styles.loadMoreButton} onPress={handleLoadMore} activeOpacity={0.7}>
              <Text style={styles.loadMoreText}>{t('notification.load_more')}</Text>
            </TouchableOpacity>
          )}

          <View style={{ height: selecting ? 110 : 40 }} />
        </ScrollView>

        {/* Bulk action bar */}
        {selecting && (
          <SafeAreaView edges={["bottom"]} style={styles.actionBar}>
            <TouchableOpacity
              style={[styles.actionBtn, styles.actionBtnLight, (!selCount || busy) && styles.actionBtnDisabled]}
              onPress={markSelectedRead}
              disabled={!selCount || busy}
              accessibilityRole="button"
            >
              <Ionicons name="mail-open-outline" size={18} color="#0D1210" />
              <Text style={styles.actionBtnLightText} numberOfLines={1}>{t("notification.mark_read")}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionBtn, styles.actionBtnDanger, (!selCount || busy) && styles.actionBtnDisabled]}
              onPress={() => confirmDelete([...selected], selCount === 1)}
              disabled={!selCount || busy}
              accessibilityRole="button"
            >
              {busy ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Ionicons name="trash-outline" size={18} color="#FFFFFF" />}
              <Text style={styles.actionBtnDangerText} numberOfLines={1}>{t("notification.delete")}</Text>
            </TouchableOpacity>
          </SafeAreaView>
        )}
      </View>
    </SafeAreaView>
  );
};

// ============================================
// SUB COMPONENTS
// ============================================

const Header = ({ navigation, right = null }) => {
  const { t } = useTranslation();
  return (
    <>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={20} color="#0D1210" />
        </TouchableOpacity>
        <View style={{ flex: 1 }} />
        {right}
      </View>

      <Text style={styles.title}>{t('notification.title')}</Text>
      <View style={styles.headerDivider} />
    </>
  );
};

const SectionHeader = ({ label, muted = false, style }) => (
  <View style={[styles.sectionHeaderRow, style]}>
    <Text style={[styles.sectionHeaderText, muted && styles.sectionHeaderTextMuted]}>
      {label}
    </Text>
    <View style={styles.sectionHeaderLine} />
  </View>
);

// Tap = open (or toggle while selecting); long-press = start selection
const NotificationItem = ({ notification, selecting, checked, onPress, onLongPress }) => {
  const { title, body, time, unread } = notification;

  return (
    <TouchableOpacity
      style={[styles.itemRow, checked && styles.itemRowChecked]}
      activeOpacity={0.8}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={400}
      accessibilityState={selecting ? { checked } : undefined}
    >
      {selecting && (
        <View style={styles.checkWrap}>
          <Ionicons name={checked ? "checkmark-circle" : "ellipse-outline"} size={22} color={checked ? "#0E7A43" : "#7B8880"} />
        </View>
      )}

      <View style={styles.iconCircleOuter}>
        <View style={styles.iconCircleInner}>
          <Ionicons name="notifications" size={18} color="#0D1210" />
        </View>
      </View>

      <View style={styles.itemTextWrapper}>
        <Text style={[styles.itemTitle, !unread && styles.itemTitleRead]}>
          {title}
        </Text>
        <Text style={styles.itemBody} numberOfLines={2}>
          {body}
        </Text>
        <Text style={styles.itemTime}>{time}</Text>
      </View>

      <View style={styles.itemRight}>
        {unread && <View style={styles.unreadDot} />}
        {!selecting && <Ionicons name="chevron-forward" size={18} color="#0D1210" />}
      </View>
    </TouchableOpacity>
  );
};

export default NotificationScreen;

// ============================================
// STYLES
// ============================================

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  root: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 4,
  },
  backButton: {
    paddingVertical: 4,
    paddingRight: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: "600",
    color: "#0D1210",
    paddingHorizontal: 16,
    marginTop: 18,
    marginBottom: 18,
  },
  headerDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#dedfe4ff",
    marginBottom: 30,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 32,
  },
  ownerAvatar: {
    width: 75,
    height: 75,
    borderRadius: 12,
    marginRight: 12,
  },
  centerContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: "#55625A",
  },
  errorText: {
    marginTop: 12,
    fontSize: 14,
    color: "#DC2626",
    textAlign: "center",
  },
  emptyText: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: "600",
    color: "#29342E",
  },
  emptySubText: {
    marginTop: 4,
    fontSize: 13,
    color: "#7B8880",
    textAlign: "center",
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: "#000",
    borderRadius: 8,
  },
  retryButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  sectionHeaderText: {
    fontSize: 13,
    color: "#3E4A43",
    marginRight: 8,
  },
  sectionHeaderTextMuted: {
    color: "#7B8880",
  },
  sectionHeaderLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#D9E2DC",
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: 14,
    backgroundColor: "#FFFFFF",
  },
  iconCircleOuter: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#EFF4F1",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  iconCircleInner: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },
  itemTextWrapper: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#0D1210",
    marginBottom: 2,
  },
  // ✅ Style for read notifications (lighter color)
  itemTitleRead: {
    fontWeight: "500",
    color: "#55625A",
  },
  itemBody: {
    fontSize: 12,
    color: "#3E4A43",
    lineHeight: 18,
    marginBottom: 6,
  },
  itemTime: {
    fontSize: 11,
    color: "#7B8880",
  },
  itemRight: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: 8,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#0E7A43",
    marginRight: 10,
  },
  loadMoreButton: {
    alignSelf: "center",
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: "#EFF4F1",
    borderRadius: 8,
  },
  loadMoreText: {
    color: "#29342E",
    fontSize: 13,
    fontWeight: "500",
  },
  headerAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#EFF4F1",
  },
  headerActionText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#0D1210",
  },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginTop: -18,
    marginBottom: 4,
    minHeight: 32,
    gap: 8,
  },
  toolbarText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#0D1210",
  },
  toolbarHint: {
    flex: 1,
    fontSize: 11,
    color: "#7B8880",
  },
  toolbarBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 6,
  },
  toolbarBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#0E7A43",
  },
  itemRowChecked: {
    backgroundColor: "#EAF6EF",
    borderRadius: 12,
  },
  checkWrap: {
    width: 30,
    height: 42,
    justifyContent: "center",
  },
  actionBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    backgroundColor: "#FFFFFF",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#D9E2DC",
  },
  actionBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  actionBtnLight: {
    backgroundColor: "#EFF4F1",
  },
  actionBtnLightText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#0D1210",
  },
  actionBtnDanger: {
    backgroundColor: "#DC2626",
  },
  actionBtnDangerText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  actionBtnDisabled: {
    opacity: 0.45,
  },
});