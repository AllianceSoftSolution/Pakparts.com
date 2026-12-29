
// import React from "react";
// import {

//   View,
//   Text,
//   StyleSheet,
//   TouchableOpacity,
//   StatusBar,
// } from "react-native";
// import { Ionicons } from "@expo/vector-icons";
// import { SafeAreaView } from "react-native-safe-area-context";
// import LogoHeader from "../../components/common/LogoHeader";
// const MerchantUnderReviewScreen = ({navigation}) => {
//   const handleLogout = () => {
//     navigation.navigate('MerchantApprovedScreen');
//     console.log("Logout pressed");
//   };

//   return (
//     <SafeAreaView style={styles.safeArea}>
//       <StatusBar barStyle="dark-content" />
//       <View style={styles.root}>
//         {/* Top logo */}
//         <View style={styles.logoWrapper}>
//           <LogoHeader/>
//         </View>

//         {/* Center content */}
//         <View style={styles.centerWrapper}>
//           {/* Clock icon in rounded square */}
//           <View style={styles.clockWrapper}>
//             <Ionicons name="time-outline" size={34} color="#3E4A43" />
//           </View>

//           {/* Pending Review pill */}
//           <View style={styles.statusPill}>
//             <Text style={styles.statusPillText}>Pending Review</Text>
//           </View>

//           <Text style={styles.title}>Under Review</Text>

//           <Text style={styles.subtitle}>
//             Your shop is under review. This usually takes 24–48 hours.
//           </Text>
//           <Text style={styles.subtitle}>
//             We&apos;ll notify you once your application is processed.
//           </Text>

//           {/* Status card */}
//           <View style={styles.statusCard}>
//             <View style={styles.statusRow}>
//               <Text style={styles.statusLabel}>Application Submitted</Text>
//               <Text style={styles.statusValue}>Just now</Text>
//             </View>

//             <View style={styles.cardDivider} />

//             <View style={styles.statusRow}>
//               <Text style={styles.statusLabel}>Admin Review</Text>
//               <Text style={styles.statusValue}>In Progress</Text>
//             </View>
//           </View>
//         </View>

//         {/* Logout row at bottom */}
//         <View style={styles.bottomWrapper}>
//           <TouchableOpacity
//             style={styles.logoutButton}
//             activeOpacity={0.85}
//             onPress={handleLogout}
//           >
//             <Ionicons
//               name="log-out-outline"
//               size={18}
//               color="#EF4444"
//               style={{ marginRight: 6 }}
//             />
//             <Text style={styles.logoutText}>Logout</Text>
//           </TouchableOpacity>
//         </View>
//       </View>
//     </SafeAreaView>
//   );
// };

// export default MerchantUnderReviewScreen;

// const styles = StyleSheet.create({
//   safeArea: {
//     flex: 1,
//     backgroundColor: "#FFFFFF",
//   },
//   root: {
//     flex: 1,
//     backgroundColor: "#FFFFFF",
//     paddingHorizontal: 24,
//     paddingTop: 16,
//     paddingBottom: 24,
//     justifyContent: "space-between",
//   },

//   // Logo
//   logoWrapper: {
//     alignItems: "center",
//     marginTop: 4,
//   },
//   logoMain: {
//     fontSize: 26,
//     fontWeight: "700",
//     letterSpacing: 2,
//     color: "#0D1210",
//   },
//   logoSub: {
//     fontSize: 10,
//     letterSpacing: 2,
//     color: "#3E4A43",
//   },

//   // Center
//   centerWrapper: {
//     flex: 1,
//     alignItems: "center",
//     justifyContent:"flex-start",
//     marginTop: 16,
//   },
//   clockWrapper: {
//     width: 88,
//     height: 88,
//     borderRadius: 24,
//     backgroundColor: "#F5F8F6",
//     justifyContent: "center",
//     alignItems: "center",
//     marginBottom: 16,
//   },
//   statusPill: {
//     borderRadius: 999,
//     borderWidth: 1,
//     borderColor: "#D9E2DC",
//     paddingHorizontal: 18,
//     paddingVertical: 6,
//     marginBottom: 14,
//     backgroundColor: "#FFFFFF",
//   },
//   statusPillText: {
//     fontSize: 13,
//     color: "#0D1210",
//   },
//   title: {
//     fontSize: 18,
//     fontWeight: "700",
//     color: "#0D1210",
//     marginBottom: 8,
//   },
//   subtitle: {
//     fontSize: 13,
//     color: "#55625A",
//     textAlign: "center",
//     lineHeight: 20,
//   },

//   statusCard: {
//     marginTop: 24,
//     width: "100%",
//     borderRadius: 16,
//     backgroundColor: "#F5F8F6",
//     paddingHorizontal: 18,
//     paddingVertical: 14,
//   },
//   statusRow: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     marginBottom: 4,
//   },
//   statusLabel: {
//     fontSize: 14,
//     fontWeight: "600",
//     color: "#0D1210",
//   },
//   statusValue: {
//     fontSize: 12,
//     color: "#55625A",
//   },
//   cardDivider: {
//     height: 1,
//     backgroundColor: "#D9E2DC",
//     marginVertical: 10,
//   },

