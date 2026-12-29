
// import React, { useState } from "react";
// import {

//   View,
//   Text,
//   StyleSheet,
//   TouchableOpacity,
//   ScrollView,
//   StatusBar,
// } from "react-native";
// import { Feather } from "@expo/vector-icons";
// import { SafeAreaView } from "react-native-safe-area-context";
// import LogoHeader from "../../components/common/LogoHeader";

// const MerchantUploadDocumentsScreen = ({navigation}) => {
//   // In a real app track uploaded docs; here all 0 for Figma state
//   const [uploadedCount] = useState(0);
//   const totalDocs = 3;

//   const handleUploadPress = (type) => {
//     console.log("Upload pressed for:", type);
//   };

//   const handleContinue = () => {
//     navigation.navigate("MerchantReviewSubmitScreen");
//     console.log("Continue (disabled in this state)");
//   };

//   const bulletItems = [
//     "Trade License is required",
//     "Owner CNIC / National ID",
//     "Three Shop Images",
//   ];

//   return (
//     <SafeAreaView style={styles.safeArea}>
//       <StatusBar barStyle="dark-content" />
//       <View style={styles.root}>
//         {/* Top progress bar (same style as previous steps) */}
//         <View style={styles.progressRow}>
//                   <View style={[styles.progressSegment, styles.progressActive]} />
//                   <View style={[styles.progressSegment, styles.progressActive]} />
//                   <View style={[styles.progressSegment, styles.progressActive]} />
//                   <View style={[styles.progressSegment, styles.progressActiveSecondary]} />
                   
//         </View>

//         <ScrollView
//           style={{ flex: 1 }}
//           contentContainerStyle={styles.scrollContent}
//           showsVerticalScrollIndicator={false}
//         >
//           {/* Logo */}
//           <View style={styles.logoWrapper}>
//             <LogoHeader/>
//           </View>

//           {/* Title & subtitle */}
//           <Text style={styles.title}>Upload Documents</Text>
//           <Text style={styles.subtitle}>
//             Submit verification documents for admin approval
//           </Text>

//           {/* Documents uploaded progress */}
//           <View style={styles.docsHeaderRow}>
//             <Text style={styles.docsHeaderText}>Documents Uploaded</Text>
//             <Text style={styles.docsHeaderText}>
//               {uploadedCount}/{totalDocs}
//             </Text>
//           </View>
//           <View style={styles.docsProgressBar}>
//             {/* no fill yet since 0/3 */}
//           </View>

//           {/* Upload sections */}
//           <UploadField
//             label="Trade License / Shop Registration Certificate"
//             required
//             helper="Official business registration document"
//             onPress={() =>
//               handleUploadPress("Trade License / Shop Registration Certificate")
//             }
//           />

//           <UploadField
//             label="Owner CNIC / National ID"
//             required
//             helper="Government-issued identification"
//             onPress={() => handleUploadPress("Owner CNIC / National ID")}
//           />

//           <UploadField
//             label="Shop Front Photo"
//             helper="Clear photo of your shop exterior (recommended)"
//             onPress={() => handleUploadPress("Shop Front Photo")}
//           />

//           {/* Bullet list */}
//           <View style={styles.bulletsWrapper}>
//             {bulletItems.map((item) => (
//               <Text key={item} style={styles.bulletText}>
//                 {"\u2022"} {item}
//               </Text>
//             ))}
//           </View>

//           <View style={{ height: 32 }} />
//         </ScrollView>

//         {/* Bottom disabled Continue button */}
//         <View style={styles.bottomContainer}>
//           <TouchableOpacity
//             style={styles.continueButtonDisabled}
//             activeOpacity={1}
//             onPress={handleContinue}
//           >
//             <Text style={styles.continueButtonDisabledText}>Continue</Text>
//           </TouchableOpacity>
//         </View>
//       </View>
//     </SafeAreaView>
//   );
// };

// const UploadField = ({ label, required, helper, onPress }) => (
//   <View style={styles.fieldWrapper}>
//     <Text style={styles.fieldLabel}>
//       {label}
//       {required && <Text style={styles.requiredStar}> *</Text>}
//     </Text>

//     <TouchableOpacity
//       style={styles.uploadBox}
//       activeOpacity={0.85}
//       onPress={onPress}
//     >
//       <View style={styles.uploadIconCircle}>
//         <Feather name="upload-cloud" size={20} color="#3E4A43" />
//       </View>
//       <Text style={styles.uploadTitle}>Tap to upload or drag & drop</Text>
//       <Text style={styles.uploadSubtitle}>
//         JPG, PNG or PDF (max 5MB)
//       </Text>
//     </TouchableOpacity>

