import React from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from "react-native";
import { AntDesign, Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

const CARD_W = Math.round(Dimensions.get("window").width * 0.52);

export default function PopularCard({ item , onPress}) {
  const { t } = useTranslation();
  return (
    <TouchableOpacity activeOpacity={0.9} style={[styles.card, { width: CARD_W }]} onPress={() => onPress()}>
      <View style={styles.imageWrap}>
        <Image source={item.image} style={styles.image} />

        {/* ✅ Tick icon (Verified) like Figma */}
        {item?.raw?.documentationStatus === 'verified' ? (
          <View style={styles.tickBadge}>
            <Ionicons name="checkmark-circle-sharp" size={12} color="#FFFFFF" />
          </View>
        ) : null}
      </View>

      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {item.title}
        </Text>

        <View style={styles.row}>
          <AntDesign name="star" size={12} color="#FFC107" />
          <Text style={styles.rating}> {item.rating} </Text>
          <Text style={styles.reviews}>{t('home.near_you_card.review_count', { count: item.reviews })}</Text>
        </View>

        <Text style={styles.years}>{item.years}</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    height: 75,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    marginRight: 12,
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#EFF4F1",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
  },

  imageWrap: {
    width: 70,
    height: 70,
    marginRight: 12,
  },
  image: {
    width: 70,
    height: 70,
    borderRadius: 8,
    resizeMode: "cover",
  },

  // ✅ Tick badge styles (bottom-left over image)
  tickBadge: {
    position: "absolute",
    left: 6,
    bottom: 6,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#1BC35E",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#FFFFFF",
  },

  info: {
    flex: 1,
    justifyContent: "center",
  },
  name: {
    fontSize: 14,
    fontWeight: "600",
    color: "#0D1210",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
  },
  rating: {
    fontSize: 12,
    color: "#0D1210",
    fontWeight: "600",
  },
  reviews: {
    fontSize: 12,
    color: "#9A9A9A",
  },
  years: {
    fontSize: 12,
    color: "#9A9A9A",
    marginTop: 6,
  },
});