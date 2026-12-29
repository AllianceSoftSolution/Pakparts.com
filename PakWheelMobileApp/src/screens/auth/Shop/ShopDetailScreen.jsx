import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  FlatList,
} from "react-native";
import { Ionicons, Feather, MaterialIcons, FontAwesome5 } from "@expo/vector-icons";
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
// ---------- MOCK DATA (replace with real API data) ----------
const SHOP_DATA = {
  name: "Quick Fix Parts Center",
  owner: {
    name: "Naseeb Zulfiqar",
    avatar:
      "https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=200",
  },
  stats: {
    reviewsCount: 127,
    likes: 345,
    dislikes: 23,
  },
  photos: [
    "https://images.pexels.com/photos/4489737/pexels-photo-4489737.jpeg?auto=compress&cs=tinysrgb&w=600",
    "https://images.pexels.com/photos/4489730/pexels-photo-4489730.jpeg?auto=compress&cs=tinysrgb&w=600",
    "https://images.pexels.com/photos/4489736/pexels-photo-4489736.jpeg?auto=compress&cs=tinysrgb&w=600",
    "https://images.pexels.com/photos/4489732/pexels-photo-4489732.jpeg?auto=compress&cs=tinysrgb&w=600",
  ],
  info: {
    location: "Shop 78, Block C, Industrial Area 1",
    phone: "+971 50 345 6789",
    openingHours: "Sat-Thu: 8AM-7PM",
  },
  supportedBrands: ["Toyota Camry", "Honda"],
  categories: ["Engine Parts", "Transmission", "Cooling System"],
  ratingSummary: {
    Amenities: 4.5,
    Communication: 4.8,
    "Value for Money": 5.0,
    Hygiene: 5.0,
  },
  likes: 345,
  dislikes: 23,
  reviews: [
    {
      id: "1",
      name: "Aayush",
      country: "Pakistan",
      date: "November - 2025",
      isLike: false,
      avatar:
        "https://images.pexels.com/photos/614810/pexels-photo-614810.jpeg?auto=compress&cs=tinysrgb&w=200",
      text:
        "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
    },
    {
      id: "2",
      name: "Aayush",
      country: "Pakistan",
      date: "November - 2025",
      isLike: true,
      avatar:
        "https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=200",
      text:
        "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
    },
  ],
  mapImage:
    "https://images.pexels.com/photos/1252500/pexels-photo-1252500.jpeg?auto=compress&cs=tinysrgb&w=1200",
};

// ---------- ROOT SCREEN ----------
const ShopDetailsScreen = () => {
  const { t } = useTranslation();
  const shop = SHOP_DATA;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <HeaderBar title={t('shop_detail.header')} />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <Text style={styles.shopName}>{shop.name}</Text>

          <OwnerCard owner={shop.owner} stats={shop.stats} />

          <PhotosGrid photos={shop.photos} />

          <InfoSection info={shop.info} />

          <PillsSection title={t('shop_detail.supported_brands')} items={shop.supportedBrands} />

          <PillsSection title={t('shop_detail.categories')} items={shop.categories} />

          <LikesFeedbackSection
            ratingSummary={shop.ratingSummary}
            likes={shop.likes}
            dislikes={shop.dislikes}
            reviews={shop.reviews}
          />

          <MapSection
            mapImage={shop.mapImage}
            owner={shop.owner}
            shopName={shop.name}
          />

          <View style={{ height: 16 }} />
        </ScrollView>

        <BottomActions />
      </View>
    </SafeAreaView>
  );
};

export default ShopDetailsScreen;

// ---------- HEADER ----------
const HeaderBar = ({ title }) => {
  return (
    <View style={styles.headerContainer}>
      <View style={styles.headerLeft}>
        <TouchableOpacity style={styles.circleIconButton}>
          <Ionicons name="chevron-back" size={20} color="#0D1210" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{title}</Text>
      </View>

    <TouchableOpacity style={styles.circleIconButton}>
            <Ionicons name="heart-outline" size={20} color="#0D1210" />
          </TouchableOpacity>
    </View>
  );
};

