// // src/screens/Profile/EditProfileScreen.jsx
// import React, { useState, useContext, useEffect, useRef } from "react";
// import {
//   View,
//   Text,
//   StyleSheet,
//   TouchableOpacity,
//   TextInput,
//   StatusBar,
//   Alert,
//   ActivityIndicator,
//   Image,
//   Platform,
//   KeyboardAvoidingView,
//   Keyboard,
//   FlatList,
// } from "react-native";
// import { Ionicons, Feather } from "@expo/vector-icons";
// import { useNavigation } from "@react-navigation/native";
// import { SafeAreaView } from "react-native-safe-area-context";
// import * as ImagePicker from "expo-image-picker";
// import { GooglePlacesAutocomplete } from "react-native-google-places-autocomplete";
// import AsyncStorage from "@react-native-async-storage/async-storage";

// import { AuthContext } from "../../../context/AuthContext";
// import { API_BASE_URL } from "../../../config/api"; // Verify this path

// const GOOGLE_PLACES_API_KEY = "AIzaSyD8oFpDVac45sKPLmz6-gax0L_JM-GTLcc"; // Replace with real key

// export default function EditProfileScreen() {
//   const navigation = useNavigation();
//   const { user, updateUser } = useContext(AuthContext);

//   const placesRef = useRef(null);

//   // Form state
//   const [fullName, setFullName] = useState("");
//   const [lastName, setLastName] = useState("");
//   const [email, setEmail] = useState("");
//   const [phone, setPhone] = useState("");
//   const [location, setLocation] = useState("");
//   const [locationCoords, setLocationCoords] = useState(null);
//   const [avatarUri, setAvatarUri] = useState(null);
//   const [avatarFile, setAvatarFile] = useState(null); // File object for upload

//   // UI state
//   const [saving, setSaving] = useState(false);
//   const [isLocationFocused, setIsLocationFocused] = useState(false);

//   // Pre-fill Data
//   useEffect(() => {
//     if (user) {
//       setFullName(user.fullName || "");
//       setLastName(user.lastName || "");
//       setEmail(user.email || "");
//       setPhone(user.phone || "");
//       setLocation(user.location || "");
      
//       // If avatar is a URL, show it. If it's a file path, resolve it.
//       const avatarUrl = user.avatar?.startsWith("http") 
//         ? user.avatar 
//         : user.avatar ? `${API_BASE_URL}${user.avatar}` : null;
      
//       setAvatarUri(avatarUrl);

//       // Pre-fill Google Places
//       if (user.location && placesRef.current) {
//         setTimeout(() => {
//           placesRef.current?.setAddressText(user.location);
//         }, 200);
//       }
//     }
//   }, [user]);

//   const handleLocationSelect = (data, details) => {
//     const address = data.description || data.formatted_address || "";
//     setLocation(address);
//     setIsLocationFocused(false);
//     Keyboard.dismiss();
//     if (details?.geometry?.location) {
//       setLocationCoords({
//         lat: details.geometry.location.lat,
//         lng: details.geometry.location.lng,
//       });
//     }
//   };

//   const handleUploadImage = async () => {
//     const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
//     if (status !== "granted") {
//       Alert.alert("Permission Required", "Please allow access to your library.");
//       return;
//     }
//     pickImage();
//   };

//   const pickImage = async () => {
//     let result = await ImagePicker.launchImageLibraryAsync({
//       mediaTypes: ImagePicker.MediaTypeOptions.Images,
//       allowsEditing: true,
//       aspect: [1, 1],
//       quality: 0.8,
//     });

//     if (!result.canceled && result.assets?.[0]) {
//       const img = result.assets[0];
//       setAvatarUri(img.uri); // Show preview immediately
//       setAvatarFile({
//         uri: img.uri,
//         type: img.mimeType || "image/jpeg",
//         name: `avatar_${Date.now()}.jpg`,
//       });
//     }
//   };

//   const handleSave = async () => {
//     if (!fullName.trim()) return Alert.alert("Error", "First Name is required");
    
