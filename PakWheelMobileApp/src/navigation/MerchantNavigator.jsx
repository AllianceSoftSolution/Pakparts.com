import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import MerchantShopsScreen from '../screens/auth/MerchantShopsScreen';
import ProfileScreen from '../screens/auth/Profile/ProfileScreen';
import ProfileDetailScreen from '../screens/auth/Profile/ProfileDetailScreen';
import NotificationDetailScreen from '../screens/auth/Notifcations/NotificationDetailScreen';
import NotificationScreen from '../screens/auth/Notifcations/NotificationScreen';
import EditProfileScreen from '../screens/auth/Profile/EditProfileScreen';
import EditShopScreen from '../screens/auth/EditShopScreen';
import ShopDetailsScreen from '../screens/auth/ShopDetails/ShopDetailsScreen';
import ShopLikesReviewsScreen from '../screens/auth/Shop/ShopLikesReviewsScreen';
import MerchantShopModelsScreen from '../screens/merchant/MerchantShopModelsScreen';
import MerchantShopModelsYearsScreen from '../screens/auth/MerchantShopModelsYearsScreen';

const Stack = createNativeStackNavigator();

export default function MerchantNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MerchantShopsScreen" component={MerchantShopsScreen} />
      <Stack.Screen name="Home" component={MerchantShopsScreen} />
      <Stack.Screen name="ProfileScreen" component={ProfileScreen} />
      <Stack.Screen name="ProfileDetailScreen" component={ProfileDetailScreen} />
      <Stack.Screen name="NotificationDetailScreen" component={NotificationDetailScreen} />
      <Stack.Screen name="NotificationScreen" component={NotificationScreen} />
      <Stack.Screen name="EditProfileScreen" component={EditProfileScreen} />
      <Stack.Screen name="EditShopScreen" component={EditShopScreen} />
      <Stack.Screen name="ShopDetailsScreen" component={ShopDetailsScreen} />
      <Stack.Screen name="ShopLikesReviewsScreen" component={ShopLikesReviewsScreen} />
      <Stack.Screen name="MerchantShopModelsScreen" component={MerchantShopModelsScreen} />
      <Stack.Screen name="MerchantShopModelsYearsScreen" component={MerchantShopModelsYearsScreen} />
    </Stack.Navigator>
  );
}
