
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

// const MerchantCreateAccountScreen = ({navigation}) => {
//   const [fullName, setFullName] = useState("");
//   const [email, setEmail] = useState("");
//   const [phone, setPhone] = useState("+57 315 5507941");
//   const [password, setPassword] = useState("");
//   const [confirmPassword, setConfirmPassword] = useState("");

//   const handleContinue = () => {
//     navigation.navigate('MerchantShopInfoScreen');
//     console.log("Continue pressed");
//   };

//   const handleLogIn = () => {
//     console.log("Log In pressed");
//   };

//   return (
//     <SafeAreaView style={styles.safeArea}>
//       <StatusBar barStyle="dark-content" />
//       <View style={styles.root}>
//         {/* Top progress indicator (4 steps, first active) */}
//         <View style={styles.progressRow}>
//           <View style={[styles.progressSegment, styles.progressActive]} />
//           <View style={styles.progressSegment} />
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
//           <Text style={styles.title}>Create Your Account</Text>
//           <Text style={styles.subtitle}>
//             Set up your seller login credentials
//           </Text>

//           {/* Form fields */}
//           <Field label="Full Name (Owner / Manager)">
//             <TextInput
//               style={styles.input}
//               placeholder="Type here"
//               placeholderTextColor="#7B8880"
//               value={fullName}
//               onChangeText={setFullName}
//             />
//           </Field>

//           <Field label="Email Address">
//             <TextInput
//               style={styles.input}
//               placeholder="Type here"
//               placeholderTextColor="#7B8880"
//               keyboardType="email-address"
//               autoCapitalize="none"
//               value={email}
//               onChangeText={setEmail}
//             />
//           </Field>

//           {/* Phone number */}
//           <Field label="Phone number">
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
//             <Text style={styles.helperText}>
//               This will be your primary contact number
//             </Text>
//           </Field>

//           <Field label="Password">
//             <TextInput
//               style={styles.input}
//               placeholder="Create a strong password"
//               placeholderTextColor="#7B8880"
//               secureTextEntry
//               value={password}
//               onChangeText={setPassword}
//             />
//           </Field>

//           <Field label="Confirm Password">
//             <TextInput
//               style={styles.input}
//               placeholder="Re-enter password"
//               placeholderTextColor="#7B8880"
//               secureTextEntry
//               value={confirmPassword}
//               onChangeText={setConfirmPassword}
//             />
//           </Field>

//           {/* Log in text */}
//           <View style={styles.loginRow}>
//             <Text style={styles.loginText}>You have an account? </Text>
//             <TouchableOpacity onPress={handleLogIn} activeOpacity={0.7}>
//               <Text style={styles.loginLink}>Log In</Text>
//             </TouchableOpacity>
//           </View>

//           {/* Bottom button */}
//           <View style={styles.bottomButtonWrapper}>
//             <TouchableOpacity
//               style={styles.continueButton}
//               onPress={handleContinue}
//               activeOpacity={0.9}
//             >
//               <Text style={styles.continueButtonText}>Continue</Text>
//             </TouchableOpacity>
//           </View>

//           <View style={{ height: 24 }} />
//         </ScrollView>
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

// export default MerchantCreateAccountScreen;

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
//     backgroundColor: "#DC2626", // red accent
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
//     marginBottom: 24,
//   },

//   // Fields
//   fieldWrapper: {
//     marginBottom: 14,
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
//   helperText: {
//     fontSize: 11,
//     color: "#7B8880",
//     marginTop: 4,
//   },

//   // Login text
//   loginRow: {
//     flexDirection: "row",
//     justifyContent: "center",
//     marginTop: 16,
//     marginBottom: 28,
//   },
//   loginText: {
//     fontSize: 13,
//     color: "#55625A",
//   },
//   loginLink: {
//     fontSize: 13,
//     color: "#0E7A43",
//     fontWeight: "600",
//   },

//   // Bottom button
//   bottomButtonWrapper: {
//     paddingHorizontal: 0,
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

