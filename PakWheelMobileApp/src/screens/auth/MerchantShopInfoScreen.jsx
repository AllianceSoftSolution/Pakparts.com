
// import React, { useState } from "react";
// import {
  
//   View,
//   Text,
//   StyleSheet,
//   TextInput,
//   TouchableOpacity,
//   ScrollView,
//   StatusBar,
// } from "react-native";
// import { SafeAreaView } from "react-native-safe-area-context";
// import LogoHeader from "../../components/common/LogoHeader";

// const MAX_DESC = 500;

// const MerchantShopInfoScreen = ({ navigation }) => {
//   const [shopName, setShopName] = useState("");
//   const [businessType] = useState("Spare Parts Dealer");
//   const [description, setDescription] = useState("");

//   const handleContinue = () => {
//     navigation.navigate("MerchantContactAddressScreen");
//     console.log("Continue from Shop Info");
//   };

//   return (
//     <SafeAreaView style={styles.safeArea}>
//       <StatusBar barStyle="dark-content" />
//       <View style={styles.root}>
//         {/* Progress bar (step 2 of 4 visually) */}
//         <View style={styles.progressRow}>
//           <View style={[styles.progressSegment, styles.progressActive]} />
//           <View style={[styles.progressSegment, styles.progressActiveSecondary]} />
//           <View style={styles.progressSegment} />
//           <View style={styles.progressSegment} />
//         </View>

//         <ScrollView
//           style={{ flex: 1 }}
//           contentContainerStyle={styles.scrollContent}
//           keyboardShouldPersistTaps="handled"
//           showsVerticalScrollIndicator={false}
//         >
//           {/* Logo */}
//           <View style={styles.logoWrapper}>
//             <LogoHeader/>
//           </View>

//           {/* Heading */}
//           <Text style={styles.title}>Shop Information</Text>
//           <Text style={styles.subtitle}>
//             Tell us about your spare parts shop
//           </Text>

//           {/* Fields */}
//           <Field label="Shop Name">
//             <TextInput
//               style={styles.input}
//               placeholder="Enter your shop name"
//               placeholderTextColor="#7B8880"
//               value={shopName}
//               onChangeText={setShopName}
//             />
//           </Field>

//           <Field label="Business Type">
//             <TextInput
//               style={[styles.input, styles.inputDisabled]}
//               value={businessType}
//               editable={false}
//             />
//             <Text style={styles.helperText}>
//               This platform is specifically for spare parts dealers
//             </Text>
//           </Field>

//           <Field label="Short Shop Description">
//             <View style={styles.textAreaWrapper}>
//               <TextInput
//                 style={styles.textArea}
//                 placeholder="Description your shop, specialties, brands you carry on..."
//                 placeholderTextColor="#7B8880"
//                 multiline
//                 value={description}
//                 onChangeText={(text) =>
//                   text.length <= MAX_DESC && setDescription(text)
//                 }
//               />
//             </View>
//             <View style={styles.descFooterRow}>
//               <Text style={styles.helperText}>
//                 This information will be visible to customers
//               </Text>
//               <Text style={styles.counterText}>
//                 {description.length}/{MAX_DESC}
//               </Text>
//             </View>
//           </Field>

//           <View style={{ height: 32 }} />
//         </ScrollView>

//         {/* Bottom button */}
//         <View style={styles.bottomContainer}>
//           <TouchableOpacity
//             style={styles.continueButton}
//             activeOpacity={0.9}
//             onPress={handleContinue}
//           >
//             <Text style={styles.continueButtonText}>Continue</Text>
//           </TouchableOpacity>
//         </View>
//       </View>
//     </SafeAreaView>
//   );
// };

// const Field = ({ label, children }) => (
//   <View style={styles.fieldWrapper}>
//     <Text style={styles.fieldLabel}>{label}</Text>
//     {children}
//   </View>
// );

// export default MerchantShopInfoScreen;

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
//     backgroundColor: "#DC2626", // red
//   },
//   progressActiveSecondary: {
//     backgroundColor: "#7B8880", // darker gray for current step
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
//     width: "100%",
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
//     marginBottom: 24,
//   },

//   // Fields
//   fieldWrapper: {
//     marginBottom: 16,
//   },
//   fieldLabel: {
//     fontSize: 13,
//     color: "#0D1210",
//     marginBottom: 6,
//     fontWeight: "500",
//   },
//   input: {
//     borderRadius: 10,
//     borderWidth: 1,
//     borderColor: "#D9E2DC",
//     backgroundColor: "#F5F8F6",
//     paddingHorizontal: 12,
//     paddingVertical: 10,
//     fontSize: 13,
//     color: "#0D1210",
//   },
//   inputDisabled: {
//     color: "#7B8880",
//   },
//   helperText: {
//     fontSize: 11,
//     color: "#7B8880",
//     marginTop: 4,
//   },