//   // Bottom logout
//   bottomWrapper: {
//     marginTop: 24,
//   },
//   logoutButton: {
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "center",
//     borderRadius: 999,
//     borderWidth: 1,
//     borderColor: "#FCA5A5",
//     paddingVertical: 12,
//     backgroundColor: "#FFFFFF",
//   },
//   logoutText: {
//     fontSize: 14,
//     fontWeight: "600",
//     color: "#EF4444",
//   },
// });

// src/screens/Merchant/MerchantUnderReviewScreen.jsx
import React, { useContext, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import LogoHeader from "../../components/common/LogoHeader";
import { AuthContext } from "../../context/AuthContext";
import { useTranslation } from 'react-i18next';

const MerchantUnderReviewScreen = ({ navigation }) => {
  const { logout, refreshUser, user } = useContext(AuthContext);
  const { t } = useTranslation();
  const [checking, setChecking] = useState(false);

  // Format date if available
  const submittedDate = user?.shop?.createdAt 
    ? new Date(user.shop.createdAt).toLocaleDateString() 
    : "Just now";

  const handleCheckStatus = async () => {
    setChecking(true);
    try {
      const updatedUser = await refreshUser();
      const status = updatedUser?.shop?.status;

      if (status === 'active') {
        Alert.alert(t('merchant.under_review.approved_title'), t('merchant.under_review.approved_message'));
        navigation.reset({ index: 0, routes: [{ name: "MerchantApprovedScreen" }] });
      } else if (status === 'rejected') {
        Alert.alert(t('merchant.under_review.rejected_title'), t('merchant.under_review.rejected_message'));
        navigation.navigate("MerchantUploadDocumentsScreen", { isReupload: true });
      } else {
        Alert.alert(t('merchant.under_review.still_pending_title'), t('merchant.under_review.still_pending_message'));
      }
    } catch (error) {
      console.error("Check status failed", error);
    } finally {
      setChecking(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigation.reset({ index: 0, routes: [{ name: "Login" }] });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.root}>
        {/* Top logo */}
        <View style={styles.logoWrapper}>
          <LogoHeader />
        </View>

        {/* Center content */}
        <View style={styles.centerWrapper}>
          {/* Clock icon in rounded square */}
          <View style={styles.clockWrapper}>
            <Ionicons name="time-outline" size={34} color="#3E4A43" />
          </View>

          {/* Pending Review pill */}
          <View style={styles.statusPill}>
            <Text style={styles.statusPillText}>{t('merchant.under_review.status')}</Text>
          </View>

          <Text style={styles.title}>{t('merchant.under_review.title')}</Text>

          <Text style={styles.subtitle}>
            {t('merchant.under_review.subtitle')}
          </Text>
          <Text style={styles.subtitle}>
            {t('merchant.under_review.notify_message')}
          </Text>

          {/* Status card */}
          <View style={styles.statusCard}>
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>{t('merchant.under_review.submitted')}</Text>
              <Text style={styles.statusValue}>{submittedDate}</Text>
            </View>

            <View style={styles.cardDivider} />

            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>{t('merchant.under_review.review_label')}</Text>
              <Text style={styles.statusValue}>{t('merchant.under_review.in_progress')}</Text>
            </View>
          </View>
        </View>

        {/* Bottom Actions */}
        <View style={styles.bottomWrapper}>
          {/* Check Status Button */}
          <TouchableOpacity
            style={styles.checkButton}
            activeOpacity={0.9}
            onPress={handleCheckStatus}
            disabled={checking}
          >
            {checking ? (
              <ActivityIndicator color="#FFF" size="small" />
            ) : (
              <Text style={styles.checkButtonText}>{t('merchant.under_review.refresh_button')}</Text>
            )}
          </TouchableOpacity>

          {/* Logout Button */}
          <TouchableOpacity
            style={styles.logoutButton}
            activeOpacity={0.85}
            onPress={handleLogout}
          >
            <Ionicons
              name="log-out-outline"
              size={18}
              color="#EF4444"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.logoutText}>{t('merchant.under_review.logout')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

export default MerchantUnderReviewScreen;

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

  // Center
  centerWrapper: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-start",
    marginTop: 16,
  },
  clockWrapper: {
    width: 88,
    height: 88,
    borderRadius: 24,
    backgroundColor: "#F5F8F6",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  statusPill: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#D9E2DC",
    paddingHorizontal: 18,
    paddingVertical: 6,
    marginBottom: 14,
    backgroundColor: "#FFFFFF",
  },
  statusPillText: {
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

  statusCard: {
    marginTop: 24,
    width: "100%",
    borderRadius: 16,
    backgroundColor: "#F5F8F6",
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  statusRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  statusLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#0D1210",
  },
  statusValue: {
    fontSize: 12,
    color: "#55625A",
  },
  cardDivider: {
    height: 1,
    backgroundColor: "#D9E2DC",
    marginVertical: 10,
  },

  // Bottom Actions
  bottomWrapper: {
    marginTop: 24,
    gap: 12,
  },
  checkButton: {
    width: "100%",
    borderRadius: 12,
    backgroundColor: "#0D1210",
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  checkButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#FCA5A5",
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
  },
  logoutText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#EF4444",
  },
});