// ---------- OWNER CARD ----------
const OwnerCard = ({ owner, stats }) => {
  const { t } = useTranslation();
  return (
    <View style={styles.ownerCard}>
      <View style={styles.ownerLeft}>
        <Image source={{ uri: owner.avatar }} style={styles.ownerAvatar} />
        <View>
          <Text style={styles.ownerLabel}>{t('shop_detail.owner_label')}</Text>
          <Text style={styles.ownerName}>{owner.name}</Text>
        </View>
      </View>

      <View style={styles.ownerRight}>
        <Text style={styles.reviewsText}>
          {stats.reviewsCount} · <Text style={styles.reviewsSub}>Reviews</Text>
        </Text>
        <View style={styles.likesRow}>
          <View style={styles.likeItem}>
            <Ionicons name="thumbs-up" size={14} color="#0E7A43" />
            <Text style={styles.likeCount}>{stats.likes}</Text>
          </View>
          <View style={styles.likeItem}>
            <Ionicons name="thumbs-down" size={14} color="#DC2626" />
            <Text style={styles.dislikeCount}>{stats.dislikes}</Text>
          </View>
        </View>
      </View>
    </View>
  );
};

// ---------- PHOTOS GRID ----------
const PhotosGrid = ({ photos }) => {
  return (
    <View style={styles.photosGrid}>
      {photos.map((uri, index) => (
        <Image key={index} source={{ uri }} style={styles.photoItem} />
      ))}
    </View>
  );
};

// ---------- INFORMATION SECTION ----------
const InfoSection = ({ info }) => {
  const { t } = useTranslation();
  return (
    <View style={styles.sectionContainer}>
      <SectionTitle title={t('shop_detail.information')} />
      <View style={styles.infoList}>
        <InfoRow
          icon={<Ionicons name="location-outline" size={18} color="#0D1210" />}
          label={t('shop_detail.location')}
          value={info.location}
        />
        <InfoRow
          icon={<Feather name="phone" size={18} color="#0D1210" />}
          label={t('shop_detail.phone')}
          value={info.phone}
        />
        <InfoRow
          icon={<MaterialIcons name="access-time" size={18} color="#0D1210" />}
          label={t('shop_detail.opening_hours')}
          value={info.openingHours}
        />
      </View>
      <View style={styles.sectionDivider} />
    </View>
  );
};

const InfoRow = ({ icon, label, value }) => {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIconWrapper}>{icon}</View>
      <View style={styles.infoTextWrapper}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
};

// ---------- GENERIC SECTION TITLE ----------
const SectionTitle = ({ title }) => (
  <Text style={styles.sectionTitle}>{title}</Text>
);

// ---------- PILLS SECTION (Brands / Categories) ----------
const PillsSection = ({ title, items }) => (
  <View style={styles.sectionContainer}>
    <SectionTitle title={title} />
    <View style={styles.pillsContainer}>
      {items.map((item, index) => (
        <View key={index} style={styles.pill}>
          <Text style={styles.pillText}>{item}</Text>
        </View>
      ))}
    </View>
    <View style={styles.sectionDivider} />
  </View>
);

