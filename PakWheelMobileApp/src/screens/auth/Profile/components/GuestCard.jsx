import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

const GuestCard = ({ onSignInPress }) => {
  const { t } = useTranslation();
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={styles.avatarCircle}>
          <Ionicons name="person-outline" size={26} color="#0E7A43" />
        </View>
        <View style={styles.textWrapper}>
          <Text style={styles.name}>{t('profile.guest_title')}</Text>
          <Text style={styles.subtitle}>{t('profile.guest_subtitle')}</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.button} onPress={onSignInPress}>
        <Text style={styles.buttonText}>{t('profile.guest_sign_in')}</Text>
      </TouchableOpacity>
    </View>
  );
};

export default GuestCard;

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#ffffffff",
    borderRadius: 20,
    paddingTop: 18,
    paddingBottom: 10,
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 25,
    borderWidth: 1.2,
    borderColor: "#B7E1C8",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    marginLeft: 12,
    backgroundColor: "#EAF6EF",
  },
  textWrapper: {
    flex: 1,
    gap:3
  },
  name: {
    fontSize: 16,
    fontWeight: "600",
    color: "#0D1210",
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 12,
    color: "#55625A",
  },
  button: {
    marginTop: 8,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    paddingVertical: 12,
    backgroundColor: "#0E7A43",
    alignItems: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
  creditText: {
    fontSize: 11,
    color: "#7B8880",
    textAlign: "center",
    marginTop: 12,
    marginBottom: 6,
    letterSpacing: 0.3,
  },
});