//     setSaving(true);
//     try {
//       const token = await AsyncStorage.getItem("authToken");
//       if (!token) throw new Error("Not authenticated");

//       const formData = new FormData();
//       formData.append("fullName", fullName.trim());
//       formData.append("lastName", lastName.trim());
//       formData.append("phone", phone.trim());
//       formData.append("location", location.trim());

//       // If lat/lng available, send them
//       if (locationCoords) {
//         formData.append("latitude", locationCoords.lat.toString());
//         formData.append("longitude", locationCoords.lng.toString());
//       }

//       // If new avatar selected
//       if (avatarFile) {
//         formData.append("avatar", {
//           uri: Platform.OS === 'android' ? avatarFile.uri : avatarFile.uri.replace('file://', ''),
//           type: avatarFile.type,
//           name: avatarFile.name
//         });
//       }

//       // ✅ Call API (Adjust endpoint method if needed: PUT vs PATCH)
//       const res = await fetch(`${API_BASE_URL}/api/users/me`, {
//         method: "PATCH", // or PATCH
//         headers: {
//           "Authorization": `Bearer ${token}`,
//           // "Content-Type": "multipart/form-data" // Often handled automatically
//         },
//         body: formData,
//       });

//       const json = await res.json();

//       if (res.ok) {
//         // ✅ Update Context & Return
//         await updateUser(json.data);
//         Alert.alert("Success", "Profile updated successfully", [
//           { text: "OK", onPress: () => navigation.goBack() }
//         ]);
//       } else {
//         throw new Error(json.message || "Update failed");
//       }
//     } catch (error) {
//       console.error("Update Profile Error:", error);
//       Alert.alert("Error", error.message || "Failed to update profile");
//     } finally {
//       setSaving(false);
//     }
//   };

//   const avatarLetter = fullName ? fullName.charAt(0).toUpperCase() : "U";

//   // Form Header (Stable Component)
//   const renderHeader = (
//     <View style={styles.formContainer}>
//       {/* Avatar */}
//       <View style={styles.avatarRow}>
//         <View style={styles.avatarContainer}>
//           {avatarUri ? (
//             <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
//           ) : (
//             <View style={styles.avatarCircle}>
//               <Text style={styles.avatarText}>{avatarLetter}</Text>
//             </View>
//           )}
//           <TouchableOpacity style={styles.editIconWrapper} onPress={handleUploadImage}>
//             <Feather name="edit-2" size={14} color="#FFFFFF" />
//           </TouchableOpacity>
//         </View>
//         <TouchableOpacity style={styles.uploadButton} onPress={handleUploadImage}>
//           <Text style={styles.uploadButtonText}>{avatarFile ? "Change Image" : "Upload Image"}</Text>
//         </TouchableOpacity>
//       </View>

//       {/* Fields */}
//       <View style={styles.fieldWrapper}>
//         <Text style={styles.fieldLabel}>First Name <Text style={styles.requiredStar}>*</Text></Text>
//         <TextInput style={styles.input} value={fullName} onChangeText={setFullName} placeholder="First Name" />
//       </View>

//       <View style={styles.fieldWrapper}>
//         <Text style={styles.fieldLabel}>Last Name</Text>
//         <TextInput style={styles.input} value={lastName} onChangeText={setLastName} placeholder="Last Name" />
//       </View>

//       <View style={styles.fieldWrapper}>
//         <Text style={styles.fieldLabel}>Email</Text>
//         <TextInput style={[styles.input, styles.disabledInput]} value={email} editable={false} />
//       </View>

//       <View style={styles.fieldWrapper}>
//         <Text style={styles.fieldLabel}>Phone Number</Text>
//         <TextInput style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
//       </View>

//       {/* Location */}
//       <View style={styles.locationLabelRow}>
//         <Ionicons name="location-outline" size={16} color="#0D1210" />
//         <Text style={styles.fieldLabel}> Location</Text>
//       </View>

