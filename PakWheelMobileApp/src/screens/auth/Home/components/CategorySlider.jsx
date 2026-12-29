
import { useState } from 'react';
import { ScrollView, TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

const CATEGORY_KEYS = ['all', 'engine', 'brake', 'sets', 'electrical'];

export default function CategorySlider() {
  const [selected, setSelected] = useState('all');
  const { t } = useTranslation();

  const categories = CATEGORY_KEYS.map(key => ({ key, label: t(`home.categories.${key}`) }));

  return (
    <View style={{ marginBottom: 14 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {categories.map((c) => {
          const active = selected === c.key;
          return (
            <TouchableOpacity
              key={c.key}
              onPress={() => setSelected(c.key)}
              activeOpacity={0.8}
              style={[styles.pill, active && styles.pillActive]}
            >
              <Text style={[styles.pillText, active && styles.pillTextActive]}>{c.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: 6 },
  pill: {
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#EFF4F1',
    marginRight: 10,
    backgroundColor: '#f6ebebff',
  },
  pillActive: {
    backgroundColor: '#0D1210',
    borderColor: '#0D1210',
  },
  pillText: {
    fontSize: 13,
    color: '#0D1210',
  },
  pillTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});