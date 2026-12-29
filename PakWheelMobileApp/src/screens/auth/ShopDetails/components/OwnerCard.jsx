// import React from "react";
// import { View, Text, Image, StyleSheet } from "react-native";
// import { Ionicons } from "@expo/vector-icons";

// const OwnerCard = ({ owner, stats , navigation}) => {
//   return (
//     <View style={styles.card}>
//       <View style={styles.left}>
//         <Image source={{ uri: owner.avatar }} style={styles.avatar} />
//         <View>
//           <Text style={styles.label}>Owner:</Text>
//           <Text style={styles.name}>{owner.name}</Text>
//         </View>
//       </View>

//       <View style={styles.right}>
//         {/* <Text style={styles.reviewsText} onPress={() => navigation.navigate('ShopLikesReviewsScreen')}> */}
//         <Text style={styles.reviewsText} onPress={() => console.log('ShopLikesReviewsScreen')}>
//           {stats.reviewsCount} · <Text style={styles.reviewsSub}>Reviews</Text>
//         </Text>
//         <View style={styles.likesRow}>
//           <View style={styles.likeItem}>
//             <Ionicons name="thumbs-up" size={14} color="#0E7A43" />
//             <Text style={styles.likeCount}>{stats.likes}</Text>
//           </View>
//           <View style={styles.likeItem}>
//             <Ionicons name="thumbs-down" size={14} color="#DC2626" />
//             <Text style={styles.dislikeCount}>{stats.dislikes}</Text>
//           </View>
//         </View>
//       </View>
//     </View>
//   );
// };

// export default OwnerCard;

// const styles = StyleSheet.create({
//   card: {
//     backgroundColor: "#F7F7F8", // light gray
//     borderRadius: 16,
//     padding: 14,
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//   },
//   left: {
//     flexDirection: "row",
//     alignItems: "center",
//     flex: 1,
//   },
//   avatar: {
//     width: 46,
//     height: 46,
//     borderRadius: 12,
//     marginRight: 12,
//   },
//   label: {
//     fontSize: 12,
//     color: "#55625A",
//     marginBottom: 2,
//   },
//   name: {
//     fontSize: 14,
//     fontWeight: "600",
//     color: "#0D1210",
//   },
//   right: {
//     alignItems: "flex-end",
//     marginLeft: 12,
//   },
//   reviewsText: {
//     fontSize: 12,
//     fontWeight: "500",
//     color: "#0D1210",
//   },
//   reviewsSub: {
//     color: "#55625A",
//   },
//   likesRow: {
//     flexDirection: "row",
//     marginTop: 6,
//   },
//   likeItem: {
//     flexDirection: "row",
//     alignItems: "center",
//     marginLeft: 8,
//   },
//   likeCount: {
//     fontSize: 12,
//     color: "#0E7A43",
//     marginLeft: 4,
//     fontWeight: "600",
//   },
//   dislikeCount: {
//     fontSize: 12,
//     color: "#DC2626",
//     marginLeft: 4,
//     fontWeight: "600",
//   },
// });

// src/screens/ShopDetails/components/OwnerCard.jsx
import React from "react";
import { View, Text, Image, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";

const OwnerCard = ({ owner, stats, navigation, shopId }) => {
  return (
    <View style={styles.container}>
      {/* Left: Avatar + Name */}
      <View style={styles.left}>
        <Image
          source={{ uri: owner.avatar }}
          style={styles.avatar}
        />
        <View>
          <Text style={styles.label}>Owner:</Text>
          <Text style={styles.name}>{owner.name}</Text>
        </View>
      </View>

      {/* Right: Stats (Reviews + Likes/Dislikes) */}
      <View style={styles.right}>
        <TouchableOpacity 
          onPress={() => navigation.navigate("ShopLikesReviewsScreen", { shopId })}
        >
          <Text style={styles.reviewsText}>
            {stats.reviewsCount} <Text style={styles.reviewsSub}>Reviews</Text>
          </Text>
        </TouchableOpacity>

        {/* ✅ Updated Likes/Dislikes Row */}
        <View style={styles.likesRow}>
          <View style={styles.likeItem}>
            <Ionicons name="thumbs-up" size={14} color="#0E7A43" />
            <Text style={styles.likeCount}>{stats.likes || 0}</Text>
          </View>
          <View style={styles.likeItem}>
            <Ionicons name="thumbs-down" size={14} color="#DC2626" />
            <Text style={styles.dislikeCount}>{stats.dislikes || 0}</Text>
          </View>
        </View>
      </View>
    </View>
  );
};

export default OwnerCard;

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 12,
    marginTop: 16,
    borderWidth: 1,
    borderColor: "#EFF4F1",
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 12,
    marginRight: 12,
    backgroundColor: "#D9E2DC",
  },
  label: {
    fontSize: 11,
    color: "#55625A",
    marginBottom: 2,
  },
  name: {
    fontSize: 14,
    fontWeight: "600",
    color: "#0D1210",
  },
  right: {
    alignItems: "flex-end",
  },
  reviewsText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0D1210",
  },
  reviewsSub: {
    fontWeight: "400",
    color: "#55625A",
    fontSize: 12,
  },
  likesRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
    gap: 8,
  },
  likeItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  likeCount: {
    fontSize: 12,
    fontWeight: "600",
    color: "#0E7A43",
  },
  dislikeCount: {
    fontSize: 12,
    fontWeight: "600",
    color: "#DC2626",
  },
});