//       <View style={{ marginBottom: 10, zIndex: 100 }}>
//         <GooglePlacesAutocomplete
//           ref={placesRef}
//           placeholder="Search for your location..."
//           fetchDetails={true}
//           onPress={handleLocationSelect}
//           query={{ key: GOOGLE_PLACES_API_KEY, language: "en" }}
//           onFocus={() => setIsLocationFocused(true)}
//           disableScroll={true}
//           styles={{
//             textInput: styles.input,
//             listView: styles.placesList,
//           }}
//           enablePoweredByContainer={false}
//         />
//       </View>
//     </View>
//   );

//   // Form Footer (Stable Component)
//   const renderFooter = (
//     !isLocationFocused ? (
//       <View style={styles.formContainer}>
//         {location ? (
//           <View style={styles.selectedLocationContainer}>
//             <Ionicons name="checkmark-circle" size={16} color="#0E7A43" />
//             <Text style={styles.selectedLocationText} numberOfLines={2}>{location}</Text>
//             <TouchableOpacity onPress={() => setLocation("")}><Ionicons name="close-circle" size={20} color="#7B8880" /></TouchableOpacity>
//           </View>
//         ) : null}

//         <View style={styles.fieldWrapper}>
//           <Text style={styles.fieldLabel}>Or enter manually</Text>
//           <View style={styles.manualInputWrapper}>
//             <Ionicons name="create-outline" size={20} color="#55625A" style={styles.inputIcon} />
//             <TextInput style={styles.manualInput} value={location} onChangeText={setLocation} placeholder="Manual address" />
//           </View>
//         </View>

//         <View style={styles.buttonsRow}>
//           <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()}>
//             <Text style={styles.cancelButtonText}>Cancel</Text>
//           </TouchableOpacity>
//           <TouchableOpacity style={styles.saveButton} onPress={handleSave} disabled={saving}>
//             {saving ? <ActivityIndicator size="small" color="#FFF" /> : <Text style={styles.saveButtonText}>Save Profile</Text>}
//           </TouchableOpacity>
//         </View>
//         <View style={{ height: 100 }} />
//       </View>
//     ) : <View style={{ height: 300 }} />
//   );

//   return (
//     <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
//       <StatusBar barStyle="dark-content" />
//       <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        
//         <View style={styles.headerContainer}>
//           <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
//             <Ionicons name="chevron-back" size={24} color="#0D1210" />
//           </TouchableOpacity>
//           <Text style={styles.headerTitle}>Edit Profile</Text>
//           <View style={styles.headerSpacer} />
//         </View>
//         <View style={styles.headerDivider} />

//         <FlatList
//           data={[]} 
//           keyExtractor={() => "key"}
//           keyboardShouldPersistTaps="handled"
//           // Pass pre-rendered/stable JSX
//           ListHeaderComponent={renderHeader}
//           ListFooterComponent={renderFooter}
//           contentContainerStyle={styles.listContent}
//           showsVerticalScrollIndicator={false}
//         />
//       </KeyboardAvoidingView>
//     </SafeAreaView>
//   );
// }

// const styles = StyleSheet.create({
//   safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
//   flex: { flex: 1 },
//   headerContainer: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12 },
//   backButton: { width: 40, height: 40, justifyContent: "center", alignItems: "flex-start" },
//   headerTitle: { fontSize: 18, fontWeight: "700", color: "#0D1210" },
//   headerSpacer: { width: 40 },
//   headerDivider: { height: 1, backgroundColor: "#D9E2DC" },
//   formContainer: { paddingHorizontal: 16 },
//   listContent: { paddingBottom: 40 },
  
