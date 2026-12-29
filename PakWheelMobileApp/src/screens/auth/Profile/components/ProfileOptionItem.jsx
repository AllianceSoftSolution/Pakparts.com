import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  Platform,
} from "react-native";
import { Feather } from "@expo/vector-icons";

const ICONS = {
  user: "user",
  bell: "bell",
  sun: "sun",
  logout: "log-out",
};

const ProfileOptionItem = ({
  iconName,
  label,
  onPress,
  switchValue,
  onToggleSwitch,
  isLast = false,
}) => {
  const hasSwitch = typeof switchValue === "boolean";

  const Wrapper = onPress ? TouchableOpacity : View;

  return (
    <Wrapper
      style={[
        styles.row,
        isLast && { borderBottomWidth: 0, marginBottom: 0 },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.left}>
        <View style={styles.iconWrapper}>
          <Feather name={ICONS[iconName]} size={18} color="#0D1210" />
        </View>
        <Text style={styles.label}>{label}</Text>
      </View>

      {/* {!hasSwitch && (
        <Feather name="chevron-right" size={18} color="#C6D2CA" />
      )} */}

      {hasSwitch && (
        <Switch
          value={switchValue}
          onValueChange={onToggleSwitch}
          trackColor={{ false: "#D9E2DC", true: "#B7E1C8" }}
          thumbColor={switchValue ? "#0E7A43" : "#F5F8F6"}
          ios_backgroundColor="#D9E2DC"
        />
      )}
    </Wrapper>
  );
};

export default ProfileOptionItem;

const styles = StyleSheet.create({
  row: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 23,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
    shadowColor: Platform.OS === "ios" ? "#000" : undefined,
    shadowOpacity: Platform.OS === "ios" ? 0.03 : 0,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: Platform.OS === "android" ? 1 : 0,
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  iconWrapper: {
    width: 30,
    alignItems: "center",
    marginRight: 10,
  },
  label: {
    fontSize: 14,
    color: "#0D1210",
  },
});