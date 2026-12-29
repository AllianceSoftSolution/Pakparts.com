import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  FlatList,
  StyleSheet,
  Pressable,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

const COUNTRIES = [
  { code: "AE", name: "United Arab Emirates", dialCode: "+971", flag: "🇦🇪", maxLen: 9 },
  { code: "AF", name: "Afghanistan", dialCode: "+93", flag: "🇦🇫", maxLen: 9 },
  { code: "AL", name: "Albania", dialCode: "+355", flag: "🇦🇱", maxLen: 9 },
  { code: "DZ", name: "Algeria", dialCode: "+213", flag: "🇩🇿", maxLen: 9 },
  { code: "AD", name: "Andorra", dialCode: "+376", flag: "🇦🇩", maxLen: 6 },
  { code: "AO", name: "Angola", dialCode: "+244", flag: "🇦🇴", maxLen: 9 },
  { code: "AG", name: "Antigua and Barbuda", dialCode: "+1268", flag: "🇦🇬", maxLen: 7 },
  { code: "AR", name: "Argentina", dialCode: "+54", flag: "🇦🇷", maxLen: 10 },
  { code: "AM", name: "Armenia", dialCode: "+374", flag: "🇦🇲", maxLen: 8 },
  { code: "AU", name: "Australia", dialCode: "+61", flag: "🇦🇺", maxLen: 9 },
  { code: "AT", name: "Austria", dialCode: "+43", flag: "🇦🇹", maxLen: 10 },
  { code: "AZ", name: "Azerbaijan", dialCode: "+994", flag: "🇦🇿", maxLen: 9 },
  { code: "BS", name: "Bahamas", dialCode: "+1242", flag: "🇧🇸", maxLen: 7 },
  { code: "BH", name: "Bahrain", dialCode: "+973", flag: "🇧🇭", maxLen: 8 },
  { code: "BD", name: "Bangladesh", dialCode: "+880", flag: "🇧🇩", maxLen: 10 },
  { code: "BB", name: "Barbados", dialCode: "+1246", flag: "🇧🇧", maxLen: 7 },
  { code: "BY", name: "Belarus", dialCode: "+375", flag: "🇧🇾", maxLen: 10 },
  { code: "BE", name: "Belgium", dialCode: "+32", flag: "🇧🇪", maxLen: 9 },
  { code: "BZ", name: "Belize", dialCode: "+501", flag: "🇧🇿", maxLen: 7 },
  { code: "BJ", name: "Benin", dialCode: "+229", flag: "🇧🇯", maxLen: 8 },
  { code: "BT", name: "Bhutan", dialCode: "+975", flag: "🇧🇹", maxLen: 8 },
  { code: "BO", name: "Bolivia", dialCode: "+591", flag: "🇧🇴", maxLen: 8 },
  { code: "BA", name: "Bosnia and Herzegovina", dialCode: "+387", flag: "🇧🇦", maxLen: 8 },
  { code: "BW", name: "Botswana", dialCode: "+267", flag: "🇧🇼", maxLen: 8 },
  { code: "BR", name: "Brazil", dialCode: "+55", flag: "🇧🇷", maxLen: 11 },
  { code: "BN", name: "Brunei", dialCode: "+673", flag: "🇧🇳", maxLen: 7 },
  { code: "BG", name: "Bulgaria", dialCode: "+359", flag: "🇧🇬", maxLen: 9 },
  { code: "BF", name: "Burkina Faso", dialCode: "+226", flag: "🇧🇫", maxLen: 8 },
  { code: "BI", name: "Burundi", dialCode: "+257", flag: "🇧🇮", maxLen: 8 },
  { code: "KH", name: "Cambodia", dialCode: "+855", flag: "🇰🇭", maxLen: 9 },
  { code: "CM", name: "Cameroon", dialCode: "+237", flag: "🇨🇲", maxLen: 9 },
  { code: "CA", name: "Canada", dialCode: "+1", flag: "🇨🇦", maxLen: 10 },
  { code: "CV", name: "Cape Verde", dialCode: "+238", flag: "🇨🇻", maxLen: 7 },
  { code: "CF", name: "Central African Republic", dialCode: "+236", flag: "🇨🇫", maxLen: 8 },
  { code: "TD", name: "Chad", dialCode: "+235", flag: "🇹🇩", maxLen: 8 },
  { code: "CL", name: "Chile", dialCode: "+56", flag: "🇨🇱", maxLen: 9 },
  { code: "CN", name: "China", dialCode: "+86", flag: "🇨🇳", maxLen: 11 },
  { code: "CO", name: "Colombia", dialCode: "+57", flag: "🇨🇴", maxLen: 10 },
  { code: "KM", name: "Comoros", dialCode: "+269", flag: "🇰🇲", maxLen: 7 },
  { code: "CG", name: "Congo", dialCode: "+242", flag: "🇨🇬", maxLen: 9 },
  { code: "CD", name: "Congo (DRC)", dialCode: "+243", flag: "🇨🇩", maxLen: 9 },
  { code: "CR", name: "Costa Rica", dialCode: "+506", flag: "🇨🇷", maxLen: 8 },
  { code: "CI", name: "Côte d'Ivoire", dialCode: "+225", flag: "🇨🇮", maxLen: 10 },
  { code: "HR", name: "Croatia", dialCode: "+385", flag: "🇭🇷", maxLen: 9 },
  { code: "CU", name: "Cuba", dialCode: "+53", flag: "🇨🇺", maxLen: 8 },
  { code: "CY", name: "Cyprus", dialCode: "+357", flag: "🇨🇾", maxLen: 8 },
  { code: "CZ", name: "Czech Republic", dialCode: "+420", flag: "🇨🇿", maxLen: 9 },
  { code: "DK", name: "Denmark", dialCode: "+45", flag: "🇩🇰", maxLen: 8 },
  { code: "DJ", name: "Djibouti", dialCode: "+253", flag: "🇩🇯", maxLen: 8 },
  { code: "DM", name: "Dominica", dialCode: "+1767", flag: "🇩🇲", maxLen: 7 },
  { code: "DO", name: "Dominican Republic", dialCode: "+1809", flag: "🇩🇴", maxLen: 7 },
  { code: "EC", name: "Ecuador", dialCode: "+593", flag: "🇪🇨", maxLen: 9 },
  { code: "EG", name: "Egypt", dialCode: "+20", flag: "🇪🇬", maxLen: 10 },
  { code: "SV", name: "El Salvador", dialCode: "+503", flag: "🇸🇻", maxLen: 8 },
  { code: "GQ", name: "Equatorial Guinea", dialCode: "+240", flag: "🇬🇶", maxLen: 9 },
  { code: "ER", name: "Eritrea", dialCode: "+291", flag: "🇪🇷", maxLen: 7 },
  { code: "EE", name: "Estonia", dialCode: "+372", flag: "🇪🇪", maxLen: 8 },
  { code: "SZ", name: "Eswatini", dialCode: "+268", flag: "🇸🇿", maxLen: 8 },
  { code: "ET", name: "Ethiopia", dialCode: "+251", flag: "🇪🇹", maxLen: 9 },
  { code: "FJ", name: "Fiji", dialCode: "+679", flag: "🇫🇯", maxLen: 7 },
  { code: "FI", name: "Finland", dialCode: "+358", flag: "🇫🇮", maxLen: 10 },
  { code: "FR", name: "France", dialCode: "+33", flag: "🇫🇷", maxLen: 9 },
  { code: "GA", name: "Gabon", dialCode: "+241", flag: "🇬🇦", maxLen: 8 },
  { code: "GM", name: "Gambia", dialCode: "+220", flag: "🇬🇲", maxLen: 7 },
  { code: "GE", name: "Georgia", dialCode: "+995", flag: "🇬🇪", maxLen: 9 },
  { code: "DE", name: "Germany", dialCode: "+49", flag: "🇩🇪", maxLen: 11 },
  { code: "GH", name: "Ghana", dialCode: "+233", flag: "🇬🇭", maxLen: 9 },
  { code: "GR", name: "Greece", dialCode: "+30", flag: "🇬🇷", maxLen: 10 },
  { code: "GD", name: "Grenada", dialCode: "+1473", flag: "🇬🇩", maxLen: 7 },
  { code: "GT", name: "Guatemala", dialCode: "+502", flag: "🇬🇹", maxLen: 8 },
  { code: "GN", name: "Guinea", dialCode: "+224", flag: "🇬🇳", maxLen: 9 },
  { code: "GW", name: "Guinea-Bissau", dialCode: "+245", flag: "🇬🇼", maxLen: 7 },
  { code: "GY", name: "Guyana", dialCode: "+592", flag: "🇬🇾", maxLen: 7 },
  { code: "HT", name: "Haiti", dialCode: "+509", flag: "🇭🇹", maxLen: 8 },
  { code: "HN", name: "Honduras", dialCode: "+504", flag: "🇭🇳", maxLen: 8 },
  { code: "HK", name: "Hong Kong", dialCode: "+852", flag: "🇭🇰", maxLen: 8 },
  { code: "HU", name: "Hungary", dialCode: "+36", flag: "🇭🇺", maxLen: 9 },
  { code: "IS", name: "Iceland", dialCode: "+354", flag: "🇮🇸", maxLen: 7 },
  { code: "IN", name: "India", dialCode: "+91", flag: "🇮🇳", maxLen: 10 },
  { code: "ID", name: "Indonesia", dialCode: "+62", flag: "🇮🇩", maxLen: 11 },
  { code: "IR", name: "Iran", dialCode: "+98", flag: "🇮🇷", maxLen: 10 },
  { code: "IQ", name: "Iraq", dialCode: "+964", flag: "🇮🇶", maxLen: 10 },
  { code: "IE", name: "Ireland", dialCode: "+353", flag: "🇮🇪", maxLen: 9 },
  { code: "IL", name: "Israel", dialCode: "+972", flag: "🇮🇱", maxLen: 9 },
  { code: "IT", name: "Italy", dialCode: "+39", flag: "🇮🇹", maxLen: 10 },
  { code: "JM", name: "Jamaica", dialCode: "+1876", flag: "🇯🇲", maxLen: 7 },
  { code: "JP", name: "Japan", dialCode: "+81", flag: "🇯🇵", maxLen: 10 },
  { code: "JO", name: "Jordan", dialCode: "+962", flag: "🇯🇴", maxLen: 9 },
  { code: "KZ", name: "Kazakhstan", dialCode: "+7", flag: "🇰🇿", maxLen: 10 },
  { code: "KE", name: "Kenya", dialCode: "+254", flag: "🇰🇪", maxLen: 9 },
  { code: "KI", name: "Kiribati", dialCode: "+686", flag: "🇰🇮", maxLen: 5 },
  { code: "KW", name: "Kuwait", dialCode: "+965", flag: "🇰🇼", maxLen: 8 },
  { code: "KG", name: "Kyrgyzstan", dialCode: "+996", flag: "🇰🇬", maxLen: 9 },
  { code: "LA", name: "Laos", dialCode: "+856", flag: "🇱🇦", maxLen: 10 },
  { code: "LV", name: "Latvia", dialCode: "+371", flag: "🇱🇻", maxLen: 8 },
  { code: "LB", name: "Lebanon", dialCode: "+961", flag: "🇱🇧", maxLen: 8 },
  { code: "LS", name: "Lesotho", dialCode: "+266", flag: "🇱🇸", maxLen: 8 },
  { code: "LR", name: "Liberia", dialCode: "+231", flag: "🇱🇷", maxLen: 8 },
  { code: "LY", name: "Libya", dialCode: "+218", flag: "🇱🇾", maxLen: 9 },
  { code: "LI", name: "Liechtenstein", dialCode: "+423", flag: "🇱🇮", maxLen: 7 },
  { code: "LT", name: "Lithuania", dialCode: "+370", flag: "🇱🇹", maxLen: 8 },
  { code: "LU", name: "Luxembourg", dialCode: "+352", flag: "🇱🇺", maxLen: 9 },
  { code: "MO", name: "Macau", dialCode: "+853", flag: "🇲🇴", maxLen: 8 },
  { code: "MG", name: "Madagascar", dialCode: "+261", flag: "🇲🇬", maxLen: 9 },
  { code: "MW", name: "Malawi", dialCode: "+265", flag: "🇲🇼", maxLen: 9 },
  { code: "MY", name: "Malaysia", dialCode: "+60", flag: "🇲🇾", maxLen: 10 },
  { code: "MV", name: "Maldives", dialCode: "+960", flag: "🇲🇻", maxLen: 7 },
  { code: "ML", name: "Mali", dialCode: "+223", flag: "🇲🇱", maxLen: 8 },
  { code: "MT", name: "Malta", dialCode: "+356", flag: "🇲🇹", maxLen: 8 },
  { code: "MH", name: "Marshall Islands", dialCode: "+692", flag: "🇲🇭", maxLen: 7 },
  { code: "MR", name: "Mauritania", dialCode: "+222", flag: "🇲🇷", maxLen: 8 },
  { code: "MU", name: "Mauritius", dialCode: "+230", flag: "🇲🇺", maxLen: 8 },
  { code: "MX", name: "Mexico", dialCode: "+52", flag: "🇲🇽", maxLen: 10 },
  { code: "FM", name: "Micronesia", dialCode: "+691", flag: "🇫🇲", maxLen: 7 },
  { code: "MD", name: "Moldova", dialCode: "+373", flag: "🇲🇩", maxLen: 8 },
  { code: "MC", name: "Monaco", dialCode: "+377", flag: "🇲🇨", maxLen: 8 },
  { code: "MN", name: "Mongolia", dialCode: "+976", flag: "🇲🇳", maxLen: 8 },
  { code: "ME", name: "Montenegro", dialCode: "+382", flag: "🇲🇪", maxLen: 8 },
  { code: "MA", name: "Morocco", dialCode: "+212", flag: "🇲🇦", maxLen: 9 },
  { code: "MZ", name: "Mozambique", dialCode: "+258", flag: "🇲🇿", maxLen: 9 },
  { code: "MM", name: "Myanmar", dialCode: "+95", flag: "🇲🇲", maxLen: 9 },
  { code: "NA", name: "Namibia", dialCode: "+264", flag: "🇳🇦", maxLen: 9 },
  { code: "NR", name: "Nauru", dialCode: "+674", flag: "🇳🇷", maxLen: 7 },
  { code: "NP", name: "Nepal", dialCode: "+977", flag: "🇳🇵", maxLen: 10 },
  { code: "NL", name: "Netherlands", dialCode: "+31", flag: "🇳🇱", maxLen: 9 },
  { code: "NZ", name: "New Zealand", dialCode: "+64", flag: "🇳🇿", maxLen: 9 },
  { code: "NI", name: "Nicaragua", dialCode: "+505", flag: "🇳🇮", maxLen: 8 },
  { code: "NE", name: "Niger", dialCode: "+227", flag: "🇳🇪", maxLen: 8 },
  { code: "NG", name: "Nigeria", dialCode: "+234", flag: "🇳🇬", maxLen: 10 },
  { code: "KP", name: "North Korea", dialCode: "+850", flag: "🇰🇵", maxLen: 10 },
  { code: "MK", name: "North Macedonia", dialCode: "+389", flag: "🇲🇰", maxLen: 8 },
  { code: "NO", name: "Norway", dialCode: "+47", flag: "🇳🇴", maxLen: 8 },
  { code: "OM", name: "Oman", dialCode: "+968", flag: "🇴🇲", maxLen: 8 },
  { code: "PK", name: "Pakistan", dialCode: "+92", flag: "🇵🇰", maxLen: 10 },
  { code: "PW", name: "Palau", dialCode: "+680", flag: "🇵🇼", maxLen: 7 },
  { code: "PS", name: "Palestine", dialCode: "+970", flag: "🇵🇸", maxLen: 9 },
  { code: "PA", name: "Panama", dialCode: "+507", flag: "🇵🇦", maxLen: 8 },
  { code: "PG", name: "Papua New Guinea", dialCode: "+675", flag: "🇵🇬", maxLen: 8 },
  { code: "PY", name: "Paraguay", dialCode: "+595", flag: "🇵🇾", maxLen: 9 },
  { code: "PE", name: "Peru", dialCode: "+51", flag: "🇵🇪", maxLen: 9 },
  { code: "PH", name: "Philippines", dialCode: "+63", flag: "🇵🇭", maxLen: 10 },
  { code: "PL", name: "Poland", dialCode: "+48", flag: "🇵🇱", maxLen: 9 },
  { code: "PT", name: "Portugal", dialCode: "+351", flag: "🇵🇹", maxLen: 9 },
  { code: "QA", name: "Qatar", dialCode: "+974", flag: "🇶🇦", maxLen: 8 },
  { code: "RO", name: "Romania", dialCode: "+40", flag: "🇷🇴", maxLen: 9 },
  { code: "RU", name: "Russia", dialCode: "+7", flag: "🇷🇺", maxLen: 10 },
  { code: "RW", name: "Rwanda", dialCode: "+250", flag: "🇷🇼", maxLen: 9 },
  { code: "KN", name: "Saint Kitts and Nevis", dialCode: "+1869", flag: "🇰🇳", maxLen: 7 },
  { code: "LC", name: "Saint Lucia", dialCode: "+1758", flag: "🇱🇨", maxLen: 7 },
  { code: "VC", name: "Saint Vincent and the Grenadines", dialCode: "+1784", flag: "🇻🇨", maxLen: 7 },
  { code: "WS", name: "Samoa", dialCode: "+685", flag: "🇼🇸", maxLen: 7 },
  { code: "SM", name: "San Marino", dialCode: "+378", flag: "🇸🇲", maxLen: 10 },
  { code: "ST", name: "São Tomé and Príncipe", dialCode: "+239", flag: "🇸🇹", maxLen: 7 },
  { code: "SA", name: "Saudi Arabia", dialCode: "+966", flag: "🇸🇦", maxLen: 9 },
  { code: "SN", name: "Senegal", dialCode: "+221", flag: "🇸🇳", maxLen: 9 },
  { code: "RS", name: "Serbia", dialCode: "+381", flag: "🇷🇸", maxLen: 9 },
  { code: "SC", name: "Seychelles", dialCode: "+248", flag: "🇸🇨", maxLen: 7 },
  { code: "SL", name: "Sierra Leone", dialCode: "+232", flag: "🇸🇱", maxLen: 8 },
  { code: "SG", name: "Singapore", dialCode: "+65", flag: "🇸🇬", maxLen: 8 },
  { code: "SK", name: "Slovakia", dialCode: "+421", flag: "🇸🇰", maxLen: 9 },
  { code: "SI", name: "Slovenia", dialCode: "+386", flag: "🇸🇮", maxLen: 8 },
  { code: "SB", name: "Solomon Islands", dialCode: "+677", flag: "🇸🇧", maxLen: 7 },
  { code: "SO", name: "Somalia", dialCode: "+252", flag: "🇸🇴", maxLen: 8 },
  { code: "ZA", name: "South Africa", dialCode: "+27", flag: "🇿🇦", maxLen: 9 },
  { code: "KR", name: "South Korea", dialCode: "+82", flag: "🇰🇷", maxLen: 10 },
  { code: "SS", name: "South Sudan", dialCode: "+211", flag: "🇸🇸", maxLen: 9 },
  { code: "ES", name: "Spain", dialCode: "+34", flag: "🇪🇸", maxLen: 9 },
  { code: "LK", name: "Sri Lanka", dialCode: "+94", flag: "🇱🇰", maxLen: 9 },
  { code: "SD", name: "Sudan", dialCode: "+249", flag: "🇸🇩", maxLen: 9 },
  { code: "SR", name: "Suriname", dialCode: "+597", flag: "🇸🇷", maxLen: 7 },
  { code: "SE", name: "Sweden", dialCode: "+46", flag: "🇸🇪", maxLen: 9 },
  { code: "CH", name: "Switzerland", dialCode: "+41", flag: "🇨🇭", maxLen: 9 },
  { code: "SY", name: "Syria", dialCode: "+963", flag: "🇸🇾", maxLen: 9 },
  { code: "TW", name: "Taiwan", dialCode: "+886", flag: "🇹🇼", maxLen: 9 },
  { code: "TJ", name: "Tajikistan", dialCode: "+992", flag: "🇹🇯", maxLen: 9 },
  { code: "TZ", name: "Tanzania", dialCode: "+255", flag: "🇹🇿", maxLen: 9 },
  { code: "TH", name: "Thailand", dialCode: "+66", flag: "🇹🇭", maxLen: 9 },
  { code: "TL", name: "Timor-Leste", dialCode: "+670", flag: "🇹🇱", maxLen: 8 },
  { code: "TG", name: "Togo", dialCode: "+228", flag: "🇹🇬", maxLen: 8 },
  { code: "TO", name: "Tonga", dialCode: "+676", flag: "🇹🇴", maxLen: 7 },
  { code: "TT", name: "Trinidad and Tobago", dialCode: "+1868", flag: "🇹🇹", maxLen: 7 },
  { code: "TN", name: "Tunisia", dialCode: "+216", flag: "🇹🇳", maxLen: 8 },
  { code: "TR", name: "Turkey", dialCode: "+90", flag: "🇹🇷", maxLen: 10 },
  { code: "TM", name: "Turkmenistan", dialCode: "+993", flag: "🇹🇲", maxLen: 8 },
  { code: "TV", name: "Tuvalu", dialCode: "+688", flag: "🇹🇻", maxLen: 6 },
  { code: "UG", name: "Uganda", dialCode: "+256", flag: "🇺🇬", maxLen: 9 },
  { code: "UA", name: "Ukraine", dialCode: "+380", flag: "🇺🇦", maxLen: 9 },
  { code: "US", name: "United States", dialCode: "+1", flag: "🇺🇸", maxLen: 10 },
  { code: "GB", name: "United Kingdom", dialCode: "+44", flag: "🇬🇧", maxLen: 10 },
  { code: "UY", name: "Uruguay", dialCode: "+598", flag: "🇺🇾", maxLen: 8 },
  { code: "UZ", name: "Uzbekistan", dialCode: "+998", flag: "🇺🇿", maxLen: 9 },
  { code: "VU", name: "Vanuatu", dialCode: "+678", flag: "🇻🇺", maxLen: 7 },
  { code: "VA", name: "Vatican City", dialCode: "+379", flag: "🇻🇦", maxLen: 10 },
  { code: "VE", name: "Venezuela", dialCode: "+58", flag: "🇻🇪", maxLen: 10 },
  { code: "VN", name: "Vietnam", dialCode: "+84", flag: "🇻🇳", maxLen: 10 },
  { code: "YE", name: "Yemen", dialCode: "+967", flag: "🇾🇪", maxLen: 9 },
  { code: "ZM", name: "Zambia", dialCode: "+260", flag: "🇿🇲", maxLen: 9 },
  { code: "ZW", name: "Zimbabwe", dialCode: "+263", flag: "🇿🇼", maxLen: 9 },
];

