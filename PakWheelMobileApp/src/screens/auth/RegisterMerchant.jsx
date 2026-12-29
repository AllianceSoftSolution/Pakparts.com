import {
  View,
  Text,
  StyleSheet,
  Image,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useRef, useState } from 'react';
import IntlPhoneInput from 'react-native-international-phone-number';

export default function RegisterMerchant({ navigation }) {
  const phoneRef = useRef(null);

  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState(null);
  const [secure, setSecure] = useState(true);
  const [secureConfirm, setSecureConfirm] = useState(true);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#fff' }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Logo */}
        <Image
          source={require('../../../assets/images/landingScreenTopLogo.png')}
          style={styles.logo}
        />

        {/* Header */}
        <Text style={styles.title}>Add Your Information</Text>
        <Text style={styles.subtitle}>
         Complete the steps below to become a member
          in Winecrm. We’ll save your progress along the,
          submit it when you’re done.
        </Text>

        <Input label="First Name" placeholder="Type here" />
        <Input label="Last Name" placeholder="Type here" />
        <Input label="Email" placeholder="Type here" keyboard="email-address" />

        {/* Phone Number */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Phone number</Text>

          <View style={styles.phoneWrapper}>
            <IntlPhoneInput
              defaultCountry="US"
              value={phone}
              onChangeText={(text) => setPhone(text)}
              onChangeSelectedCountry={(country) => setCountry(country)}
              placeholder="Phone number"
              containerStyle={{ flex: 1 }}
              phoneInputStyle={styles.phoneInput}
              flagStyle={{ width: 24, height: 16 }}
            />
          </View>
        </View>
        <Input label="Location" placeholder="Type here" />

        {/* <PasswordInput
          label="Password"
          secure={secure}
          toggle={() => setSecure(!secure)}
        />

        <PasswordInput
          label="Confirm Password"
          secure={secureConfirm}
          toggle={() => setSecureConfirm(!secureConfirm)}
        /> */}

        {/* Login link */}
        <View style={styles.loginRow}>
          <Text style={styles.loginText}>You have an account?</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.loginLink}> Log In</Text>
          </TouchableOpacity>
        </View>

        {/* Continue */}
        <TouchableOpacity
          style={styles.continueBtn}
          onPress={() => {
            // const phoneData =
            //   phoneRef.current?.getNumberAfterPossiblyEliminatingZero();
            // console.log({
            //   phone: phoneData?.formattedNumber,
            //   isValid: phoneRef.current?.isValidNumber(phone),
            // });
            navigation.navigate('NotificationPermissionScreen');
          }}
        >
          <Text style={styles.continueText}>Continue</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/* ================= REUSABLE INPUTS ================= */

function Input({ label, placeholder, keyboard }) {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputWrapper}>
        <TextInput
          placeholder={placeholder}
          placeholderTextColor="#A0A0A0"
          style={styles.input}
          keyboardType={keyboard || 'default'}
        />
      </View>
    </View>
  );
}

function PasswordInput({ label, secure, toggle }) {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputWrapper}>
        <TextInput
          placeholder="Enter password here"
          placeholderTextColor="#A0A0A0"
          secureTextEntry={secure}
          style={styles.input}
        />
        <TouchableOpacity onPress={toggle} hitSlop={10}>
          <Image
            source={require('../../../assets/images/notEye.png')}
            style={styles.eyeIcon}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}

/* ================= STYLES ================= */

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 24,
    paddingTop: 85,
    paddingBottom: 40,
  },

  logo: {
    width: 180,
    height: 76,
    resizeMode: 'contain',
    alignSelf: 'center',
    marginBottom: 24,
  },

  title: {
    fontSize: 28,
    fontWeight: '600',
    color: '#0D1210',
    textAlign: 'center',
  },
    phoneWrapper: {
    height: 52,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    borderRadius: 10,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
    phoneInput: {
    flex: 1,
    fontSize: 13,
    color: "#0D1210",
    paddingVertical: 4,
  },

  subtitle: {
    fontSize: 17,
    color: '#9A9A9A',
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 32,
    lineHeight: 20,
  },

  inputGroup: {
    marginBottom: 18,
  },

  label: {
    fontSize: 14,
    color: '#0D1210',
    marginBottom: 6,
  },

  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    paddingHorizontal: 12,
    backgroundColor: '#fff',
  },

  input: {
    flex: 1,
    fontSize: 14,
    color: '#000',
  },

  eyeIcon: {
    width: 20,
    height: 20,
    tintColor: '#9A9A9A',
  },

  phoneWrapper: {
    width: '100%',
    height: 52,
    borderRadius: 10,
    // borderWidth: 1,
    borderColor: '#E5E5E5',
    backgroundColor: '#fff',
  },

  phoneTextContainer: {
    paddingVertical: 0,
    borderRadius: 10,
    backgroundColor: '#fff',
  },

  phoneInput: {
    height: 52,
    fontSize: 14,
    color: '#8e7777ff',
  },

  codeText: {
    fontSize: 14,
    color: '#8e7777ff',
  },

  flagButton: {
    borderRightWidth: 1,
    borderColor: '#E5E5E5',
    paddingLeft: 8,
  },

  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginVertical: 24,
  },

  loginText: {
    fontSize: 13,
    color: '#7A7A7A',
  },

  loginLink: {
    fontSize: 13,
    color: '#0E7A43',
    fontWeight: '500',
  },

  continueBtn: {
    height: 54,
    backgroundColor: '#000',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },

  continueText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '500',
  },
});

