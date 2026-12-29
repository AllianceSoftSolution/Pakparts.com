// src/screens/auth/Home/components/TopBar.jsx
import React from 'react';
import { View, Text, TextInput, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import NotificationBell from '../../../../components/NotificationBell';
import { useTranslation } from 'react-i18next';

export default function TopBar({
  navigation,
  showFilter = true,
  onFilterIconPress,
  showSearch = true, 
  searchValue = "",
  onSearchChange,
  searchPlaceholder,
}) {
  const { t } = useTranslation();
  const resolvedPlaceholder = searchPlaceholder ?? t('home.search_by_brand_or_model');
  return (
    <View style={styles.row}>
      {showSearch ?  <View style={styles.searchBox}>
        <Image
          source={require('../../../../../assets/images/search.png')}
          style={styles.icon}
        />
        <TextInput
          placeholder={resolvedPlaceholder}
          placeholderTextColor="#9A9A9A"
          style={styles.input}
          value={searchValue}
          onChangeText={onSearchChange}
          returnKeyType="search"
          autoCapitalize="none"
          autoCorrect={false}
        />
        {searchValue?.length > 0 && (
          <TouchableOpacity
            onPress={() => onSearchChange && onSearchChange("")}
            style={styles.clearBtn}
            activeOpacity={0.7}
          >
            <Ionicons name="close-circle" size={18} color="#9A9A9A" />
          </TouchableOpacity>
        )}
      </View> : (
        <View style={{ flex: 1 }} />
      )}

      {showFilter && (
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={onFilterIconPress ? onFilterIconPress : () => console.log("FilterPressed")}
        >
          <Image
            source={require('../../../../../assets/images/filter.png')}
            style={styles.actionIcon}
          />
        </TouchableOpacity>
      )}

      <NotificationBell navigation={navigation} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 46,
    backgroundColor: '#ffffffff',
    borderRadius: 12,
    borderColor: '#C6D2CA',
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  icon: {
    width: 18,
    height: 18,
    marginRight: 8,
    tintColor: '#0E7A43',
  },
  input: {
    flex: 1,
    fontSize: 13,
    color: '#0D1210',
  },
  clearBtn: {
    padding: 4,
    marginLeft: 4,
  },
  iconBtn: {
    marginLeft: 10,
  },
  actionIcon: {
    width: 22,
    height: 22,
    tintColor: '#0D1210',
  },
});