// ---------- LIKES & FEEDBACK ----------
const LikesFeedbackSection = ({
  ratingSummary,
  likes,
  dislikes,
  reviews,
}) => {
  const { t } = useTranslation();
  const summaryEntries = Object.entries(ratingSummary);

  return (
    <View style={styles.sectionContainer}>
      <View style={styles.sectionHeaderRow}>
        <SectionTitle title="Likes & Feedback" />
        <TouchableOpacity style={styles.seeAllRow}>
          <Text style={styles.seeAllText}>{t('common.see_all')}</Text>
          <Ionicons name="chevron-forward" size={16} color="#55625A" />
        </TouchableOpacity>
      </View>

      {/* Summary Card */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryLeft}>
          {summaryEntries.map(([label, value]) => (
            <View style={styles.summaryItem} key={label}>
              <Text style={styles.summaryLabel}>{label}</Text>
              <Text style={styles.summaryValue}>{value.toFixed(1)}</Text>
            </View>
          ))}
        </View>

        <View style={styles.summaryRight}>
          <View style={styles.likeItemVertical}>
            <Ionicons name="thumbs-up" size={18} color="#0E7A43" />
            <Text style={styles.likeCount}>{likes}</Text>
          </View>
          <View style={styles.likeItemVertical}>
            <Ionicons name="thumbs-down" size={18} color="#DC2626" />
            <Text style={styles.dislikeCount}>{dislikes}</Text>
          </View>
        </View>
      </View>

      {/* Reviews Carousel */}
      <FlatList
        data={reviews}
        keyExtractor={(item) => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: 16 }}
        ItemSeparatorComponent={() => <View style={{ width: 12 }} />}
        renderItem={({ item }) => <ReviewCard review={item} />}
      />
    </View>
  );
};

const ReviewCard = ({ review }) => {
  return (
    <View style={styles.reviewCard}>
      <View style={styles.reviewHeaderRow}>
        <Image source={{ uri: review.avatar }} style={styles.reviewAvatar} />
        <View style={{ flex: 1 }}>
          <Text style={styles.reviewName}>{review.name}</Text>
          <Text style={styles.reviewCountry}>{review.country}</Text>
        </View>
        <View style={styles.reviewIconWrapper}>
          {review.isLike ? (
            <Ionicons name="thumbs-up" size={16} color="#0E7A43" />
          ) : (
            <Ionicons name="thumbs-down" size={16} color="#DC2626" />
          )}
        </View>
      </View>

      <Text style={styles.reviewDate}>{review.date}</Text>
      <Text style={styles.reviewText} numberOfLines={4}>
        {review.text}
      </Text>
    </View>
  );
};

