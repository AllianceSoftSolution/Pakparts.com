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
// import { Ionicons } from "@expo/vector-icons";
// import { SafeAreaView } from "react-native-safe-area-context";
// import LogoHeader from "../../components/common/LogoHeader";

// const MerchantContactAddressScreen = ({navigation}) => {
//   const [phone, setPhone] = useState("+57 315 5507941");
//   const [industrialArea, setIndustrialArea] = useState("");
//   const [fullAddress, setFullAddress] = useState("");

//   const handleContinue = () => {
//     navigation.navigate("MerchantPinLocationScreen");
//     console.log("Continue from Contact & Address");
//   };

//   return (
//     <SafeAreaView style={styles.safeArea}>
//       <StatusBar barStyle="dark-content" />
//       <View style={styles.root}>
//         {/* Progress bar (step 3 – first 2 filled, 3rd current) */}
//        <View style={styles.progressRow}>
//                 <View style={[styles.progressSegment, styles.progressActive]} />
//                 <View style={[styles.progressSegment, styles.progressActiveSecondary]} />
//                 <View style={styles.progressSegment} />
//                 <View style={styles.progressSegment} />
//       </View>

//         <ScrollView
//           style={{ flex: 1 }}
//           contentContainerStyle={styles.scrollContent}
//           keyboardShouldPersistTaps="handled"
//           showsVerticalScrollIndicator={false}
//         >
//           {/* Logo */}
//           <View style={styles.logoWrapper}>
//            <LogoHeader/>
//           </View>

//           {/* Heading */}
//           <Text style={styles.title}>Contact & Address</Text>
//           <Text style={styles.subtitle}>Help customers reach your shop</Text>

//           {/* Contact Phone Number */}
//           <Field label="Contact Phone Number">
//             <View style={styles.phoneRow}>
//               <View style={styles.countryWrapper}>
//                 <View style={styles.flagBox}>
//                   <Text style={styles.flagText}>🇺🇸</Text>
//                 </View>
//                 <Ionicons
//                   name="chevron-down"
//                   size={16}
//                   color="#0D1210"
//                   style={{ marginLeft: 4 }}
//                 />
//               </View>

//               <View style={styles.phoneDivider} />

//               <TextInput
//                 style={styles.phoneInput}
//                 keyboardType="phone-pad"
//                 value={phone}
//                 onChangeText={setPhone}
//               />
//             </View>
//           </Field>

//           {/* Industrial Area Name */}
//           <Field label="Industrial Area Name">
//             <TextInput
//               style={styles.input}
//               placeholder="e.g., Downtown Industrial Zone"
//               placeholderTextColor="#7B8880"
//               value={industrialArea}
//               onChangeText={setIndustrialArea}
//             />
//           </Field>

//           {/* Full Address */}
//           <Field label="Full Address">
//             <TextInput
//               style={styles.input}
//               placeholder="Street, Block, City, Area"
//               placeholderTextColor="#7B8880"
//               value={fullAddress}
//               onChangeText={setFullAddress}
//             />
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

// export default MerchantContactAddressScreen;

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
//     backgroundColor: "#DC2626", // red for completed
//   },
//   progressActiveSecondary: {
//     backgroundColor: "#7B8880", // darker grey for current step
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

//   // Headings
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

//   // Field wrapper
//   fieldWrapper: {
//     marginBottom: 16,
//   },
//   fieldLabel: {
//     fontSize: 13,
//     color: "#0D1210",
//     marginBottom: 6,
//     fontWeight: "500",
//   },

//   // Inputs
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

//   // Phone row
//   phoneRow: {
//     flexDirection: "row",
//     alignItems: "center",
//     borderRadius: 10,
//     borderWidth: 1,
//     borderColor: "#D9E2DC",
//     backgroundColor: "#F5F8F6",
//     paddingHorizontal: 10,
//     paddingVertical: 6,
//   },
//   countryWrapper: {
//     flexDirection: "row",
//     alignItems: "center",
//   },
//   flagBox: {
//     width: 32,
//     height: 24,
//     borderRadius: 4,
//     borderWidth: 1,
//     borderColor: "#D9E2DC",
//     justifyContent: "center",
//     alignItems: "center",
//     backgroundColor: "#FFFFFF",
//   },
//   flagText: {
//     fontSize: 16,
//   },
//   phoneDivider: {
//     width: 1,
//     height: 26,
//     backgroundColor: "#D9E2DC",
//     marginHorizontal: 10,
//   },
//   phoneInput: {
//     flex: 1,
//     fontSize: 13,
//     color: "#0D1210",
//     paddingVertical: 4,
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