// src/screens/Merchant/MerchantCreateAccountScreen.jsx
import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StatusBar,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import LogoHeader from "../../components/common/LogoHeader";
import PhoneInputField, { DEFAULT_COUNTRY } from "../../components/common/PhoneInputField";

const MerchantCreateAccountScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneCountry, setPhoneCountry] = useState(DEFAULT_COUNTRY);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Validation State
  const [errors, setErrors] = useState({});

  const validate = () => {
    let valid = true;
    let newErrors = {};

    if (!fullName.trim()) {
      newErrors.fullName = t('merchant.create_account.full_name_required');
      valid = false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim()) {
      newErrors.email = t('merchant.create_account.email_required');
      valid = false;
    } else if (!emailRegex.test(email)) {
      newErrors.email = t('merchant.create_account.email_invalid');
      valid = false;
    }

    if (!phone.trim()) {
      newErrors.phone = t('merchant.create_account.phone_required');
      valid = false;
    } else if (phone.length < 7 || phone.length > phoneCountry.maxLen) {
      newErrors.phone = t('merchant.create_account.phone_invalid', { maxLen: phoneCountry.maxLen, country: phoneCountry.name });
      valid = false;
    }

    if (!password) {
      newErrors.password = t('merchant.create_account.password_required');
      valid = false;
    } else if (password.length < 6) {
      newErrors.password = t('merchant.create_account.password_min_length');
      valid = false;
    }

    if (password !== confirmPassword) {
      newErrors.confirmPassword = t('merchant.create_account.confirm_password_mismatch');
      valid = false;
    }

    setErrors(newErrors);
    return valid;
  };

  const handleContinue = () => {
    if (validate()) {
      // Pass data to next screen
      navigation.navigate("MerchantShopInfoScreen", {
        merchantData: {
          fullName,
          email,
          phone: `${phoneCountry.dialCode}${phone.trim()}`,
          password,
          confirmPassword,
        },
      });
    }
  };

  const handleLogIn = () => {
    navigation.navigate("Login");
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.root}>
        {/* Progress */}
        <View style={styles.progressRow}>
          <View style={[styles.progressSegment, styles.progressActive]} />
          <View style={styles.progressSegment} />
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

          <Text style={styles.title}>{t('merchant.create_account.title')}</Text>
          <Text style={styles.subtitle}>
            {t('merchant.create_account.subtitle')}
          </Text>

          <Field label={t('merchant.create_account.full_name')} error={errors.fullName}>
            <TextInput
              style={[styles.input, errors.fullName && styles.inputError]}
              placeholder={t('merchant.create_account.full_name_placeholder')}
              placeholderTextColor="#7B8880"
              value={fullName}
              onChangeText={(text) => {
                setFullName(text);
                if (errors.fullName) setErrors({ ...errors, fullName: null });
              }}
            />
          </Field>

          <Field label={t('merchant.create_account.email')} error={errors.email}>
            <TextInput
              style={[styles.input, errors.email && styles.inputError]}
              placeholder={t('merchant.create_account.email_placeholder')}
              placeholderTextColor="#7B8880"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (errors.email) setErrors({ ...errors, email: null });
              }}
            />
          </Field>

          <Field label={t('merchant.create_account.phone')} error={errors.phone}>
            <PhoneInputField
              value={phone}
              onChangeText={(text) => {
                setPhone(text);
                if (errors.phone) setErrors({ ...errors, phone: null });
              }}
              country={phoneCountry}
              onCountryChange={setPhoneCountry}
              hasError={!!errors.phone}
              placeholder={t('merchant.create_account.phone_placeholder')}
            />
            {!errors.phone && (
              <Text style={styles.helperText}>{t('merchant.create_account.phone_helper')}</Text>
            )}
          </Field>

          <Field label={t('merchant.create_account.password')} error={errors.password}>
            <TextInput
              style={[styles.input, errors.password && styles.inputError]}
              placeholder={t('merchant.create_account.password_placeholder')}
              placeholderTextColor="#7B8880"
              secureTextEntry
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errors.password) setErrors({ ...errors, password: null });
              }}
            />
          </Field>

          <Field label={t('merchant.create_account.confirm_password')} error={errors.confirmPassword}>
            <TextInput
              style={[styles.input, errors.confirmPassword && styles.inputError]}
              placeholder={t('merchant.create_account.confirm_password_placeholder')}
              placeholderTextColor="#7B8880"
              secureTextEntry
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                if (errors.confirmPassword) setErrors({ ...errors, confirmPassword: null });
              }}
            />
          </Field>

          <View style={styles.loginRow}>
            <Text style={styles.loginText}>{t('merchant.create_account.you_have_account')}</Text>
            <TouchableOpacity onPress={handleLogIn} activeOpacity={0.7}>
              <Text style={styles.loginLink}>{t('merchant.create_account.log_in')}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.bottomButtonWrapper}>
            <TouchableOpacity
              style={styles.continueButton}
              onPress={handleContinue}
              activeOpacity={0.9}
            >
              <Text style={styles.continueButtonText}>{t('merchant.create_account.button')}</Text>
            </TouchableOpacity>
          </View>

          <View style={{ height: 24 }} />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