const DEFAULT_COUNTRY = COUNTRIES[0]; // UAE

/**
 * Reusable phone input with country picker.
 *
 * Props:
 *  value        – local number (digits only, no country code)
 *  onChangeText – (digitsOnly: string) => void
 *  country      – current country object  (optional – managed internally if omitted)
 *  onCountryChange – (country) => void    (optional)
 *  error        – error string to show
 *  hasError     – boolean for red border
 */
const PhoneInputField = ({
  value,
  onChangeText,
  country: controlledCountry,
  onCountryChange,
  error,
  hasError,
  placeholder,
}) => {
  const [internalCountry, setInternalCountry] = useState(DEFAULT_COUNTRY);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [search, setSearch] = useState("");

  const country = controlledCountry || internalCountry;

  const handleSelect = (c) => {
    if (onCountryChange) onCountryChange(c);
    else setInternalCountry(c);
    setPickerVisible(false);
    setSearch("");
  };

  const handleTextChange = (text) => {
    // Allow only digits
    const digits = text.replace(/[^0-9]/g, "");
    // Respect country max length
    const trimmed = digits.slice(0, country.maxLen);
    onChangeText(trimmed);
  };

  const filtered = search.trim()
    ? COUNTRIES.filter(
        (c) =>
          c.name.toLowerCase().includes(search.toLowerCase()) ||
          c.dialCode.includes(search) ||
          c.code.toLowerCase().includes(search.toLowerCase())
      )
    : COUNTRIES;

  return (
    <>
      <View style={[styles.phoneRow, hasError && styles.phoneRowError]}>
        {/* Country selector button */}
        <TouchableOpacity
          style={styles.countryBtn}
          onPress={() => setPickerVisible(true)}
          activeOpacity={0.7}
        >
          <View style={styles.flagBox}>
            <Text style={styles.flagText}>{country.flag}</Text>
          </View>
          <Text style={styles.dialCode}>{country.dialCode}</Text>
          <Ionicons name="chevron-down" size={14} color="#55625A" style={{ marginLeft: 2 }} />
        </TouchableOpacity>

        <View style={styles.divider} />

        <TextInput
          style={styles.phoneInput}
          keyboardType="number-pad"
          value={value}
          onChangeText={handleTextChange}
          placeholder={placeholder || "Enter phone number"}
          placeholderTextColor="#7B8880"
          maxLength={country.maxLen}
        />
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      {/* Country picker modal */}
      <Modal visible={pickerVisible} transparent animationType="slide" onRequestClose={() => setPickerVisible(false)}>
        <Pressable style={styles.overlay} onPress={() => { setPickerVisible(false); setSearch(""); }}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Select Country</Text>

            <View style={styles.searchRow}>
              <Ionicons name="search" size={16} color="#7B8880" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search country…"
                placeholderTextColor="#7B8880"
                value={search}
                onChangeText={setSearch}
                autoCorrect={false}
              />
            </View>

            <FlatList
              data={filtered}
              keyExtractor={(item) => item.code}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.countryRow, item.code === country.code && styles.countryRowSelected]}
                  onPress={() => handleSelect(item)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.countryFlag}>{item.flag}</Text>
                  <Text style={styles.countryName}>{item.name}</Text>
                  <Text style={styles.countryDial}>{item.dialCode}</Text>
                  {item.code === country.code && (
                    <Ionicons name="checkmark-circle" size={18} color="#0E7A43" style={{ marginLeft: 6 }} />
                  )}
                </TouchableOpacity>
              )}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
              ListEmptyComponent={<Text style={styles.noResults}>No countries found</Text>}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};

