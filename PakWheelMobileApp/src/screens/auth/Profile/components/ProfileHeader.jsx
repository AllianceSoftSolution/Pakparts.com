// src/components/profile/ProfileHeader.jsx
import { View, TouchableOpacity, StyleSheet, Image, Text } from "react-native";
import { useTranslation } from "react-i18next";
import NotificationBell from '../../../../components/NotificationBell';

const ProfileHeader = ({navigation,filterIcon = true}) => {
  const { t } = useTranslation();
  return (
    <View style={styles.row}>
        <View style={styles.searchBox}>
          <Text style={styles.title}>{t('profile.title')}</Text>
        </View>

        {filterIcon && (
          <TouchableOpacity style={styles.iconBtn}>
            <Image
              source={require('../../../../../assets/images/filter.png')}
              style={styles.actionIcon}
            />
          </TouchableOpacity>
        )}
  
        <NotificationBell navigation={navigation} size={24} style={styles.iconBtn} />
      </View>
  );
};

export default ProfileHeader;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },
  searchBox: {
    flex: 1,
    paddingHorizontal: 12,
  },
    title: {
    fontSize: 24,
    fontWeight: "600",
    color: "#0D1210",
    marginTop: 16,
    marginBottom: 16,
  },
  icon: {
    width: 20,
    height: 20,
    marginRight: 8,
    tintColor: '#7A7A7A',
  },
  input: {
    flex: 1,
    fontSize: 13,
    color: '#000',
  },
  iconBtn: {
    marginLeft: 20,
  },
  actionIcon: {
    width: 24,
    height: 24,
    tintColor: '#BDBDBD',
  }
})
