// import React from "react";
// import {
//   View,
//   Text,
//   StyleSheet,
//   FlatList,
//   Image,
//   Dimensions,
//   TouchableOpacity,
// } from "react-native";
// import { Ionicons } from "@expo/vector-icons";

// const { width: SCREEN_WIDTH } = Dimensions.get("window");

// const LikesFeedbackCard = ({ ratingSummary, likes, dislikes, reviews, navigation ,shopId,shopName}) => {
//   const summaryEntries = Object.entries(ratingSummary);
//   return (
//     <View style={styles.section}>
//       <TouchableOpacity style={styles.headerRow} onPress= { () => {
//         navigation.navigate('ShopLikesReviewsScreen', {
//                 shopId: shopId,
//                 shopName: shopName,
//               })
//       }}>
//         <Text style={styles.sectionTitle}>Likes & Feedback</Text>
//         <View style={styles.seeAllRow}>
//           <Text style={styles.seeAllText}>See all</Text>
//           <Ionicons name="chevron-forward" size={16} color="#55625A" />
//         </View>
//       </TouchableOpacity>

//       {/* Whole area in one grey card */}
//       <View style={styles.card}>
//         {/* Summary + likes/dislikes row */}
//         <View style={styles.summaryRow}>
//           <View style={styles.summaryLeft}>
//             {summaryEntries.map(([label, value]) => (
//               <View key={label} style={styles.summaryItem}>
//                 <Text style={styles.summaryLabel}>{label}</Text>
//                 <Text style={styles.summaryValue}>{value.toFixed(1)}</Text>
//               </View>
//             ))}
//           </View>

//           <View style={styles.likeRow}>
//             <View style={styles.likeItem}>
//               <Ionicons name="thumbs-up" size={18} color="#0E7A43" />
//               <Text style={styles.likeText}>{likes}</Text>
//             </View>
//             <View style={styles.likeItem}>
//               <Ionicons name="thumbs-down" size={18} color="#DC2626" />
//               <Text style={styles.dislikeText}>{dislikes}</Text>
//             </View>
//           </View>
//         </View>

//         <View style={styles.cardDivider} />

//         {/* Reviews inside same card */}
//         <FlatList
//           horizontal
//           data={reviews}
//           keyExtractor={(item) => item.id}
//           showsHorizontalScrollIndicator={false}
//           ItemSeparatorComponent={() => <View style={{ width: 12 }} />}
//           renderItem={({ item }) => <ReviewCard review={item} />}
//         />
//       </View>
//     </View>
//   );
// };

// const ReviewCard = ({ review }) => {
//   const cardWidth = SCREEN_WIDTH * 0.7;

//   return (
//     <View style={[styles.reviewCard, { width: cardWidth }]}>
//       <View style={styles.reviewHeaderRow}>
//         <Image source={{ uri: review.avatar }} style={styles.reviewAvatar} />
//         <View style={{ flex: 1 }}>
//           <Text style={styles.reviewName}>{review.name}</Text>
//           <Text style={styles.reviewCountry}>{review.country}</Text>
//         </View>
//         <View style={styles.reviewIconWrapper}>
//           {review.isLike ? (
//             <Ionicons name="thumbs-up" size={16} color="#0E7A43" />
//           ) : (
//             <Ionicons name="thumbs-down" size={16} color="#DC2626" />
//           )}
//         </View>
//       </View>

//       <Text style={styles.reviewDate}>{review.date}</Text>
//       <Text style={styles.reviewText} numberOfLines={4}>
//         {review.text}
//       </Text>
//     </View>
//   );
// };

// export default LikesFeedbackCard;

// const styles = StyleSheet.create({
//   section: {
//     marginTop: 20,
//   },
//   headerRow: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//     marginBottom: 8,
//   },
//   sectionTitle: {
//     fontSize: 16,
//     fontWeight: "600",
//     color: "#0D1210",
//   },
//   seeAllRow: {
//     flexDirection: "row",
//     alignItems: "center",
//   },
//   seeAllText: {
//     fontSize: 13,
//     color: "#55625A",
//     marginRight: 2,
//   },

