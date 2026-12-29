import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  StatusBar,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  FlatList,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { GooglePlacesAutocomplete } from "react-native-google-places-autocomplete";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { registerUser } from "../../api/auth.api";
import PhoneInputField, { DEFAULT_COUNTRY } from "../../components/common/PhoneInputField";
import { useTranslation } from "react-i18next";

// ⚠️ Use your key
const GOOGLE_PLACES_API_KEY = "AIzaSyD8oFpDVac45sKPLmz6-gax0L_JM-GTLcc"; 

export default function Register({ navigation }) {
  // Form State
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneCountry, setPhoneCountry] = useState(DEFAULT_COUNTRY);
  const [location, setLocation] = useState("");
  const [locationCoords, setLocationCoords] = useState(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [secure, setSecure] = useState(true);
  const [secureConfirm, setSecureConfirm] = useState(true);

  // Validation State
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState("");

  const { t } = useTranslation();

  // Validation Logic
  const validate = () => {
    let valid = true;
    let newErrors = {};

    if (!firstName.trim()) { newErrors.firstName = t('auth.register.first_name_required'); valid = false; }
    if (!lastName.trim()) { newErrors.lastName = t('auth.register.last_name_required'); valid = false; }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim()) { newErrors.email = t('auth.register.email_required'); valid = false; }
    else if (!emailRegex.test(email)) { newErrors.email = t('auth.register.email_invalid'); valid = false; }

    if (!phone.trim()) { newErrors.phone = t('auth.register.phone_required'); valid = false; }
    else if (phone.length < 7 || phone.length > phoneCountry.maxLen) { newErrors.phone = t('auth.register.phone_invalid', { maxLen: phoneCountry.maxLen, country: phoneCountry.name }); valid = false; }

    if (!location.trim()) { newErrors.location = t('auth.register.location_required'); valid = false; }

    if (!password) { newErrors.password = t('auth.register.password_required'); valid = false; }
    else if (password.length < 6) { newErrors.password = t('auth.register.password_min_length'); valid = false; }

    if (confirmPassword !== password) { newErrors.confirmPassword = t('auth.register.confirm_password_mismatch'); valid = false; }

    setErrors(newErrors);
    return valid;
  };

  const handleContinue = async () => {
    if (loading) return;
    setApiError("");
    if (!validate()) return;

    const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
    const fullPhone = `${phoneCountry.dialCode}${phone.trim()}`;

    const payload = {
      fullName,
      lastName: lastName.trim(),
      email: email.trim(),
      phone: fullPhone,
      location: location.trim(),
      password,
      confirmPassword,
    };

    try {
      setLoading(true);
      const data = await registerUser(payload);

      if (data.token) await AsyncStorage.setItem("authToken", data.token);
      if (data.user) await AsyncStorage.setItem("authUser", JSON.stringify(data.user));

      Alert.alert(
        t('auth.register.success_title'),
        t('auth.register.success_message'),
        [{ text: t('common.ok'), onPress: () => navigation.navigate("Login") }],
        { cancelable: false }
      );
    } catch (err) {
      console.error(err);
      setApiError(err.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  // ✅ Render the entire form as a single item to maintain focus
  const renderForm = () => (
    <View style={styles.formContainer}>
      {/* Logo */}
      <View style={styles.logoWrapper}>
        <Image
          source={require("../../../assets/images/landingScreenTopLogo.png")}
          style={styles.logo}
        />
      </View>

      <Text style={styles.title}>{t('auth.register.title')}</Text>
      <Text style={styles.subtitle}>
        {t('auth.register.subtitle')}
      </Text>

      {apiError ? <Text style={styles.errorTextTop}>{apiError}</Text> : null}

      {/* Name Fields */}
      <Field label={t('auth.register.first_name_label')} error={errors.firstName}>
        <TextInput
          style={[styles.input, errors.firstName && styles.inputError]}
          placeholder={t('auth.register.first_name_placeholder')}
          placeholderTextColor="#7B8880"
          value={firstName}
          onChangeText={(t) => { setFirstName(t); setErrors({ ...errors, firstName: null }); }}
        />
      </Field>

      <Field label={t('auth.register.last_name_label')} error={errors.lastName}>
        <TextInput
          style={[styles.input, errors.lastName && styles.inputError]}
          placeholder={t('auth.register.last_name_placeholder')}
          placeholderTextColor="#7B8880"
          value={lastName}
          onChangeText={(t) => { setLastName(t); setErrors({ ...errors, lastName: null }); }}
        />
      </Field>

      <Field label={t('auth.register.email_label')} error={errors.email}>
        <TextInput
          style={[styles.input, errors.email && styles.inputError]}
          placeholder={t('auth.register.email_placeholder')}
          placeholderTextColor="#7B8880"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={(t) => { setEmail(t); setErrors({ ...errors, email: null }); }}
        />
      </Field>

      {/* Phone */}
      <Field label={t('auth.register.phone_label')} error={errors.phone}>
        <PhoneInputField
          value={phone}
          onChangeText={(t) => { setPhone(t); setErrors({ ...errors, phone: null }); }}
          country={phoneCountry}
          onCountryChange={setPhoneCountry}
          hasError={!!errors.phone}
          placeholder={t('auth.register.phone_placeholder')}
        />
      </Field>

      {/* ✅ Google Places Location - Floating Overlay */}
      {/* zIndex ensures this container sits ABOVE the password fields */}
      <View style={[styles.fieldWrapper, { zIndex: 1000 }]}>
        <Text style={styles.fieldLabel}>{t('auth.register.location_label')}</Text>
        <GooglePlacesAutocomplete
          placeholder={t('auth.register.location_placeholder')}
          onPress={(data, details = null) => {
            setLocation(data.description);
            setErrors({ ...errors, location: null });
            if (details?.geometry?.location) {
              setLocationCoords(details.geometry.location);
            }
          }}
          textInputProps={{
            placeholderTextColor: "#7B8880",
            value: location,
            onChangeText: (t) => setLocation(t),
          }}
          query={{
            key: GOOGLE_PLACES_API_KEY,
            language: "en",
            // components: "country:ae",
          }}
          fetchDetails={true}
          disableScroll={true}
          enablePoweredByContainer={false}
          styles={{
            textInputContainer: { backgroundColor: "transparent", padding: 0 },
            textInput: [styles.input, errors.location && styles.inputError],
            listView: {
              position: 'absolute', // ✅ Absolute positioning for overlay
              top: 55, // Push list down below input
              left: 0,
              right: 0,
              backgroundColor: "white",
              borderRadius: 10,
              elevation: 10, // ✅ High elevation for Android overlay
              zIndex: 2000, // ✅ High zIndex for iOS overlay
              borderColor: "#D9E2DC",
              borderWidth: 1,
            },
          }}
        />
        {errors.location && <Text style={styles.errorText}>{errors.location}</Text>}
      </View>

      {/* 
         Removed the Spacer View here.
         Because listView is absolute, it floats over the content below. 
      */}

      {/* Password Fields */}
      {/* Lower zIndex so location dropdown can float over this */}
      <View style={{ zIndex: 1 }}> 
        <Field label={t('auth.register.password_label')} error={errors.password}>
          <View style={[styles.passwordRow, errors.password && styles.inputError]}>
            <TextInput
              style={styles.passwordInput}
              placeholder={t('auth.register.password_placeholder')}
              placeholderTextColor="#7B8880"
              secureTextEntry={secure}
              value={password}
              onChangeText={(t) => { setPassword(t); setErrors({ ...errors, password: null }); }}
            />
            <TouchableOpacity onPress={() => setSecure(!secure)}>
              <Ionicons name={secure ? "eye-off-outline" : "eye-outline"} size={20} color="#7B8880" />
            </TouchableOpacity>
          </View>
        </Field>

        <Field label={t('auth.register.confirm_password_label')} error={errors.confirmPassword}>
          <View style={[styles.passwordRow, errors.confirmPassword && styles.inputError]}>
            <TextInput
              style={styles.passwordInput}
              placeholder={t('auth.register.confirm_password_placeholder')}
              placeholderTextColor="#7B8880"
              secureTextEntry={secureConfirm}
              value={confirmPassword}
              onChangeText={(t) => { setConfirmPassword(t); setErrors({ ...errors, confirmPassword: null }); }}
            />
            <TouchableOpacity onPress={() => setSecureConfirm(!secureConfirm)}>
              <Ionicons name={secureConfirm ? "eye-off-outline" : "eye-outline"} size={20} color="#7B8880" />
            </TouchableOpacity>
          </View>
        </Field>
      </View>

      {/* Login Link */}
      <View style={styles.loginRow}>
        <Text style={styles.loginText}>{t('auth.register.already_have_account')}</Text>
        <TouchableOpacity onPress={() => navigation.navigate("Login")}>
          <Text style={styles.loginLink}>{t('auth.register.login_link')}</Text>
        </TouchableOpacity>
      </View>

      {/* Continue Button */}
      <TouchableOpacity
        style={styles.continueButton}
        onPress={handleContinue}
        disabled={loading}
      >
        <Text style={styles.continueButtonText}>
          {loading ? t('auth.register.loading_button') : t('auth.register.button')}
        </Text>
      </TouchableOpacity>

      <View style={{ height: 60 }} />
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      <StatusBar barStyle="dark-content" />
      {/* ✅ Correct Keyboard Avoiding Behavior */}
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <FlatList
          data={[{ key: "form" }]}
          keyExtractor={(item) => item.key}
          renderItem={renderForm}
          contentContainerStyle={styles.scrollContent}
          // ✅ Critical: Allows tapping Google Places dropdown items
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const Field = ({ label, children, error }) => (
  <View style={styles.fieldWrapper}>
    <Text style={styles.fieldLabel}>{label}</Text>
    {children}
    {error ? <Text style={styles.errorText}>{error}</Text> : null}
  </View>
);

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  scrollContent: { paddingTop: 20 },
  formContainer: { paddingHorizontal: 24 },
  
  logoWrapper: { alignItems: "center", marginBottom: 24 },
  logo: { width: 180, height: 76, resizeMode: "contain" },
  
  title: { fontSize: 24, fontWeight: "700", color: "#0D1210", textAlign: "center", marginBottom: 8 },
  subtitle: { fontSize: 14, color: "#55625A", textAlign: "center", marginBottom: 32, lineHeight: 20 },
  
  fieldWrapper: { marginBottom: 16 },
  fieldLabel: { fontSize: 14, color: "#0D1210", marginBottom: 8, fontWeight: "500" },
  
  input: { borderRadius: 10, borderWidth: 1, borderColor: "#D9E2DC", backgroundColor: "#FFFFFF", paddingHorizontal: 12, paddingVertical: 12, fontSize: 14, color: "#0D1210" },
  inputError: { borderColor: "#DC2626" },
  errorText: { color: "#DC2626", fontSize: 12, marginTop: 4 },
  errorTextTop: { color: "#DC2626", fontSize: 13, textAlign: "center", marginBottom: 16 },

  // Phone Row (Matched style)
  phoneRow: { flexDirection: "row", alignItems: "center", borderRadius: 10, borderWidth: 1, borderColor: "#D9E2DC", backgroundColor: "#FFFFFF", paddingHorizontal: 10, paddingVertical: 8 },
  countryWrapper: { flexDirection: "row", alignItems: "center" },
  flagBox: { width: 32, height: 24, borderRadius: 4, borderWidth: 1, borderColor: "#D9E2DC", justifyContent: "center", alignItems: "center", backgroundColor: "#FFFFFF", marginRight: 6 },
  flagText: { fontSize: 16 },
  countryCode: { fontSize: 14, color: "#0D1210", fontWeight: "600" },
  phoneDivider: { width: 1, height: 20, backgroundColor: "#C6D2CA", marginHorizontal: 10 },
  phoneInput: { flex: 1, fontSize: 14, color: "#0D1210", paddingVertical: 4 },

  // Password Row
  passwordRow: { flexDirection: "row", alignItems: "center", borderRadius: 10, borderWidth: 1, borderColor: "#D9E2DC", backgroundColor: "#FFFFFF", paddingHorizontal: 12, paddingVertical: 12 },
  passwordInput: { flex: 1, fontSize: 14, color: "#0D1210" },

  loginRow: { flexDirection: "row", justifyContent: "center", marginTop: 16, marginBottom: 28 },
  loginText: { fontSize: 14, color: "#55625A" },
  loginLink: { fontSize: 14, color: "#0E7A43", fontWeight: "600" },

  continueButton: { backgroundColor: "#0E7A43", borderRadius: 10, paddingVertical: 14, alignItems: "center" },
  continueButtonText: { fontSize: 15, fontWeight: "600", color: "#FFFFFF" },
});