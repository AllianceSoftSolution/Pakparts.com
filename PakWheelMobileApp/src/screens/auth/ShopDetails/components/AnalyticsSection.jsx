// src/screens/auth/ShopDetails/components/AnalyticsSection.jsx
import React, { useEffect, useState, useContext } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AuthContext } from "../../../../context/AuthContext";
import { API_BASE_URL as BASE_URL } from "../../../../config/api";

const AnalyticsSection = ({ shopId, isMerchant, refreshKey = 0 }) => {
  const { user } = useContext(AuthContext);
  const API_BASE_URL = BASE_URL || "http://localhost:8001";
  
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState(false);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError("");

      const headers = {};
      if (user?.token) {
        headers.Authorization = `Bearer ${user.token}`;
      }

      const url = `${API_BASE_URL}/api/shops/${shopId}/analytics`;
      const response = await fetch(url, { headers });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData?.message || `HTTP ${response.status}: Failed to fetch analytics`
        );
      }

      const data = await response.json();
      setAnalytics(data.analytics || data || {});
    } catch (err) {
      const errorMsg = err.message || "Failed to fetch analytics";
      setError(errorMsg);
      console.error("Analytics fetch error:", err);
      console.error("Shop ID:", shopId);
      console.error("API Base URL:", API_BASE_URL);
    } finally {
      setLoading(false);
    }
  };

  // Parent pull-to-refresh
  useEffect(() => {
    if (refreshKey > 0 && shopId && isMerchant) fetchAnalytics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  useEffect(() => {
    if (shopId && isMerchant) {
      fetchAnalytics();
      // Refresh every 30 seconds for owners
      const interval = setInterval(fetchAnalytics, 30000);
      return () => clearInterval(interval);
    }
  }, [shopId, isMerchant]);

  if (!isMerchant) {
    return null; // Don't show for customers
  }

  if (loading && !analytics) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="small" color="#0E7A43" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.header}
        onPress={() => setExpanded(!expanded)}
      >
        <View style={styles.headerLeft}>
          <Ionicons name="analytics" size={20} color="#0E7A43" />
          <Text style={styles.headerTitle}>Shop Analytics</Text>
        </View>
        <Ionicons
          name={expanded ? "chevron-up" : "chevron-down"}
          size={20}
          color="#55625A"
        />
      </TouchableOpacity>

      {expanded && (
        <View style={styles.content}>
          {error ? (
            <Text style={styles.error}>{error}</Text>
          ) : analytics ? (
            <>
              <View style={styles.statsGrid}>
                <View style={styles.statCard}>
                  <Ionicons name="call" size={24} color="#0E7A43" />
                  <Text style={styles.statValue}>
                    {analytics.callButtonClicks || 0}
                  </Text>
                  <Text style={styles.statLabel}>Call Clicks</Text>
                </View>

                <View style={styles.statCard}>
                  <Ionicons name="navigate" size={24} color="#0E7A43" />
                  <Text style={styles.statValue}>
                    {analytics.directionsButtonClicks || 0}
                  </Text>
                  <Text style={styles.statLabel}>Direction Clicks</Text>
                </View>

                <View style={styles.statCard}>
                  <Ionicons name="trending-up" size={24} color="#10B981" />
                  <Text style={styles.statValue}>
                    {analytics.totalClicks || 0}
                  </Text>
                  <Text style={styles.statLabel}>Total Clicks</Text>
                </View>
              </View>

              {analytics.lastClickedAt && (
                <View style={styles.lastClickInfo}>
                  <Ionicons name="time" size={16} color="#7B8880" />
                  <Text style={styles.lastClickText}>
                    Last activity:{" "}
                    {new Date(analytics.lastClickedAt).toLocaleDateString()}
                  </Text>
                </View>
              )}

              <TouchableOpacity
                style={styles.refreshButton}
                onPress={fetchAnalytics}
              >
                <Ionicons name="refresh" size={16} color="#0E7A43" />
                <Text style={styles.refreshButtonText}>Refresh</Text>
              </TouchableOpacity>
            </>
          ) : (
            <Text style={styles.noData}>No analytics data available</Text>
          )}
        </View>
      )}
    </View>
  );
};

export default AnalyticsSection;

const styles = StyleSheet.create({
  container: {
    marginTop: 16,
    marginBottom: 16,
    borderRadius: 16,
    backgroundColor: "#F5F8F6",
    borderWidth: 1,
    borderColor: "#D9E2DC",
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "#FFFFFF",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#0D1210",
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 12,
    backgroundColor: "#F5F8F6",
  },
  statsGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 8,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#D9E2DC",
  },
  statValue: {
    fontSize: 20,
    fontWeight: "700",
    color: "#0D1210",
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: "#55625A",
    marginTop: 4,
    textAlign: "center",
  },
  lastClickInfo: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    gap: 8,
    marginBottom: 12,
  },
  lastClickText: {
    fontSize: 13,
    color: "#55625A",
  },
  refreshButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: "#EAF6EF",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#B7E1C8",
  },
  refreshButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#0E7A43",
  },
  error: {
    fontSize: 13,
    color: "#DC2626",
    textAlign: "center",
    paddingVertical: 12,
  },
  noData: {
    fontSize: 13,
    color: "#55625A",
    textAlign: "center",
    paddingVertical: 12,
  },
});