//     {helper ? <Text style={styles.helperText}>{helper}</Text> : null}
//   </View>
// );

// export default MerchantUploadDocumentsScreen;

// const styles = StyleSheet.create({
//   safeArea: {
//     flex: 1,
//     backgroundColor: "#FFFFFF",
//   },
//   root: {
//     flex: 1,
//     backgroundColor: "#FFFFFF",
//   },

//   // Progress bar
//   progressRow: {
//     flexDirection: "row",
//     alignItems: "center",
//     paddingHorizontal: 16,
//     paddingTop: 6,
//     paddingBottom: 4,
//   },
//   progressSegment: {
//     flex: 1,
//     height: 4,
//     borderRadius: 2,
//     backgroundColor: "#D9E2DC",
//     marginRight: 4,
//   },
//   progressActive: {
//     backgroundColor: "#DC2626", // red first step
//   },

//   scrollContent: {
//     paddingHorizontal: 16,
//     paddingTop: 16,
//     paddingBottom: 40,
//   },

//   // Logo
//   logoWrapper: {
//     alignItems: "center",
//     marginBottom: 18,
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

//   // Heading
//   title: {
//     fontSize: 18,
//     fontWeight: "700",
//     color: "#0D1210",
//     textAlign: "center",
//     marginBottom: 4,
//   },
//   subtitle: {
//     fontSize: 13,
//     color: "#55625A",
//     textAlign: "center",
//     marginBottom: 20,
//   },

//   // Documents uploaded
//   docsHeaderRow: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     marginBottom: 4,
//   },
//   docsHeaderText: {
//     fontSize: 12,
//     color: "#3E4A43",
//   },
//   docsProgressBar: {
//     height: 6,
//     borderRadius: 3,
//     backgroundColor: "#D9E2DC",
//     marginBottom: 18,
//   },

//   // Upload field
//   fieldWrapper: {
//     marginBottom: 18,
//   },
//   fieldLabel: {
//     fontSize: 13,
//     color: "#0D1210",
//     marginBottom: 8,
//     fontWeight: "500",
//   },
//   requiredStar: {
//     color: "#DC2626",
//   },
//   uploadBox: {
//     borderRadius: 16,
//     borderWidth: 1,
//     borderColor: "#D9E2DC",
//     borderStyle: "dashed",
//     paddingVertical: 22,
//     paddingHorizontal: 16,
//     alignItems: "center",
//     backgroundColor: "#FFFFFF",
//   },
//   uploadIconCircle: {
//     width: 56,
//     height: 56,
//     borderRadius: 28,
//     backgroundColor: "#EFF4F1",
//     justifyContent: "center",
//     alignItems: "center",
//     marginBottom: 10,
//   },
//   uploadTitle: {
//     fontSize: 13,
//     color: "#0D1210",
//     fontWeight: "600",
//     marginBottom: 4,
//   },
//   uploadSubtitle: {
//     fontSize: 11,
//     color: "#7B8880",
//   },
//   helperText: {
//     fontSize: 11,
//     color: "#7B8880",
//     marginTop: 6,
//   },

//   // Bullet list
//   bulletsWrapper: {
//     marginTop: 4,
//   },
//   bulletText: {
//     fontSize: 13,
//     color: "#0A5E33",
//     marginBottom: 4,
//   },

//   // Bottom button
//   bottomContainer: {
//     paddingHorizontal: 16,
//     paddingBottom: 24,
//   },
//   continueButtonDisabled: {
//     backgroundColor: "#D9E2DC",
//     borderRadius: 10,
//     paddingVertical: 14,
//     alignItems: "center",
//   },
//   continueButtonDisabledText: {
//     fontSize: 14,
//     fontWeight: "600",
//     color: "#7B8880",
//   },
// });