//   // Textarea
//   textAreaWrapper: {
//     borderRadius: 10,
//     borderWidth: 1,
//     borderColor: "#D9E2DC",
//     backgroundColor: "#F5F8F6",
//     paddingHorizontal: 12,
//     paddingVertical: 8,
//     minHeight: 110,
//   },
//   textArea: {
//     flex: 1,
//     fontSize: 13,
//     color: "#0D1210",
//     textAlignVertical: "top",
//   },
//   descFooterRow: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     marginTop: 4,
//   },
//   counterText: {
//     fontSize: 11,
//     color: "#7B8880",
//   },

//   // Bottom button
//   bottomContainer: {
//     paddingHorizontal: 16,
//     paddingBottom: 24,
//   },
//   continueButton: {
//     backgroundColor: "#0D1210",
//     borderRadius: 10,
//     paddingVertical: 14,
//     alignItems: "center",
//   },
//   continueButtonText: {
//     fontSize: 14,
//     fontWeight: "600",
//     color: "#FFFFFF",
//   },
// });

// src/screens/Merchant/MerchantShopInfoScreen.jsx


// import React, { useState } from "react";
// import {
//   View,
//   Text,
//   StyleSheet,
//   TextInput,
//   TouchableOpacity,
//   ScrollView,
//   StatusBar,
// } from "react-native";
// import { SafeAreaView } from "react-native-safe-area-context";
// import LogoHeader from "../../components/common/LogoHeader";

// const MAX_DESC = 500;

// const MerchantShopInfoScreen = ({ navigation, route }) => {
//   const { merchantData } = route.params || {};

//   const [shopName, setShopName] = useState("");
//   const [businessType] = useState("Spare Parts Dealer");
//   const [description, setDescription] = useState("");

//   const [errors, setErrors] = useState({});

//   const validate = () => {
//     let valid = true;
//     let newErrors = {};

//     if (!shopName.trim()) {
//       newErrors.shopName = "Shop name is required";
//       valid = false;
//     }

//     setErrors(newErrors);
//     return valid;
//   };

//   const handleContinue = () => {
//     if (validate()) {
//       navigation.navigate("MerchantContactAddressScreen", {
//         merchantData,
//         shopData: {
//           shopName,
//           businessType,
//           shortDescription: description,
//         },
//       });
//     }
//   };

//   return (
//     <SafeAreaView style={styles.safeArea}>
//       <StatusBar barStyle="dark-content" />
//       <View style={styles.root}>
//         <View style={styles.progressRow}>
//           <View style={[styles.progressSegment, styles.progressActive]} />
//           <View style={[styles.progressSegment, styles.progressActive]} />
//           <View style={styles.progressSegment} />
//           <View style={styles.progressSegment} />
//         </View>

//         <ScrollView
//           style={{ flex: 1 }}
//           contentContainerStyle={styles.scrollContent}
//           keyboardShouldPersistTaps="handled"
//           showsVerticalScrollIndicator={false}
//         >
//           <View style={styles.logoWrapper}>
//             <LogoHeader />
//           </View>

//           <Text style={styles.title}>Shop Information</Text>
//           <Text style={styles.subtitle}>Tell us about your spare parts shop</Text>

//           <Field label="Shop Name" error={errors.shopName}>
//             <TextInput
//               style={[styles.input, errors.shopName && styles.inputError]}
//               placeholder="Enter your shop name"
//               placeholderTextColor="#7B8880"
//               value={shopName}
//               onChangeText={(text) => {
//                 setShopName(text);
//                 if (errors.shopName) setErrors({ ...errors, shopName: null });
//               }}
//             />
//           </Field>

//           <Field label="Business Type">
//             <TextInput
//               style={[styles.input, styles.inputDisabled]}
//               value={businessType}
//               editable={false}
//             />
//             <Text style={styles.helperText}>
//               This platform is specifically for spare parts dealers
//             </Text>
//           </Field>

//           <Field label="Short Shop Description">
//             <View style={styles.textAreaWrapper}>
//               <TextInput
//                 style={styles.textArea}
//                 placeholder="Description your shop, specialties, brands you carry on..."
//                 placeholderTextColor="#7B8880"
//                 multiline
//                 value={description}
//                 onChangeText={(text) =>
//                   text.length <= MAX_DESC && setDescription(text)
//                 }
//               />
//             </View>
//             <View style={styles.descFooterRow}>
//               <Text style={styles.helperText}>
//                 This information will be visible to customers
//               </Text>
//               <Text style={styles.counterText}>
//                 {description.length}/{MAX_DESC}
//               </Text>
//             </View>
//           </Field>

