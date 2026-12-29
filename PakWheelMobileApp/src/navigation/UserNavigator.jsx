import { createNativeStackNavigator } from '@react-navigation/native-stack';
import NotificationPermissionScreen from '../screens/auth/NotificationPermissionScreen';
import WifiPermission from '../screens/auth/WifiPermissionScreen';
import LocationPermissionScreen from '../screens/auth/LocationPermissionScreen';
import HomeScreen from '../screens/auth/Home/HomeScreen';
import FavoritesScreen from '../screens/auth/FavoritesScreen';
import EditProfileScreen from '../screens/auth/Profile/EditProfileScreen';
import ShopDetailsScreen from '../screens/auth/ShopDetails/ShopDetailsScreen';
import NotificationScreen from '../screens/auth/Notifcations/NotificationScreen';
import NotificationDetailScreen from '../screens/auth/Notifcations/NotificationDetailScreen';
import ProfileScreen from '../screens/auth/Profile/ProfileScreen';
import ProfileDetailScreen from '../screens/auth/Profile/ProfileDetailScreen';
import FilterResultScreen from '../screens/auth/FilterResultScreen';
import ShopReviewScreen from '../screens/auth/Shop/ShopReviewScreen';
import ShopLikesReviewsScreen from '../screens/auth/Shop/ShopLikesReviewsScreen';
import Welcome from '../screens/auth/Welcome';
const Stack = createNativeStackNavigator();

export default function UserNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Welcome" component={Welcome} screenOptions={{headerShown:true}} />
      <Stack.Screen name="NotificationPermissionScreen" component={NotificationPermissionScreen} />
      <Stack.Screen name="WifiPermissionScreen" component={WifiPermission} />
      <Stack.Screen name="LocationPermissionScreen" component={LocationPermissionScreen} />
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="ShopDetailsScreen" component={ShopDetailsScreen} />
       <Stack.Screen name="NotificationScreen" component={NotificationScreen} />
      <Stack.Screen name="NotificationDetailScreen" component={NotificationDetailScreen} />
      <Stack.Screen name="FavoritesScreen" component={FavoritesScreen} />
      <Stack.Screen name="FilterResultScreen" component={FilterResultScreen} />
      <Stack.Screen name="ShopLikesReviewsScreen" component={ShopLikesReviewsScreen} />
      
        <Stack.Screen 
              name="ShopReviewScreen" 
              component={ShopReviewScreen} 
              options={{ headerShown: false }} 
            />
      <Stack.Screen name="ProfileScreen" component={ProfileScreen} />
      <Stack.Screen name="ProfileDetailScreen" component={ProfileDetailScreen} />
      <Stack.Screen name="EditProfileScreen" component={EditProfileScreen} />
    </Stack.Navigator>
  );
}