export { COUNTRIES, DEFAULT_COUNTRY };
export default PhoneInputField;

const styles = StyleSheet.create({
  phoneRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#D9E2DC",
    backgroundColor: "#F5F8F6",
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  phoneRowError: { borderColor: "#DC2626" },
  countryBtn: { flexDirection: "row", alignItems: "center", paddingVertical: 4, paddingRight: 4 },
  flagBox: {
    width: 32,
    height: 24,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#D9E2DC",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    marginRight: 6,
  },
  flagText: { fontSize: 16 },
  dialCode: { fontSize: 14, color: "#0D1210", fontWeight: "600" },
  divider: { width: 1, height: 26, backgroundColor: "#C6D2CA", marginHorizontal: 10 },
  phoneInput: { flex: 1, fontSize: 14, color: "#0D1210", paddingVertical: 4 },
  errorText: { color: "#DC2626", fontSize: 11, marginTop: 4 },

  /* Modal */
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.35)", justifyContent: "flex-end" },
  sheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "65%",
    paddingBottom: 30,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#C6D2CA",
    alignSelf: "center",
    marginTop: 10,
    marginBottom: 8,
  },
  sheetTitle: { fontSize: 16, fontWeight: "700", color: "#0D1210", textAlign: "center", marginBottom: 10 },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#D9E2DC",
    backgroundColor: "#F5F8F6",
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: "#0D1210", marginLeft: 8 },
  countryRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  countryRowSelected: { backgroundColor: "#EAF6EF" },
  countryFlag: { fontSize: 22, marginRight: 12 },
  countryName: { flex: 1, fontSize: 14, color: "#0D1210" },
  countryDial: { fontSize: 14, color: "#55625A", fontWeight: "500" },
  separator: { height: 1, backgroundColor: "#EFF4F1", marginHorizontal: 16 },
  noResults: { textAlign: "center", color: "#7B8880", fontSize: 14, paddingVertical: 20 },
});