//           <View style={{ height: 32 }} />
//         </ScrollView>

//         <View style={styles.bottomContainer}>
//           <TouchableOpacity
//             style={styles.continueButton}
//             activeOpacity={0.9}
//             onPress={handleContinue}
//           >
//             <Text style={styles.continueButtonText}>Continue</Text>
//           </TouchableOpacity>
//         </View>
//       </View>
//     </SafeAreaView>
//   );
// };

// const Field = ({ label, children, error }) => (
//   <View style={styles.fieldWrapper}>
//     <Text style={styles.fieldLabel}>{label}</Text>
//     {children}
//     {error ? <Text style={styles.errorText}>{error}</Text> : null}
//   </View>
// );

// export default MerchantShopInfoScreen;

// const styles = StyleSheet.create({
//   safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
//   root: { flex: 1, backgroundColor: "#FFFFFF" },
//   progressRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingTop: 6, paddingBottom: 4 },
//   progressSegment: { flex: 1, height: 4, borderRadius: 2, backgroundColor: "#D9E2DC", marginRight: 4 },
//   progressActive: { backgroundColor: "#DC2626" },
//   scrollContent: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 40 },
//   logoWrapper: { alignItems: "center", marginBottom: 18, width: "100%" },
//   title: { fontSize: 18, fontWeight: "700", color: "#0D1210", textAlign: "center", marginBottom: 4 },
//   subtitle: { fontSize: 13, color: "#55625A", textAlign: "center", marginBottom: 24 },
//   fieldWrapper: { marginBottom: 16 },
//   fieldLabel: { fontSize: 13, color: "#0D1210", marginBottom: 6, fontWeight: "500" },
//   input: { borderRadius: 10, borderWidth: 1, borderColor: "#D9E2DC", backgroundColor: "#F5F8F6", paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, color: "#0D1210" },
//   inputError: { borderColor: "#DC2626", borderWidth: 1 },
//   errorText: { color: "#DC2626", fontSize: 11, marginTop: 4 },
//   inputDisabled: { color: "#7B8880" },
//   helperText: { fontSize: 11, color: "#7B8880", marginTop: 4 },
//   textAreaWrapper: { borderRadius: 10, borderWidth: 1, borderColor: "#D9E2DC", backgroundColor: "#F5F8F6", paddingHorizontal: 12, paddingVertical: 8, minHeight: 110 },
//   textArea: { flex: 1, fontSize: 13, color: "#0D1210", textAlignVertical: "top" },
//   descFooterRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 4 },
//   counterText: { fontSize: 11, color: "#7B8880" },
//   bottomContainer: { paddingHorizontal: 16, paddingBottom: 24 },
//   continueButton: { backgroundColor: "#0E7A43", borderRadius: 10, paddingVertical: 14, alignItems: "center" },
//   continueButtonText: { fontSize: 14, fontWeight: "600", color: "#FFFFFF" },
// });


// src/screens/Merchant/MerchantShopInfoScreen.jsx
import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Modal,
  FlatList,
  Image,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import LogoHeader from "../../components/common/LogoHeader";
import { API_BASE_URL as BASE_URL } from "../../config/api";
import { useTranslation } from 'react-i18next';

const MAX_DESC = 500;
const API_BASE_URL = BASE_URL;