// src/screens/Merchant/MerchantContactAddressScreen.jsx
import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  StatusBar,
  Modal,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  LogBox, // ✅ Import LogBox
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { GooglePlacesAutocomplete } from 'react-native-google-places-autocomplete';
import LogoHeader from "../../components/common/LogoHeader";
import PhoneInputField, { DEFAULT_COUNTRY } from "../../components/common/PhoneInputField";
import { API_BASE_URL as BASE_URL } from "../../config/api";

// ✅ Ignore the specific warning caused by Google Places inside ScrollView
LogBox.ignoreLogs(['VirtualizedLists should never be nested']);

const API_BASE_URL = BASE_URL;
const GOOGLE_API_KEY = "AIzaSyD8oFpDVac45sKPLmz6-gax0L_JM-GTLcc"; 

const MerchantContactAddressScreen = ({ navigation, route }) => {
  const { t } = useTranslation();
  const { merchantData, shopData } = route.params || {};

  const [contactPhone, setContactPhone] = useState("");
  const [contactCountry, setContactCountry] = useState(DEFAULT_COUNTRY);
  const [selectedArea, setSelectedArea] = useState(null);
  const [fullAddress, setFullAddress] = useState("");
  const [locationCoords, setLocationCoords] = useState(null);
  const [areas, setAreas] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [loadingAreas, setLoadingAreas] = useState(false);
  const [errors, setErrors] = useState({});
  
  // ✅ Track focus to add padding at bottom when typing
  const [isAddressFocused, setIsAddressFocused] = useState(false);

  useEffect(() => {
    fetchIndustrialAreas();
  }, []);

  const fetchIndustrialAreas = async () => {
    setLoadingAreas(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/industrial-areas`);
      const json = await res.json();
      if (res.ok) {
        setAreas(json.data || []);
      }
    } catch (error) {
      console.error("Failed to fetch areas", error);
    } finally {
      setLoadingAreas(false);
    }
  };

  const validate = () => {
    let valid = true;
    let newErrors = {};

    if (!contactPhone.trim()) {
      newErrors.contactPhone = t('merchant.contact_address.error_phone');
      valid = false;
    } else if (contactPhone.length < 7 || contactPhone.length > contactCountry.maxLen) {
      newErrors.contactPhone = t('merchant.contact_address.error_phone_length', { maxLen: contactCountry.maxLen, country: contactCountry.name });
      valid = false;
    }
    if (!selectedArea) {
      newErrors.industrialAreaName = t('merchant.contact_address.error_area');
      valid = false;
    }
    if (!fullAddress.trim()) {
      newErrors.fullAddress = t('merchant.contact_address.error_address');
      valid = false;
    }

    setErrors(newErrors);
    return valid;
  };

  const handleContinue = () => {
    if (validate()) {
      navigation.navigate("MerchantPinLocationScreen", {
        merchantData,
        shopData: {
          ...shopData,
          contactPhone: `${contactCountry.dialCode}${contactPhone.trim()}`,
          industrialAreaName: selectedArea.name,
          industrialAreaId: selectedArea._id,
          fullAddress,
          location: locationCoords ? {
            type: "Point",
            coordinates: [locationCoords.lng, locationCoords.lat],
            formattedAddress: fullAddress
          } : null
        },
      });
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.root}>
        {/* Progress bar */}
        <View style={styles.progressRow}>
          <View style={[styles.progressSegment, styles.progressActive]} />
          <View style={[styles.progressSegment, styles.progressActive]} />
          <View style={[styles.progressSegment, styles.progressActive]} />
          <View style={styles.progressSegment} />
        </View>

        <KeyboardAvoidingView 
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1 }}
        >
          {/* ✅ Switched back to ScrollView for stable keyboard behavior */}
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.logoWrapper}>
              <LogoHeader />
            </View>

            <Text style={styles.title}>{t('merchant.contact_address.title')}</Text>
            <Text style={styles.subtitle}>{t('merchant.contact_address.subtitle')}</Text>

            {/* 1. Phone Input */}
            <Field label={t('merchant.contact_address.phone')} error={errors.contactPhone}>
              <PhoneInputField
                value={contactPhone}
                onChangeText={(text) => {
                  setContactPhone(text);
                  if (errors.contactPhone) setErrors({ ...errors, contactPhone: null });
                }}
                country={contactCountry}
                onCountryChange={setContactCountry}
                hasError={!!errors.contactPhone}
                placeholder="Enter phone number"
              />
            </Field>

            {/* 2. Industrial Area */}
            <Field label={t('merchant.contact_address.industrial_area')} error={errors.industrialAreaName}>
              <TouchableOpacity
                style={[styles.dropdownBtn, errors.industrialAreaName && styles.inputError]}
                onPress={() => setModalVisible(true)}
                activeOpacity={0.8}
              >
                <Text style={[styles.dropdownText, !selectedArea && styles.placeholderText]}>
                  {selectedArea ? selectedArea.name : t('merchant.contact_address.select_area')}
                </Text>
                <Ionicons name="chevron-down" size={20} color="#55625A" />
              </TouchableOpacity>
            </Field>

            {/* 3. Google Places Address */}
            {/* ✅ zIndex ensures dropdown floats over elements below */}
            <View style={[styles.fieldWrapper, { zIndex: 100 }]}>
              <Text style={styles.fieldLabel}>{t('merchant.contact_address.full_address')}</Text>
              <GooglePlacesAutocomplete
                placeholder="Search street, building, city..."
                onPress={(data, details = null) => {
                  setFullAddress(data.description);
                  setErrors({ ...errors, fullAddress: null });
                  setIsAddressFocused(false);
                  if (details?.geometry?.location) {
                    setLocationCoords({
                      lat: details.geometry.location.lat,
                      lng: details.geometry.location.lng,
                    });
                  }
                }}
                textInputProps={{
                  placeholderTextColor: "#7B8880",
                  value: fullAddress,
                  onChangeText: (text) => setFullAddress(text),
                  onFocus: () => setIsAddressFocused(true),
                  onBlur: () => setIsAddressFocused(false),
                }}
                query={{
                  key: GOOGLE_API_KEY,
                  language: 'en',
                  // components: 'country:ae',
                }}
                fetchDetails={true}
                // ✅ Key props to fix behavior
                disableScroll={true} 
                enablePoweredByContainer={false}
                styles={{
                  textInputContainer: { backgroundColor: 'transparent', padding: 0 },
                  textInput: [styles.input, errors.fullAddress && styles.inputError],
                  listView: {
                    backgroundColor: 'white',
                    borderRadius: 8,
                    elevation: 5,
                    borderColor: '#D9E2DC',
                    borderWidth: 1,
                    marginTop: 5,
                  }
                }}
              />
              {errors.fullAddress && <Text style={styles.errorText}>{errors.fullAddress}</Text>}
            </View>
            
            {/* ✅ Spacer to push content up when keyboard & dropdown open */}
            {isAddressFocused && <View style={{ height: 250 }} />}
            
            {/* Bottom spacer */}
            <View style={{ height: 100 }} />
          </ScrollView>
        </KeyboardAvoidingView>

        <View style={styles.bottomContainer}>
          <TouchableOpacity
            style={styles.continueButton}
            activeOpacity={0.9}
            onPress={handleContinue}
          >
            <Text style={styles.continueButtonText}>{t('merchant.contact_address.button')}</Text>
          </TouchableOpacity>
        </View>

        {/* Modal */}
        <Modal
          visible={modalVisible}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{t('merchant.contact_address.select_area')}</Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Ionicons name="close" size={24} color="#0D1210" />
                </TouchableOpacity>
              </View>
              
              <FlatList
                data={areas}
                // ✅ Robust keyExtractor to fix "Unique Key" error
                keyExtractor={(item, index) => item._id ? item._id.toString() : index.toString()}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.modalItem}
                    onPress={() => {
                      setSelectedArea(item);
                      setErrors({ ...errors, industrialAreaName: null });
                      setModalVisible(false);
                    }}
                  >
                    <Text style={[
                      styles.modalItemText, 
                      selectedArea?._id === item._id && styles.modalItemTextSelected
                    ]}>
                      {item.name}
                    </Text>
                    {selectedArea?._id === item._id && (
                      <Ionicons name="checkmark" size={20} color="#0D1210" />
                    )}
                  </TouchableOpacity>
                )}
                ListEmptyComponent={
                  <Text style={styles.emptyText}>
                    {loadingAreas ? "Loading..." : "No areas found"}
                  </Text>
                }
              />
            </View>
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

export default MerchantContactAddressScreen;

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  root: { flex: 1, backgroundColor: "#FFFFFF" },
  progressRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingTop: 6, paddingBottom: 4 },
  progressSegment: { flex: 1, height: 4, borderRadius: 2, backgroundColor: "#D9E2DC", marginRight: 4 },
  progressActive: { backgroundColor: "#DC2626" },
  scrollContent: { paddingHorizontal: 16, paddingTop: 16 },
  logoWrapper: { alignItems: "center", marginBottom: 18 },
  title: { fontSize: 18, fontWeight: "700", color: "#0D1210", textAlign: "center", marginBottom: 4 },
  subtitle: { fontSize: 13, color: "#55625A", textAlign: "center", marginBottom: 24 },
  fieldWrapper: { marginBottom: 16 },
  fieldLabel: { fontSize: 13, color: "#0D1210", marginBottom: 6, fontWeight: "500" },
  
  input: { borderRadius: 10, borderWidth: 1, borderColor: "#D9E2DC", backgroundColor: "#F5F8F6", paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, color: "#0D1210", height: 45 },
  inputError: { borderColor: "#DC2626", borderWidth: 1 },
  errorText: { color: "#DC2626", fontSize: 11, marginTop: 4 },

  phoneRow: { flexDirection: "row", alignItems: "center", borderRadius: 10, borderWidth: 1, borderColor: "#D9E2DC", backgroundColor: "#F5F8F6", paddingHorizontal: 10, paddingVertical: 6 },
  countryWrapper: { flexDirection: "row", alignItems: "center" },
  flagBox: { width: 32, height: 24, borderRadius: 4, borderWidth: 1, borderColor: "#D9E2DC", justifyContent: "center", alignItems: "center", backgroundColor: "#FFFFFF", marginRight: 6 },
  flagText: { fontSize: 16 },
  countryCode: { fontSize: 13, color: "#0D1210", fontWeight: "600" },
  phoneDivider: { width: 1, height: 20, backgroundColor: "#C6D2CA", marginHorizontal: 10 },
  phoneInput: { flex: 1, fontSize: 13, color: "#0D1210", paddingVertical: 4 },

  dropdownBtn: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderRadius: 10, borderWidth: 1, borderColor: "#D9E2DC", backgroundColor: "#F5F8F6", paddingHorizontal: 12, paddingVertical: 12 },
  dropdownText: { fontSize: 13, color: "#0D1210" },
  placeholderText: { color: "#7B8880" },

  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalContent: { backgroundColor: "white", borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: "60%" },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  modalTitle: { fontSize: 16, fontWeight: "700" },
  modalItem: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: "#EFF4F1", flexDirection: "row", justifyContent: "space-between" },
  modalItemText: { fontSize: 14, color: "#29342E" },
  modalItemTextSelected: { color: "#0D1210", fontWeight: "600" },
  emptyText: { textAlign: "center", padding: 20, color: "#55625A" },

  bottomContainer: { paddingHorizontal: 16, paddingBottom: 24 },
  continueButton: { backgroundColor: "#0E7A43", borderRadius: 10, paddingVertical: 14, alignItems: "center" },
  continueButtonText: { fontSize: 14, fontWeight: "600", color: "#FFFFFF" },
});