// Updated Field Component with Error support
const Field = ({ label, children, error }) => (
  <View style={styles.fieldWrapper}>
    <Text style={styles.fieldLabel}>{label}</Text>
    {children}
    {error ? <Text style={styles.errorText}>{error}</Text> : null}
  </View>
);

export default MerchantCreateAccountScreen;

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#FFFFFF" },
  root: { flex: 1, backgroundColor: "#FFFFFF" },
  progressRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingTop: 6, paddingBottom: 4 },
  progressSegment: { flex: 1, height: 4, borderRadius: 2, backgroundColor: "#D9E2DC", marginRight: 4 },
  progressActive: { backgroundColor: "#DC2626" },
  scrollContent: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 40 },
  logoWrapper: { alignItems: "center", marginBottom: 18 },
  title: { fontSize: 18, fontWeight: "700", color: "#0D1210", textAlign: "center", marginBottom: 4 },
  subtitle: { fontSize: 13, color: "#55625A", textAlign: "center", marginBottom: 24 },
  fieldWrapper: { marginBottom: 14 },
  fieldLabel: { fontSize: 13, color: "#0D1210", marginBottom: 6, fontWeight: "500" },
  input: { borderRadius: 10, borderWidth: 1, borderColor: "#D9E2DC", backgroundColor: "#F5F8F6", paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, color: "#0D1210" },
  inputError: { borderColor: "#DC2626", borderWidth: 1 },
  errorText: { color: "#DC2626", fontSize: 11, marginTop: 4 },
  phoneRow: { flexDirection: "row", alignItems: "center", borderRadius: 10, borderWidth: 1, borderColor: "#D9E2DC", backgroundColor: "#F5F8F6", paddingHorizontal: 10, paddingVertical: 6 },
  countryWrapper: { flexDirection: "row", alignItems: "center" },
  flagBox: { width: 32, height: 24, borderRadius: 4, borderWidth: 1, borderColor: "#D9E2DC", justifyContent: "center", alignItems: "center", backgroundColor: "#FFFFFF" },
  flagText: { fontSize: 16 },
  phoneDivider: { width: 1, height: 26, backgroundColor: "#D9E2DC", marginHorizontal: 10 },
  phoneInput: { flex: 1, fontSize: 13, color: "#0D1210", paddingVertical: 4 },
  helperText: { fontSize: 11, color: "#7B8880", marginTop: 4 },
  loginRow: { flexDirection: "row", justifyContent: "center", marginTop: 16, marginBottom: 28 },
  loginText: { fontSize: 13, color: "#55625A" },
  loginLink: { fontSize: 13, color: "#0E7A43", fontWeight: "600" },
  bottomButtonWrapper: { paddingHorizontal: 0 },
  continueButton: { backgroundColor: "#0E7A43", borderRadius: 10, paddingVertical: 14, alignItems: "center" },
  continueButtonText: { fontSize: 14, fontWeight: "600", color: "#FFFFFF" },
});