// ---------- MAP SECTION ----------
const MapSection = ({ mapImage, owner, shopName }) => {
  return (
    <View style={styles.sectionContainer}>
      <SectionTitle title="Location Map View" />

      <View style={styles.mapCard}>
        <Image source={{ uri: mapImage }} style={styles.mapImage} />

        <View style={styles.mapVerifiedBadge}>
          <View style={styles.badgePill}>
            <Ionicons name="checkmark-circle" size={16} color="#0E7A43" />
            <Text style={styles.badgeText}>Verified</Text>
          </View>
        </View>

        <View style={styles.mapOverlay}>
          <View style={styles.mapAvatarWrapper}>
            <Image source={{ uri: owner.avatar }} style={styles.mapAvatar} />
          </View>
          <View style={styles.mapLabel}>
            <Text style={styles.mapLabelText} numberOfLines={1}>
              {shopName}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

// ---------- BOTTOM ACTIONS ----------
const BottomActions = () => {
  return (
    <View style={styles.bottomBar}>
      <TouchableOpacity style={styles.callButton}>
        <FontAwesome5 name="phone-alt" size={16} color="#FFFFFF" />
        <Text style={styles.callButtonText}>Call</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.directionsButton}>
        <Ionicons name="navigate-outline" size={18} color="#0D1210" />
        <Text style={styles.directionsButtonText}>Directions</Text>
      </TouchableOpacity>
    </View>
  );
};

// ---------- STYLES ----------
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },

  // Header
  headerContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
    justifyContent: "space-between",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  circleIconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#EFF4F1",
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    marginLeft: 12,
    fontSize: 20,
    fontWeight: "600",
    color: "#0D1210",
  },

  // Shop name
  shopName: {
    fontSize: 18,
    fontWeight: "600",
    color: "#0D1210",
    marginTop: 8,
    marginBottom: 12,
  },

  // Owner card
  ownerCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  ownerLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  ownerAvatar: {
    width: 46,
    height: 46,
    borderRadius: 12,
    marginRight: 12,
  },
  ownerLabel: {
    fontSize: 12,
    color: "#55625A",
    marginBottom: 2,
  },
  ownerName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#0D1210",
  },
  ownerRight: {
    alignItems: "flex-end",
  },
  reviewsText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#0D1210",
  },
  reviewsSub: {
    color: "#55625A",
  },
  likesRow: {
    flexDirection: "row",
    marginTop: 6,
  },
  likeItem: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: 8,
  },
  likeCount: {
    fontSize: 12,
    color: "#0E7A43",
    marginLeft: 4,
    fontWeight: "600",
  },
  dislikeCount: {
    fontSize: 12,
    color: "#DC2626",
    marginLeft: 4,
    fontWeight: "600",
  },

  // Photos
  photosGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginTop: 16,
  },
  photoItem: {
    width: "48%",
    height: 120,
    borderRadius: 12,
    marginBottom: 8,
  },

  // Sections
  sectionContainer: {
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#0D1210",
    marginBottom: 12,
  },
  sectionDivider: {
    height: 1,
    backgroundColor: "#D9E2DC",
    marginTop: 16,
  },

  // Info
  infoList: {
    marginTop: 4,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  infoIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#EFF4F1",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  infoTextWrapper: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: "#55625A",
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 14,
    color: "#0D1210",
  },

  // Pills
  pillsContainer: {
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

  // Likes & Feedback
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  seeAllRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  seeAllText: {
    fontSize: 13,
    color: "#55625A",
    marginRight: 2,
  },

  summaryCard: {
    marginTop: 12,
    borderRadius: 16,
    backgroundColor: "#EFF4F1",
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  summaryLeft: {
    flex: 1,
  },
  summaryItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: 13,
    color: "#3E4A43",
  },
  summaryValue: {
    fontSize: 13,
    color: "#0D1210",
    fontWeight: "500",
  },
  summaryRight: {
    justifyContent: "center",
    alignItems: "flex-end",
    marginLeft: 16,
  },
  likeItemVertical: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },

  // Reviews
  reviewCard: {
    width: 230,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    padding: 14,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  reviewHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  reviewAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginRight: 10,
  },
  reviewName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#0D1210",
  },
  reviewCountry: {
    fontSize: 11,
    color: "#55625A",
  },
  reviewIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#EFF4F1",
    justifyContent: "center",
    alignItems: "center",
  },
  reviewDate: {
    fontSize: 12,
    color: "#55625A",
    marginTop: 10,
    marginBottom: 6,
  },
  reviewText: {
    fontSize: 12,
    color: "#3E4A43",
    lineHeight: 18,
  },

  // Map
  mapCard: {
    borderRadius: 20,
    overflow: "hidden",
    marginTop: 12,
  },
  mapImage: {
    width: "100%",
    height: 190,
  },
  mapVerifiedBadge: {
    position: "absolute",
    top: 12,
    right: 12,
  },
  badgePill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ECFDF3",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 12,
    color: "#0A5E33",
    marginLeft: 4,
    fontWeight: "500",
  },
  mapOverlay: {
    position: "absolute",
    bottom: 28,
    left: "50%",
    transform: [{ translateX: -70 }],
    alignItems: "center",
  },
  mapAvatarWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "#FFFFFF",
    marginBottom: 6,
  },
  mapAvatar: {
    width: "100%",
    height: "100%",
  },
  mapLabel: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#0A5E33",
    borderRadius: 20,
  },
  mapLabelText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "500",
  },

  // Bottom bar
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#D9E2DC",
  },
  callButton: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "#0E7A43",
    borderRadius: 999,
    paddingVertical: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  callButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
    marginLeft: 8,
  },
  directionsButton: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "#EFF4F1",
    borderRadius: 999,
    paddingVertical: 12,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },
  directionsButtonText: {
    color: "#0D1210",
    fontSize: 15,
    fontWeight: "600",
    marginLeft: 8,
  },
});