// src/screens/Merchant/MerchantUploadDocumentsScreen.jsx
import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Alert,
  Image,
} from "react-native";
import { Feather, Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import LogoHeader from "../../components/common/LogoHeader";
import { useTranslation } from "react-i18next";

const MerchantUploadDocumentsScreen = ({ navigation, route }) => {
  const { t } = useTranslation();
  // Retrieve accumulated data from previous steps
  const { merchantData, shopData } = route.params || {};

  // Document State
  const [tradeLicense, setTradeLicense] = useState(null);
  const [nationalId, setNationalId] = useState(null);
  const [shopFront, setShopFront] = useState(null);

  const totalDocs = 3;
  const uploadedCount = [tradeLicense, nationalId, shopFront].filter(Boolean).length;
  const progressPercent = (uploadedCount / totalDocs) * 100;

  const handleUpload = async (setFile) => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t('merchant.upload_documents.permission_needed_title'), t('merchant.upload_documents.permission_needed_message'));
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        
        // Prepare file object for FormData
        const file = {
          uri: asset.uri,
          type: asset.mimeType || 'image/jpeg',
          name: asset.fileName || `upload_${Date.now()}.jpg`,
        };
        
        setFile(file);
      }
    } catch (error) {
      console.error("Upload error:", error);
      Alert.alert(t("common.error"), t("merchant.upload_documents.pick_image_failed"));
    }
  };

  const handleContinue = () => {
    // Only block if REQUIRED documents are missing
    if (!tradeLicense || !nationalId) {
      Alert.alert(t("merchant.upload_documents.missing_documents_title"), t("merchant.upload_documents.missing_documents_message"));
      return;
    }

    // Prepare final data packet
    const finalData = {
      merchantData,
      shopData,
      documents: {
        tradeLicense,
        nationalId,
        shopFrontPhoto: shopFront,
      },
    };

    // Navigate to Review/Submit
    navigation.navigate("MerchantReviewSubmitScreen", finalData);
  };

  const bulletItems = [
    t("merchant.upload_documents.bullet_1"),
    t("merchant.upload_documents.bullet_2"),
    t("merchant.upload_documents.bullet_3"),
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.root}>
        {/* Progress bar */}
        <View style={styles.progressRow}>
          <View style={[styles.progressSegment, styles.progressActive]} />
          <View style={[styles.progressSegment, styles.progressActive]} />
          <View style={[styles.progressSegment, styles.progressActive]} />
          <View style={[styles.progressSegment, styles.progressActiveSecondary]} />
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.logoWrapper}>
            <LogoHeader />
          </View>

          <Text style={styles.title}>{t("merchant.upload_documents.title")}</Text>
          <Text style={styles.subtitle}>{t("merchant.upload_documents.subtitle")}</Text>

          {/* Documents uploaded progress */}
          <View style={styles.docsHeaderRow}>
            <Text style={styles.docsHeaderText}>{t("merchant.upload_documents.uploaded")}</Text>
            <Text style={styles.docsHeaderText}>
              {uploadedCount}/{totalDocs}
            </Text>
          </View>
          
          <View style={styles.docsProgressBarBg}>
            <View style={[styles.docsProgressBarFill, { width: `${progressPercent}%` }]} />
          </View>

          {/* Upload sections */}
          <UploadField
            label="Trade License / Shop Registration"
            required
            helper="Official business registration document"
            file={tradeLicense}
            onPress={() => handleUpload(setTradeLicense)}
            onRemove={() => setTradeLicense(null)}
          />

          <UploadField
            label="Owner CNIC / National ID"
            required
            helper="Government-issued identification"
            file={nationalId}
            onPress={() => handleUpload(setNationalId)}
            onRemove={() => setNationalId(null)}
          />

          <UploadField
            label="Shop Front Photo"
            helper="Clear photo of your shop exterior (recommended)"
            file={shopFront}
            onPress={() => handleUpload(setShopFront)}
            onRemove={() => setShopFront(null)}
          />

          {/* Bullet list */}
          <View style={styles.bulletsWrapper}>
            {bulletItems.map((item) => (
              <Text key={item} style={styles.bulletText}>
                {"\u2022"} {item}
              </Text>
            ))}
          </View>

          <View style={{ height: 32 }} />
        </ScrollView>

        {/* Bottom button */}
        <View style={styles.bottomContainer}>
          <TouchableOpacity
            style={uploadedCount >= 2 ? styles.continueButton : styles.continueButtonDisabled}
            activeOpacity={uploadedCount >= 2 ? 0.9 : 1}
            onPress={handleContinue}
            disabled={uploadedCount < 2}
          >
            <Text style={uploadedCount >= 2 ? styles.continueButtonText : styles.continueButtonDisabledText}>
              {t("merchant.upload_documents.button")}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const UploadField = ({ label, required, helper, file, onPress, onRemove }) => {
  const { t } = useTranslation();
  return (
  <View style={styles.fieldWrapper}>
    <Text style={styles.fieldLabel}>
      {label}
      {required && <Text style={styles.requiredStar}> *</Text>}
    </Text>

    {file ? (
      // ✅ Preview State
      <View style={styles.previewBox}>
        <View style={styles.previewRow}>
          <Image source={{ uri: file.uri }} style={styles.previewImage} />
          <View style={styles.previewInfo}>
            <Text style={styles.previewName} numberOfLines={1}>{file.name}</Text>
            <Text style={styles.previewSuccess}>{t("merchant.upload_documents.ready_to_upload")}</Text>
          </View>
          <TouchableOpacity onPress={onRemove} style={styles.removeBtn}>
            <Ionicons name="trash-outline" size={20} color="#DC2626" />
          </TouchableOpacity>
        </View>
      </View>
    ) : (
      // ✅ Empty State
      <TouchableOpacity
        style={styles.uploadBox}
        activeOpacity={0.85}
        onPress={onPress}
      >
        <View style={styles.uploadIconCircle}>
          <Feather name="upload-cloud" size={20} color="#3E4A43" />
        </View>
        <Text style={styles.uploadTitle}>{t("merchant.upload_documents.upload_placeholder")}</Text>
        <Text style={styles.uploadSubtitle}>
          JPG, PNG or PDF (max 5MB)
        </Text>
      </TouchableOpacity>
    )}

    {helper ? <Text style={styles.helperText}>{helper}</Text> : null}
  </View>
  );
};

