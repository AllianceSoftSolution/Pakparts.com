// // src/screens/auth/Home/components/BottomTab.jsx
// import React, { useMemo } from 'react';
// import { View, StyleSheet, Pressable, Text, Platform } from 'react-native';
// import { useRoute } from '@react-navigation/native';
// import { Ionicons } from '@expo/vector-icons';
// import { useSafeAreaInsets } from 'react-native-safe-area-context';

// const TABS = [
//   {
//     key: 'Home',
//     routeNames: ['Home', 'HomeScreen'],
//     icon: 'car-sport',
//     iconOutline: 'car-sport-outline',
//     label: 'Home',
//   },
//   {
//     key: 'FavoritesScreen',
//     routeNames: ['FavoritesScreen', 'Favorites'],
//     icon: 'heart',
//     iconOutline: 'heart-outline',
//     label: 'Favorites',
//   },
//   {
//     key: 'ProfileScreen',
//     routeNames: ['ProfileScreen', 'Profile'],
//     icon: 'person-circle',
//     iconOutline: 'person-circle-outline',
//     label: 'Profile',
//   },
// ];

// export default function BottomTab({ navigation }) {
//   const route = useRoute();
//   const currentRouteName = route?.name || '';
//   const insets = useSafeAreaInsets();

//   const activeTabKey = useMemo(() => {
//     for (const tab of TABS) {
//       if (tab.routeNames.includes(currentRouteName)) {
//         return tab.key;
//       }
//     }
//     return 'Home';
//   }, [currentRouteName]);

//   const handleTabPress = (tabKey) => {
//     navigation.navigate(tabKey);
//   };

//   return (
//     <View 
//       style={[
//         styles.container, 
//         { 
//           // ✅ This makes the background color go all the way to the bottom edge
//           paddingBottom: insets.bottom > 0 ? insets.bottom : 10,
//           height: 64 + (insets.bottom > 0 ? insets.bottom : 10)
//         }
//       ]}
//     >
//       {TABS.map((tab) => {
//         const isActive = activeTabKey === tab.key;

//         return (
//           <Pressable
//             key={tab.key}
//             onPress={() => handleTabPress(tab.key)}
//             style={styles.tabItem}
//           >
//             {/* Carrot Indicator */}
//             {isActive && (
//               <View style={styles.carrotContainer}>
//                 <View style={styles.carrot} />
//               </View>
//             )}

//             <View style={[styles.iconWrap, isActive && styles.iconWrapActive]}>
//               <Ionicons
//                 name={isActive ? tab.icon : tab.iconOutline}
//                 size={isActive ? 24 : 22}
//                 color={isActive ? '#FFFFFF' : '#55625A'}
//               />
//             </View>

//             {isActive && (
//               <Text style={styles.label}>{tab.label}</Text>
//             )}
//           </Pressable>
//         );
//       })}
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     position: 'absolute',
//     // ✅ Full width logic (WhatsApp/LinkedIn style)
//     bottom: 0,
//     left: 0,
//     right: 0,
//     backgroundColor: '#FFFFFF',
//     flexDirection: 'row',
//     justifyContent: 'space-around',
//     alignItems: 'center',

//     // ✅ Border on top only
//     borderTopWidth: 1,
//     borderTopColor: '#EFF4F1',

//     // Shadow
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: -4 },
//     shadowOpacity: 0.05,
//     shadowRadius: 8,
//     elevation: 20, // High elevation for Android stacking
//     zIndex: 1000,
//   },

//   tabItem: {
//     alignItems: 'center',
//     justifyContent: 'center',
//     paddingTop: 10, // Push content slightly down from the top border
//     position: 'relative',
//     flex: 1,
//   },

//   carrotContainer: {
//     position: 'absolute',
//     top: -1, // Sits exactly on the top border
//     alignItems: 'center',
//   },
//   carrot: {
//     width: 0,
//     height: 0,
//     borderLeftWidth: 8,
//     borderRightWidth: 8,
//     borderBottomWidth: 8,
//     borderLeftColor: 'transparent',
//     borderRightColor: 'transparent',
//     borderBottomColor: '#0D1210',
//   },

//   iconWrap: {
//     width: 42,
//     height: 42,
//     borderRadius: 21,
//     justifyContent: 'center',
//     alignItems: 'center',
//     backgroundColor: 'transparent',
//   },
//   iconWrapActive: {
//     backgroundColor: '#0D1210',
//   },