//   avatarRow: { flexDirection: "row", alignItems: "center", marginTop: 24, marginBottom: 28 },
//   avatarContainer: { width: 100, height: 100, borderRadius: 50, position: "relative", marginRight: 20 },
//   avatarCircle: { width: 100, height: 100, borderRadius: 50, backgroundColor: "#0E7A43", justifyContent: "center", alignItems: "center" },
//   avatarImage: { width: 100, height: 100, borderRadius: 50 },
//   avatarText: { fontSize: 36, fontWeight: "600", color: "#FFFFFF" },
//   editIconWrapper: { position: "absolute", right: 4, bottom: 4, width: 28, height: 28, borderRadius: 14, backgroundColor: "#0D1210", justifyContent: "center", alignItems: "center", borderWidth: 2, borderColor: "#FFFFFF" },
//   uploadButton: { paddingHorizontal: 20, paddingVertical: 12, borderRadius: 24, backgroundColor: "#0E7A43" },
//   uploadButtonText: { color: "#FFFFFF", fontSize: 14, fontWeight: "600" },
  
//   fieldWrapper: { marginBottom: 18 },
//   fieldLabel: { fontSize: 14, color: "#0D1210", marginBottom: 8, fontWeight: "600" },
//   requiredStar: { color: "#EF4444" },
//   input: { borderRadius: 12, borderWidth: 1, borderColor: "#D9E2DC", backgroundColor: "#FFFFFF", paddingHorizontal: 16, paddingVertical: 14, fontSize: 15, color: "#0D1210" },
//   disabledInput: { backgroundColor: "#F5F8F6", color: "#7B8880" },
  
//   locationLabelRow: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
//   placesList: { backgroundColor: "#FFF", borderRadius: 12, borderWidth: 1, borderColor: "#D9E2DC", marginTop: 5, elevation: 5, zIndex: 1000 },
  
//   selectedLocationContainer: { flexDirection: "row", alignItems: "center", marginBottom: 18, padding: 12, backgroundColor: "#F0FDF4", borderRadius: 10, gap: 8 },
//   selectedLocationText: { flex: 1, fontSize: 13, color: "#0E7A43" },
//   manualInputWrapper: { flexDirection: "row", alignItems: "center", borderRadius: 12, borderWidth: 1, borderColor: "#D9E2DC", paddingHorizontal: 12 },
//   inputIcon: { marginRight: 10 },
//   manualInput: { flex: 1, paddingVertical: 14, fontSize: 15 },
  
//   buttonsRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 28, gap: 12 },
//   cancelButton: { flex: 1, borderRadius: 12, borderWidth: 1.5, borderColor: "#0D1210", paddingVertical: 14, alignItems: "center" },
//   cancelButtonText: { fontSize: 15, fontWeight: "600" },
//   saveButton: { flex: 1, borderRadius: 12, paddingVertical: 14, alignItems: "center", backgroundColor: "#0E7A43" },
//   saveButtonText: { fontSize: 15, fontWeight: "600", color: "#FFFFFF" },
// });