//   card: {
//     backgroundColor: "#EFF4F1",
//     borderRadius: 16,
//     paddingHorizontal: 14,
//     paddingVertical: 12,
//   },
//   summaryRow: {
//     flexDirection: "row",
//   },
//   summaryLeft: {
//     flex: 1,
//   },
//   summaryItem: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     marginBottom: 4,
//   },
//   summaryLabel: {
//     fontSize: 13,
//     color: "#3E4A43",
//   },
//   summaryValue: {
//     fontSize: 13,
//     color: "#0D1210",
//     fontWeight: "500",
//   },

//   likeRow: {
//     justifyContent: "center",
//     alignItems: "flex-start",
//     gap: 4,
//     flexDirection: "row",
//     marginLeft: 12,
//   },
//   likeItem: {
//     flexDirection: "row",
//     alignItems: "center",
//     marginBottom: 4,
//   },
//   likeText: {
//     fontSize: 13,
//     color: "#0E7A43",
//     fontWeight: "600",
//     marginLeft: 4,
//   },
//   dislikeText: {
//     fontSize: 13,
//     color: "#DC2626",
//     fontWeight: "600",
//     marginLeft: 4,
//   },

//   cardDivider: {
//     height: 1,
//     backgroundColor: "#D9E2DC",
//     marginVertical: 10,
//   },

//   reviewCard: {
//     borderRadius: 14,
//     backgroundColor: "#FFFFFF",
//     padding: 12,
//     shadowColor: "#000",
//     shadowOpacity: 0.04,
//     shadowRadius: 4,
//     shadowOffset: { width: 0, height: 2 },
//     elevation: 1,
//   },
//   reviewHeaderRow: {
//     flexDirection: "row",
//     alignItems: "center",
//   },
//   reviewAvatar: {
//     width: 36,
//     height: 36,
//     borderRadius: 18,
//     marginRight: 10,
//   },
//   reviewName: {
//     fontSize: 14,
//     fontWeight: "600",
//     color: "#0D1210",
//   },
//   reviewCountry: {
//     fontSize: 11,
//     color: "#55625A",
//   },
//   reviewIconWrapper: {
//     width: 28,
//     height: 28,
//     borderRadius: 14,
//     backgroundColor: "#EFF4F1",
//     justifyContent: "center",
//     alignItems: "center",
//   },
//   reviewDate: {
//     fontSize: 12,
//     color: "#55625A",
//     marginTop: 8,
//     marginBottom: 4,
//   },
//   reviewText: {
//     fontSize: 12,
//     color: "#3E4A43",
//     lineHeight: 18,
//   },
// });


// src/screens/ShopDetails/components/LikesFeedbackCard.jsx
import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Image, Dimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

const LikesFeedbackCard = ({ 
  ratingSummary, 
  likes, 
  dislikes, 
  reviews, 
  shopId, 
  shopName,
  navigation 
}) => {
  const { t } = useTranslation();
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerRow}>
        <Text style={styles.title}>{t('shop_detail.likes_feedback_title')}</Text>
        <TouchableOpacity 
          onPress={() => navigation.navigate("ShopLikesReviewsScreen", { shopId, shopName })}
          activeOpacity={0.7}
          style={styles.seeAllBtn}
        >
          <Text style={styles.seeAllText}>{t('common.see_all')}</Text>
          <Ionicons name="chevron-forward" size={16} color="#55625A" />
        </TouchableOpacity>
      </View>

      {/* Summary Box */}
      <View style={styles.summaryBox}>
        {/* Left: Ratings List */}
        <View style={styles.ratingsList}>
          {Object.entries(ratingSummary).map(([key, val]) => (
            <View key={key} style={styles.ratingRow}>
              <Text style={styles.ratingLabel}>{key}</Text>
              <Text style={styles.ratingValue}>{val.toFixed(1)}</Text>
            </View>
          ))}
        </View>

        {/* Right: ✅ Likes/Dislikes Totals */}
        <View style={styles.thumbsColumn}>
          <View style={styles.thumbItem}>
            <Ionicons name="thumbs-up" size={20} color="#0E7A43" />
            <Text style={styles.thumbCount}>{likes || 0}</Text>
          </View>
          <View style={styles.thumbItem}>
            <Ionicons name="thumbs-down" size={20} color="#DC2626" />
            <Text style={styles.dislikeCount}>{dislikes || 0}</Text>
          </View>
        </View>
      </View>

      <View style={styles.cardDivider} />

      {/* Review List */}
      {reviews && reviews.length > 0 && (
        <FlatList
          data={reviews}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item, index) => item._id || index.toString()}
          contentContainerStyle={styles.reviewsList}
          renderItem={({ item }) => <ReviewCard review={item} />}
        />
      )}
    </View>
  );
};