const MerchantShopInfoScreen = ({ navigation, route }) => {
  const { merchantData } = route.params || {};
  const { t } = useTranslation();

  const [shopName, setShopName] = useState("");
  const [businessType] = useState("Spare Parts Dealer");
  const [description, setDescription] = useState("");
  
  // ✅ Brands State
  const [brands, setBrands] = useState([]);
  const [selectedBrands, setSelectedBrands] = useState([]); // Array of brand objects
  const [modalVisible, setModalVisible] = useState(false);
  const [loadingBrands, setLoadingBrands] = useState(false);

  const [errors, setErrors] = useState({});

  useEffect(() => {
    fetchBrands();
  }, []);

  const fetchBrands = async () => {
    setLoadingBrands(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/brands`);
      const json = await res.json();
      if (res.ok) {
        console.log(json,'json')
        setBrands(json.brands || []);
      }
    } catch (error) {
      console.error("Failed to fetch brands", error);
    } finally {
      setLoadingBrands(false);
    }
  };

  const toggleBrand = (brand) => {
    setSelectedBrands((prev) => {
      const exists = prev.find((b) => b._id === brand._id);
      if (exists) {
        return prev.filter((b) => b._id !== brand._id);
      } else {
        return [...prev, brand];
      }
    });
    if (errors.brands) setErrors({ ...errors, brands: null });
  };

  const validate = () => {
    let valid = true;
    let newErrors = {};

    if (!shopName.trim()) {
      newErrors.shopName = t('merchant.shop_info.shop_name_required');
      valid = false;
    }

    if (selectedBrands.length === 0) {
      newErrors.brands = t('merchant.shop_info.brands_required');
      valid = false;
    }

    setErrors(newErrors);
    return valid;
  };

  const handleContinue = () => {
    if (validate()) {
      navigation.navigate("MerchantShopModelsYearsScreen", {
        merchantData,
        shopData: {
          shopName,
          businessType,
          shortDescription: description,
          brandIds: selectedBrands.map(b => b._id),
          brandNames: selectedBrands.map(b => b.name).join(", "),
        },
      });
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.root}>
        <View style={styles.progressRow}>
          <View style={[styles.progressSegment, styles.progressActive]} />
          <View style={[styles.progressSegment, styles.progressActive]} />
          <View style={styles.progressSegment} />
          <View style={styles.progressSegment} />
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.logoWrapper}>
            <LogoHeader />
          </View>

          <Text style={styles.title}>{t('merchant.shop_info.title')}</Text>
          <Text style={styles.subtitle}>{t('merchant.shop_info.subtitle')}</Text>

          <Field label={t('merchant.shop_info.shop_name')} error={errors.shopName}>
            <TextInput
              style={[styles.input, errors.shopName && styles.inputError]}
              placeholder={t('merchant.shop_info.shop_name_placeholder')}
              placeholderTextColor="#7B8880"
              value={shopName}
              onChangeText={(text) => {
                setShopName(text);
                if (errors.shopName) setErrors({ ...errors, shopName: null });
              }}
            />
          </Field>

          <Field label={t('merchant.shop_info.business_type')}>
            <TextInput
              style={[styles.input, styles.inputDisabled]}
              value={businessType}
              editable={false}
            />
            <Text style={styles.helperText}>
              {t('merchant.shop_info.business_type_helper')}
            </Text>
          </Field>

          {/* ✅ Brands Dropdown */}
          <Field label={t('merchant.shop_info.supported_brands')} error={errors.brands}>
            <TouchableOpacity
              style={[styles.dropdownBtn, errors.brands && styles.inputError]}
              onPress={() => setModalVisible(true)}
              activeOpacity={0.8}
            >
              <Text 
                style={[
                  styles.dropdownText, 
                  selectedBrands.length === 0 && styles.placeholderText
                ]}
                numberOfLines={1}
              >
                {selectedBrands.length > 0 
                  ? selectedBrands.map(b => b.name).join(", ") 
                  : t('merchant.shop_info.brands_placeholder')}
              </Text>
              <Ionicons name="chevron-down" size={20} color="#55625A" />
            </TouchableOpacity>
          </Field>

          <Field label={t('merchant.shop_info.description')}>
            <View style={styles.textAreaWrapper}>
              <TextInput
                style={styles.textArea}
                placeholder={t('merchant.shop_info.description_placeholder')}
                placeholderTextColor="#7B8880"
                multiline
                value={description}
                onChangeText={(text) =>
                  text.length <= MAX_DESC && setDescription(text)
                }
              />
            </View>
            <View style={styles.descFooterRow}>
              <Text style={styles.helperText}>{t('merchant.shop_info.description_helper')}</Text>
              <Text style={styles.counterText}>
                {description.length}/{MAX_DESC}
              </Text>
            </View>
          </Field>

          <View style={{ height: 32 }} />
        </ScrollView>

        <View style={styles.bottomContainer}>
          <TouchableOpacity
            style={styles.continueButton}
            activeOpacity={0.9}
            onPress={handleContinue}
          >
            <Text style={styles.continueButtonText}>Continue</Text>
          </TouchableOpacity>
        </View>

        {/* ✅ Brand Selection Modal */}
        <Modal
          visible={modalVisible}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setModalVisible(false)}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('merchant.shop_info.select_brands_title')}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Text style={styles.doneText}>{t('common.done')}</Text>
              </TouchableOpacity>
            </View>
            
            {loadingBrands ? (
              <ActivityIndicator style={{ marginTop: 20 }} size="small" color="#0D1210" />
            ) : (
              <FlatList
                data={brands}
                keyExtractor={(item) => item._id}
                contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
                renderItem={({ item }) => {
                  const isSelected = selectedBrands.some(b => b._id === item._id);
                  return (
                    <TouchableOpacity
                      style={[styles.brandItem, isSelected && styles.brandItemSelected]}
                      onPress={() => toggleBrand(item)}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        {item.logo ? (
                          <Image 
                            source={{ uri: `${API_BASE_URL}${item.logo}` }} 
                            style={styles.brandLogo} 
                          />
                        ) : null}
                        <Text style={[styles.brandName, isSelected && styles.brandNameSelected]}>
                          {item.name}
                        </Text>
                      </View>
                      
                      <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                        {isSelected && <Ionicons name="checkmark" size={14} color="#FFF" />}
                      </View>
                    </TouchableOpacity>
                  );
                }}
              />
            )}
          </View>
        </Modal>

      </View>
    </SafeAreaView>
  );
};

const Field = ({ label, children, error }) => (
  <View style={styles.fieldWrapper}>
    <Text style={styles.fieldLabel}>{label}</Text>
    {children}
    {error ? <Text style={styles.errorText}>{error}</Text> : null}
  </View>
);

export default MerchantShopInfoScreen;

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  root: { flex: 1, backgroundColor: "#FFFFFF" },
  progressRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingTop: 6, paddingBottom: 4 },
  progressSegment: { flex: 1, height: 4, borderRadius: 2, backgroundColor: "#D9E2DC", marginRight: 4 },
  progressActive: { backgroundColor: "#DC2626" },
  scrollContent: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 40 },
  logoWrapper: { alignItems: "center", marginBottom: 18, width: "100%" },
  title: { fontSize: 18, fontWeight: "700", color: "#0D1210", textAlign: "center", marginBottom: 4 },
  subtitle: { fontSize: 13, color: "#55625A", textAlign: "center", marginBottom: 24 },
  
  fieldWrapper: { marginBottom: 16 },
  fieldLabel: { fontSize: 13, color: "#0D1210", marginBottom: 6, fontWeight: "500" },
  input: { borderRadius: 10, borderWidth: 1, borderColor: "#D9E2DC", backgroundColor: "#F5F8F6", paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, color: "#0D1210" },
  inputError: { borderColor: "#DC2626", borderWidth: 1 },
  errorText: { color: "#DC2626", fontSize: 11, marginTop: 4 },
  inputDisabled: { color: "#7B8880" },
  helperText: { fontSize: 11, color: "#7B8880", marginTop: 4 },
  
  textAreaWrapper: { borderRadius: 10, borderWidth: 1, borderColor: "#D9E2DC", backgroundColor: "#F5F8F6", paddingHorizontal: 12, paddingVertical: 8, minHeight: 110 },
  textArea: { flex: 1, fontSize: 13, color: "#0D1210", textAlignVertical: "top" },
  descFooterRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 4 },
  counterText: { fontSize: 11, color: "#7B8880" },

  // Dropdown
  dropdownBtn: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderRadius: 10, borderWidth: 1, borderColor: "#D9E2DC", backgroundColor: "#F5F8F6", paddingHorizontal: 12, paddingVertical: 12 },
  dropdownText: { fontSize: 13, color: "#0D1210", flex: 1, marginRight: 8 },
  placeholderText: { color: "#7B8880" },

  // Modal
  modalContent: { flex: 1, backgroundColor: "#FFF", paddingTop: 20 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 16, marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: "700", color: "#0D1210" },
  doneText: { fontSize: 16, fontWeight: "600", color: "#0E7A43" },
  
  brandItem: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: "#EFF4F1" },
  brandItemSelected: { backgroundColor: "#EAF6EF" },
  brandLogo: { width: 24, height: 24, resizeMode: "contain", marginRight: 12 },
  brandName: { fontSize: 14, color: "#29342E" },
  brandNameSelected: { color: "#0D1210", fontWeight: "600" },
  
  checkbox: { width: 20, height: 20, borderRadius: 4, borderWidth: 1, borderColor: "#C6D2CA", alignItems: "center", justifyContent: "center" },
  checkboxSelected: { backgroundColor: "#0E7A43", borderColor: "#0E7A43" },

  bottomContainer: { paddingHorizontal: 16, paddingBottom: 24 },
  continueButton: { backgroundColor: "#0E7A43", borderRadius: 10, paddingVertical: 14, alignItems: "center" },
  continueButtonText: { fontSize: 14, fontWeight: "600", color: "#FFFFFF" },
});