// src/screens/Profile/EditProfileScreen.jsx
import React, { useState, useContext, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  StatusBar,
  Alert,
  ActivityIndicator,
  Image,
  Platform,
  KeyboardAvoidingView,
  Keyboard,
  FlatList,
} from "react-native";
import { Ionicons, Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { GooglePlacesAutocomplete } from "react-native-google-places-autocomplete";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { AuthContext } from "../../../context/AuthContext";
import { API_BASE_URL } from "../../../config/api";
import { useTranslation } from "react-i18next";

const GOOGLE_PLACES_API_KEY = "AIzaSyD8oFpDVac45sKPLmz6-gax0L_JM-GTLcc"; // Replace with your key

export default function EditProfileScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { user, updateUser } = useContext(AuthContext);

  const placesRef = useRef(null);

  // Form state
  const [fullName, setFullName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [locationCoords, setLocationCoords] = useState(null);
  const [avatarUri, setAvatarUri] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);

  // UI state
  const [saving, setSaving] = useState(false);
  const [isLocationFocused, setIsLocationFocused] = useState(false);

  // Pre-fill Data
  useEffect(() => {
    if (user) {
      setFullName(user.fullName || "");
      setLastName(user.lastName || "");
      setEmail(user.email || "");
      
      // ✅ Handle Phone: Strip +971 for display
      let rawPhone = user.phone || "";
      if (rawPhone.startsWith("+971")) {
        rawPhone = rawPhone.replace("+971", "");
      }
      setPhone(rawPhone);

      setLocation(user.location || "");
      
      // Handle Avatar
      const avatarUrl = user.avatar?.startsWith("http") 
        ? user.avatar 
        : user.avatar ? `${API_BASE_URL}${user.avatar}` : null;
      
      setAvatarUri(avatarUrl);

      // Pre-fill Google Places
      if (user.location && placesRef.current) {
        setTimeout(() => {
          placesRef.current?.setAddressText(user.location);
        }, 200);
      }
    }
  }, [user]);

  const handleLocationSelect = (data, details) => {
    const address = data.description || data.formatted_address || "";
    setLocation(address);
    setIsLocationFocused(false);
    Keyboard.dismiss();
    if (details?.geometry?.location) {
      setLocationCoords({
        lat: details.geometry.location.lat,
        lng: details.geometry.location.lng,
      });
    }
  };

  const handleUploadImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(t("merchant.upload_documents.permission_needed_title"), t("profile.edit.permission_library"));
      return;
    }
    pickImage();
  };

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets?.[0]) {
      const img = result.assets[0];
      setAvatarUri(img.uri);
      setAvatarFile({
        uri: img.uri,
        type: img.mimeType || "image/jpeg",
        name: `avatar_${Date.now()}.jpg`,
      });
    }
  };

  const handleSave = async () => {
    if (!fullName.trim()) return Alert.alert(t("common.error"), t("auth.register.first_name_required"));
    
    setSaving(true);
    try {
      const token = await AsyncStorage.getItem("authToken");
      if (!token) throw new Error(t("profile.edit.not_authenticated"));

      const formData = new FormData();
      formData.append("fullName", fullName.trim());
      formData.append("lastName", lastName.trim());
      
      // ✅ Prepend +971 before saving
      formData.append("phone", `+971${phone.trim()}`);
      
      formData.append("location", location.trim());

      if (locationCoords) {
        formData.append("latitude", locationCoords.lat.toString());
        formData.append("longitude", locationCoords.lng.toString());
      }

      if (avatarFile) {
        formData.append("avatar", {
          uri: Platform.OS === 'android' ? avatarFile.uri : avatarFile.uri.replace('file://', ''),
          type: avatarFile.type,
          name: avatarFile.name
        });
      }

      const res = await fetch(`${API_BASE_URL}/api/users/me`, {
        method: "PATCH", 
        headers: {
          "Authorization": `Bearer ${token}`,
        },
        body: formData,
      });

      const json = await res.json();

      if (res.ok) {
        await updateUser(json.data || json.user);
        Alert.alert(t("common.success"), t("profile.profile_update_success"), [
          { text: t("common.ok"), onPress: () => navigation.goBack() }
        ]);
      } else {
        throw new Error(json.message || t("profile.edit.update_failed"));
      }
    } catch (error) {
      console.error("Update Profile Error:", error);
      Alert.alert(t("common.error"), error.message || t("profile.profile_update_error"));
    } finally {
      setSaving(false);
    }
  };

  const avatarLetter = fullName ? fullName.charAt(0).toUpperCase() : "U";

  // Form Header
  const renderHeader = (
    <View style={styles.formContainer}>
      <View style={styles.avatarRow}>
        <View style={styles.avatarContainer}>
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
          ) : (
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>{avatarLetter}</Text>
            </View>
          )}
          <TouchableOpacity style={styles.editIconWrapper} onPress={handleUploadImage}>
            <Feather name="edit-2" size={14} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
        <TouchableOpacity style={styles.uploadButton} onPress={handleUploadImage}>
          <Text style={styles.uploadButtonText}>{avatarFile ? "Change Image" : "Upload Image"}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.fieldWrapper}>
        <Text style={styles.fieldLabel}>First Name <Text style={styles.requiredStar}>*</Text></Text>
        <TextInput style={styles.input} value={fullName} onChangeText={setFullName} placeholder="First Name" />
      </View>

      <View style={styles.fieldWrapper}>
        <Text style={styles.fieldLabel}>Last Name</Text>
        <TextInput style={styles.input} value={lastName} onChangeText={setLastName} placeholder="Last Name" />
      </View>

      <View style={styles.fieldWrapper}>
        <Text style={styles.fieldLabel}>Email</Text>
        <TextInput style={[styles.input, styles.disabledInput]} value={email} editable={false} />
      </View>

      {/* ✅ Fixed UAE Phone Number Field */}
      <View style={styles.fieldWrapper}>
        <Text style={styles.fieldLabel}>Phone Number</Text>
        <View style={styles.phoneRow}>
          <View style={styles.countryWrapper}>
            <View style={styles.flagBox}>
              <Text style={styles.flagText}>🇦🇪</Text>
            </View>
            <Text style={styles.countryCode}>+971</Text>
            <View style={styles.phoneDivider} />
          </View>
          <TextInput 
            style={styles.phoneInput} 
            value={phone} 
            onChangeText={setPhone} 
            keyboardType="phone-pad" 
            placeholder="50 123 4567"
            placeholderTextColor="#7B8880"
            maxLength={10}
          />
        </View>
      </View>

      <View style={styles.locationLabelRow}>
        <Ionicons name="location-outline" size={16} color="#0D1210" />
        <Text style={styles.fieldLabel}> Location</Text>
      </View>

      <View style={{ marginBottom: 10, zIndex: 100 }}>
        <GooglePlacesAutocomplete
          ref={placesRef}
          placeholder="Search for your location..."
          fetchDetails={true}
          onPress={handleLocationSelect}
          query={{ key: GOOGLE_PLACES_API_KEY, language: "en" }}
          onFocus={() => setIsLocationFocused(true)}
          disableScroll={true}
          styles={{
            textInput: styles.input,
            listView: styles.placesList,
          }}
          enablePoweredByContainer={false}
        />
      </View>
    </View>
  );

  const renderFooter = (
    !isLocationFocused ? (
      <View style={styles.formContainer}>
        {location ? (
          <View style={styles.selectedLocationContainer}>
            <Ionicons name="checkmark-circle" size={16} color="#0E7A43" />
            <Text style={styles.selectedLocationText} numberOfLines={2}>{location}</Text>
            <TouchableOpacity onPress={() => setLocation("")}><Ionicons name="close-circle" size={20} color="#7B8880" /></TouchableOpacity>
          </View>
        ) : null}

        <View style={styles.fieldWrapper}>
          <Text style={styles.fieldLabel}>Or enter manually</Text>
          <View style={styles.manualInputWrapper}>
            <Ionicons name="create-outline" size={20} color="#55625A" style={styles.inputIcon} />
            <TextInput 
              style={styles.manualInput} 
              value={location} 
              onChangeText={(text) => { setLocation(text); setLocationCoords(null); }} 
              placeholder="Manual address" 
            />
          </View>
        </View>

        <View style={styles.buttonsRow}>
          <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()}>
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.saveButton} onPress={handleSave} disabled={saving}>
            {saving ? <ActivityIndicator size="small" color="#FFF" /> : <Text style={styles.saveButtonText}>Save Profile</Text>}
          </TouchableOpacity>
        </View>
        <View style={{ height: 100 }} />
      </View>
    ) : <View style={{ height: 300 }} />
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.headerContainer}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Ionicons name="chevron-back" size={24} color="#0D1210" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Profile</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.headerDivider} />

        <FlatList
          data={[]} 
          keyExtractor={() => "key"}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={renderHeader}
          ListFooterComponent={renderFooter}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  flex: { flex: 1 },
  headerContainer: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12 },
  backButton: { width: 40, height: 40, justifyContent: "center", alignItems: "flex-start" },
  headerTitle: { fontSize: 18, fontWeight: "700", color: "#0D1210" },
  headerSpacer: { width: 40 },
  headerDivider: { height: 1, backgroundColor: "#D9E2DC" },
  formContainer: { paddingHorizontal: 16 },
  listContent: { paddingBottom: 40 },
  
  avatarRow: { flexDirection: "row", alignItems: "center", marginTop: 24, marginBottom: 28 },
  avatarContainer: { width: 100, height: 100, borderRadius: 50, position: "relative", marginRight: 20 },
  avatarCircle: { width: 100, height: 100, borderRadius: 50, backgroundColor: "#0E7A43", justifyContent: "center", alignItems: "center" },
  avatarImage: { width: 100, height: 100, borderRadius: 50 },
  avatarText: { fontSize: 36, fontWeight: "600", color: "#FFFFFF" },
  editIconWrapper: { position: "absolute", right: 4, bottom: 4, width: 28, height: 28, borderRadius: 14, backgroundColor: "#0D1210", justifyContent: "center", alignItems: "center", borderWidth: 2, borderColor: "#FFFFFF" },
  uploadButton: { paddingHorizontal: 20, paddingVertical: 12, borderRadius: 24, backgroundColor: "#0E7A43" },
  uploadButtonText: { color: "#FFFFFF", fontSize: 14, fontWeight: "600" },
  
  fieldWrapper: { marginBottom: 18 },
  fieldLabel: { fontSize: 14, color: "#0D1210", marginBottom: 8, fontWeight: "600" },
  requiredStar: { color: "#EF4444" },
  input: { borderRadius: 12, borderWidth: 1, borderColor: "#D9E2DC", backgroundColor: "#FFFFFF", paddingHorizontal: 16, paddingVertical: 14, fontSize: 15, color: "#0D1210" },
  disabledInput: { backgroundColor: "#F5F8F6", color: "#7B8880" },
  
  // Phone Row Styles (Matching Merchant)
  phoneRow: { flexDirection: "row", alignItems: "center", borderRadius: 12, borderWidth: 1, borderColor: "#D9E2DC", backgroundColor: "#FFFFFF", paddingHorizontal: 10, paddingVertical: 6 },
  countryWrapper: { flexDirection: "row", alignItems: "center" },
  flagBox: { width: 32, height: 24, borderRadius: 4, borderWidth: 1, borderColor: "#D9E2DC", justifyContent: "center", alignItems: "center", backgroundColor: "#FFFFFF", marginRight: 6 },
  flagText: { fontSize: 16 },
  countryCode: { fontSize: 15, color: "#0D1210", fontWeight: "600" },
  phoneDivider: { width: 1, height: 20, backgroundColor: "#C6D2CA", marginHorizontal: 10 },
  phoneInput: { flex: 1, fontSize: 15, color: "#0D1210", paddingVertical: 8 },

  locationLabelRow: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  placesList: { backgroundColor: "#FFF", borderRadius: 12, borderWidth: 1, borderColor: "#D9E2DC", marginTop: 5, elevation: 5, zIndex: 1000 },
  
  selectedLocationContainer: { flexDirection: "row", alignItems: "center", marginBottom: 18, padding: 12, backgroundColor: "#F0FDF4", borderRadius: 10, gap: 8 },
  selectedLocationText: { flex: 1, fontSize: 13, color: "#0E7A43" },
  manualInputWrapper: { flexDirection: "row", alignItems: "center", borderRadius: 12, borderWidth: 1, borderColor: "#D9E2DC", paddingHorizontal: 12 },
  inputIcon: { marginRight: 10 },
  manualInput: { flex: 1, paddingVertical: 14, fontSize: 15 },
  
  buttonsRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 28, gap: 12 },
  cancelButton: { flex: 1, borderRadius: 12, borderWidth: 1.5, borderColor: "#0D1210", paddingVertical: 14, alignItems: "center" },
  cancelButtonText: { fontSize: 15, fontWeight: "600" },
  saveButton: { flex: 1, borderRadius: 12, paddingVertical: 14, alignItems: "center", backgroundColor: "#0E7A43" },
  saveButtonText: { fontSize: 15, fontWeight: "600", color: "#FFFFFF" },
});