const ReviewCard = ({ review }) => {
  const cardWidth = SCREEN_WIDTH * 0.7;
  // const isLike = review.sentiment === "like";
  const isLike = true; // Placeholder logic if sentiment is missing

  return (
    <View style={[styles.reviewCard, { width: cardWidth }]}>
      <View style={styles.reviewHeader}>
        <Image 
          source={{ uri: review.user?.avatar || "https://via.placeholder.com/40" }} 
          style={styles.reviewAvatar} 
        />
        <View style={{flex: 1}}>
          <Text style={styles.reviewUser}>{review.user?.fullName || "User"}</Text>
          <Text style={styles.reviewDate}>
            {review.createdAt ? new Date(review.createdAt).toLocaleDateString() : ""}
          </Text>
        </View>
        <View style={styles.reviewIconWrapper}>
          {isLike ? (
            <Ionicons name="thumbs-up" size={16} color="#0E7A43" />
          ) : (
            <Ionicons name="thumbs-down" size={16} color="#DC2626" />
          )}
        </View>
      </View>
      <Text style={styles.reviewText} numberOfLines={3}>
        {review.reviewDetail || "No comment provided."}
      </Text>
    </View>
  );
};

export default LikesFeedbackCard;

const styles = StyleSheet.create({
  container: {
    marginTop: 24,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0D1210",
  },
  seeAllBtn: {
    flexDirection: "row",
    alignItems: "center",
  },
  seeAllText: {
    fontSize: 13,
    color: "#55625A",
    marginRight: 2,
  },
  
  // Summary Box
  summaryBox: {
    backgroundColor: "#F5F8F6",
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  ratingsList: {
    flex: 1,
    paddingRight: 16,
  },
  ratingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  ratingLabel: {
    fontSize: 13,
    color: "#3E4A43",
  },
  ratingValue: {
    fontSize: 13,
    fontWeight: "600",
    color: "#0D1210",
  },
  
  // Thumbs Column
  thumbsColumn: {
    justifyContent: "center",
    alignItems: "center",
    borderLeftWidth: 1,
    borderLeftColor: "#D9E2DC",
    paddingLeft: 16,
    gap: 12,
  },
  thumbItem: {
    alignItems: "center",
    justifyContent: 'center',
    gap: 4,
    flexDirection: 'row'
  },
  thumbCount: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0E7A43",
  },
  dislikeCount: {
    fontSize: 14,
    fontWeight: "700",
    color: "#DC2626",
  },

  cardDivider: {
    height: 1,
    backgroundColor: "#D9E2DC",
    marginVertical: 10,
  },

  // Review List
  reviewsList: {
    marginTop: 0,
    paddingBottom: 10
  },
  reviewCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "#EFF4F1",
    marginRight: 12,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  reviewHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  reviewAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
    backgroundColor: "#D9E2DC",
  },
  reviewUser: {
    fontSize: 13,
    fontWeight: "600",
    color: "#0D1210",
  },
  reviewDate: {
    fontSize: 11,
    color: "#7B8880",
  },
  reviewIconWrapper: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#EFF4F1",
    justifyContent: "center",
    alignItems: "center",
  },
  reviewText: {
    fontSize: 12,
    color: "#3E4A43",
    lineHeight: 18,
  },
});