//   label: {
//     marginTop: 2,
//     fontSize: 10,
//     fontWeight: '700',
//     color: '#0D1210',
//   },
// });


// src/screens/auth/Home/components/BottomTab.jsx
import React, { useMemo, useContext } from 'react';
import { View, StyleSheet, Pressable, Text } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AuthContext } from '../../../../context/AuthContext'; // Verify path

// ✅ User / Guest Tabs
const USER_TABS = [
  {
    key: 'Home',
    routeNames: ['Home', 'HomeScreen'],
    icon: 'car-sport',
    iconOutline: 'car-sport-outline',
    label: 'Home',
  },
  {
    key: 'FavoritesScreen',
    routeNames: ['FavoritesScreen', 'Favorites'],
    icon: 'heart',
    iconOutline: 'heart-outline',
    label: 'Favorites',
  },
  {
    key: 'ProfileScreen',
    routeNames: ['ProfileScreen', 'Profile'],
    icon: 'person-circle',
    iconOutline: 'person-circle-outline',
    label: 'Profile',
  },
];

// ✅ Merchant Tabs
const MERCHANT_TABS = [
  {
    key: 'Home', // Assuming this is your Merchant Shops List
    routeNames: ['MerchantHomeScreen', 'MerchantShopsScreen'],
    icon: 'storefront',
    iconOutline: 'storefront-outline',
    label: 'My Shops',
  },
  {
    key: 'ShopLikesReviewsScreen', // You need to create/route this
    routeNames: ['MerchantReviewsScreen', 'MerchantReviews','ShopLikesReviewsScreen'],
    icon: 'thumbs-up',
    iconOutline: 'thumbs-up-outline',
    label: 'Reviews',
  },
  {
    key: 'ProfileScreen',
    routeNames: ['ProfileScreen', 'Profile'],
    icon: 'person-circle',
    iconOutline: 'person-circle-outline',
    label: 'Profile',
  },
];

export default function BottomTab({ navigation }) {
  const route = useRoute();
  const insets = useSafeAreaInsets();
  
  // ✅ Access User Context
  const { user, isAuthenticated } = useContext(AuthContext);
  
  // ✅ Determine which set of tabs to use
  const tabs = useMemo(() => {
    if (isAuthenticated && user?.role === 'merchant') {
      return MERCHANT_TABS;
    }
    return USER_TABS;
  }, [isAuthenticated, user]);

  const currentRouteName = route?.name || '';

  const activeTabKey = useMemo(() => {
    for (const tab of tabs) {
      if (tab.routeNames.includes(currentRouteName)) {
        return tab.key;
      }
    }
    // Default fallback based on role
    return tabs[0].key; 
  }, [currentRouteName, tabs]);

  const handleTabPress = (tabKey) => {
    navigation.navigate(tabKey);
  };

  return (
    <View 
      style={[
        styles.container, 
        { 
          paddingBottom: insets.bottom > 0 ? insets.bottom : 10,
          height: 64 + (insets.bottom > 0 ? insets.bottom : 10)
        }
      ]}
    >
      {tabs.map((tab) => {
        const isActive = activeTabKey === tab.key;

        return (
          <Pressable
            key={tab.key}
            onPress={() => handleTabPress(tab.key)}
            style={styles.tabItem}
          >
            {/* Carrot Indicator */}
            {isActive && (
              <View style={styles.carrotContainer}>
                <View style={styles.carrot} />
              </View>
            )}

            <View style={[styles.iconWrap, isActive && styles.iconWrapActive]}>
              <Ionicons
                name={isActive ? tab.icon : tab.iconOutline}
                size={isActive ? 24 : 22}
                color={isActive ? '#FFFFFF' : '#55625A'}
              />
            </View>

            {isActive && (
              <Text style={styles.label}>{tab.label}</Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#EFF4F1',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 20,
    zIndex: 1000,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 10,
    position: 'relative',
    flex: 1,
  },
  carrotContainer: {
    position: 'absolute',
    top: -1,
    alignItems: 'center',
  },
  carrot: {
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderBottomWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#0E7A43',
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  iconWrapActive: {
    backgroundColor: '#0E7A43',
  },
  label: {
    marginTop: 2,
    fontSize: 10,
    fontWeight: '700',
    color: '#0E7A43',
  },
});