export default MerchantUploadDocumentsScreen;

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  root: { flex: 1, backgroundColor: "#FFFFFF" },
  progressRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingTop: 6, paddingBottom: 4 },
  progressSegment: { flex: 1, height: 4, borderRadius: 2, backgroundColor: "#D9E2DC", marginRight: 4 },
  progressActive: { backgroundColor: "#DC2626" },
  progressActiveSecondary: { backgroundColor: "#7B8880" },
  
  scrollContent: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 40 },
  logoWrapper: { alignItems: "center", marginBottom: 18 },
  title: { fontSize: 18, fontWeight: "700", color: "#0D1210", textAlign: "center", marginBottom: 4 },
  subtitle: { fontSize: 13, color: "#55625A", textAlign: "center", marginBottom: 20 },

  // Docs Progress
  docsHeaderRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
  docsHeaderText: { fontSize: 12, color: "#3E4A43" },
  docsProgressBarBg: { height: 6, borderRadius: 3, backgroundColor: "#D9E2DC", marginBottom: 18, overflow: 'hidden' },
  docsProgressBarFill: { height: '100%', backgroundColor: '#0D1210', borderRadius: 3 },

  fieldWrapper: { marginBottom: 18 },
  fieldLabel: { fontSize: 13, color: "#0D1210", marginBottom: 8, fontWeight: "500" },
  requiredStar: { color: "#DC2626" },
  
  // Upload Box
  uploadBox: { borderRadius: 16, borderWidth: 1, borderColor: "#D9E2DC", borderStyle: "dashed", paddingVertical: 22, paddingHorizontal: 16, alignItems: "center", backgroundColor: "#FFFFFF" },
  uploadIconCircle: { width: 56, height: 56, borderRadius: 28, backgroundColor: "#EFF4F1", justifyContent: "center", alignItems: "center", marginBottom: 10 },
  uploadTitle: { fontSize: 13, color: "#0D1210", fontWeight: "600", marginBottom: 4 },
  uploadSubtitle: { fontSize: 11, color: "#7B8880" },
  
  // Preview Box
  previewBox: { borderRadius: 12, borderWidth: 1, borderColor: "#D9E2DC", padding: 12, backgroundColor: "#F5F8F6" },
  previewRow: { flexDirection: 'row', alignItems: 'center' },
  previewImage: { width: 48, height: 48, borderRadius: 8, marginRight: 12 },
  previewInfo: { flex: 1 },
  previewName: { fontSize: 13, color: "#0D1210", fontWeight: "500" },
  previewSuccess: { fontSize: 11, color: "#0E7A43", marginTop: 2 },
  removeBtn: { padding: 8 },

  helperText: { fontSize: 11, color: "#7B8880", marginTop: 6 },
  bulletsWrapper: { marginTop: 4 },
  bulletText: { fontSize: 13, color: "#0A5E33", marginBottom: 4 },

  bottomContainer: { paddingHorizontal: 16, paddingBottom: 24 },
  continueButton: { backgroundColor: "#0E7A43", borderRadius: 10, paddingVertical: 14, alignItems: "center" },
  continueButtonText: { fontSize: 14, fontWeight: "600", color: "#FFFFFF" },
  continueButtonDisabled: { backgroundColor: "#D9E2DC", borderRadius: 10, paddingVertical: 14, alignItems: "center" },
  continueButtonDisabledText: { fontSize: 14, fontWeight: "600", color: "#7B8880" },
});