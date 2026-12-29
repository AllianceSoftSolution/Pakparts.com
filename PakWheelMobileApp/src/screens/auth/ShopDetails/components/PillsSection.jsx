import React from "react";
import { View, Text, StyleSheet } from "react-native";

const PillsSection = ({ title, items }) => {

  console.log('Items')
  return (
    <View style={styles.section}>
      <Text style={styles.title}>{title}</Text>

      <View style={styles.pills}>
        {items.map((item, idx) => (
          <View key={idx} style={styles.pill}>
            <Text style={styles.pillText}>{item}</Text>
          </View>
        ))}
      </View>

      <View style={styles.divider} />
    </View>
  );
};

export default PillsSection;

const styles = StyleSheet.create({
  section: {
    marginTop: 20,
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    color: "#0D1210",
    marginBottom: 12,
  },
  pills: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#EFF4F1",
    marginRight: 10,
    marginBottom: 10,
  },
  pillText: {
    fontSize: 13,
    color: "#0D1210",
  },
  divider: {
    height: 1,
    backgroundColor: "#D9E2DC",
    marginTop: 16,
  },
});