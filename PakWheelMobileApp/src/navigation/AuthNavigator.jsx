import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Login from '../screens/auth/Login';
import Welcome from '../screens/auth/Welcome';
import Register from '../screens/auth/Register';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';
import EmailOtpScreen from '../screens/auth/EmailOtpScreen';
import PasswordResetSuccess from '../screens/auth/PasswordResetSuccess';
import PasswordResetScreen from '../screens/auth/PasswordResetScreen';
import NotificationPermissionScreen from '../screens/auth/NotificationPermissionScreen';
import LocationPermissionScreen from '../screens/auth/LocationPermissionScreen';
import WifiPermissionScreen from '../screens/auth/WifiPermissionScreen';
import ShopDetailsScreen from '../screens/auth/ShopDetails/ShopDetailsScreen';
import ProfileScreen from '../screens/auth/Profile/ProfileScreen';
import ProfileDetailScreen from '../screens/auth/Profile/ProfileDetailScreen';
// import EditProfileScreen from '../screens/auth/Profile/EditProfileScreen';
import NotificationScreen from '../screens/auth/Notifcations/NotificationScreen';
import NotificationDetailScreen from '../screens/auth/Notifcations/NotificationDetailScreen';
import ShopLikesReviewsScreen from '../screens/auth/Shop/ShopLikesReviewsScreen';
// import FavoritesScreen from '../screens/auth/FavoritesScreen';
import RegisterMerchant from '../screens/auth/RegisterMerchant';
import MerchantOnboardingScreen from '../screens/auth/MerchantOnboardingScreen';
import MerchantCreateAccountScreen from '../screens/auth/MerchantCreateAccountScreen';
import MerchantShopInfoScreen from '../screens/auth/MerchantShopInfoScreen';
import MerchantShopModelsYearsScreen from '../screens/auth/MerchantShopModelsYearsScreen';
import MerchantContactAddressScreen from '../screens/auth/MerchantContactAddressScreen';
import MerchantPinLocationScreen from '../screens/auth/MerchantPinLocationScreen';
import MerchantUploadDocumentsScreen from '../screens/auth/MerchantUploadDocumentsScreen';
import MerchantReviewSubmitScreen from '../screens/auth/MerchantReviewSubmitScreen';
import MerchantUnderReviewScreen from '../screens/auth/MerchantUnderReviewScreen';
import MerchantApprovedScreen from '../screens/auth/MerchantApprovedScreen';
import MerchantChangesRequiredScreen from '../screens/auth/MerchantChangesRequiredScreen';
import MerchantShopsScreen from '../screens/auth/MerchantShopsScreen';
import EditShopScreen from '../screens/auth/EditShopScreen';
import HomeScreen from '../screens/auth/Home/HomeScreen';
import FilterResultScreen from '../screens/auth/FilterResultScreen';
import ModelSelectionScreen from '../screens/auth/ModelSelectionScreen';
import YearSelectionScreen from '../screens/auth/YearSelectionScreen';
import FavoritesScreen from '../screens/auth/FavoritesScreen';
import ShopReviewScreen from '../screens/auth/Shop/ShopReviewScreen'

const Stack = createNativeStackNavigator();

export default function AuthNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Welcome" component={Welcome} screenOptions={{headerShown:true}} />
      <Stack.Screen name="LocationPermissionScreen" component={LocationPermissionScreen} />
      <Stack.Screen name="NotificationPermissionScreen" component={NotificationPermissionScreen} />
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="ShopDetailsScreen" component={ShopDetailsScreen} />
      <Stack.Screen name="WifiPermissionScreen" component={WifiPermissionScreen} />
      <Stack.Screen name="ProfileScreen" component={ProfileScreen} />
      <Stack.Screen name="ProfileDetail" component={ProfileDetailScreen} />
      <Stack.Screen 
        name="ShopReviewScreen" 
        component={ShopReviewScreen} 
        options={{ headerShown: false }} 
      />
      <Stack.Screen name="FavoritesScreen" component={FavoritesScreen} />
      {/* <Stack.Screen name="EditProfileScreen" component={EditProfileScreen} /> */}
      <Stack.Screen name="FilterResultScreen" component={FilterResultScreen} />
      <Stack.Screen name="ModelSelectionScreen" component={ModelSelectionScreen} />
      <Stack.Screen name="YearSelectionScreen" component={YearSelectionScreen} />
      <Stack.Screen name="NotificationDetailScreen" component={NotificationDetailScreen} />
      <Stack.Screen name="Login" component={Login} />
      <Stack.Screen name="RegisterMerchant" component={RegisterMerchant} />
      <Stack.Screen name="MerchantOnboardingScreen" component={MerchantOnboardingScreen} />
      <Stack.Screen name="MerchantCreateAccountScreen" component={MerchantCreateAccountScreen} />
      <Stack.Screen name="MerchantContactAddressScreen" component={MerchantContactAddressScreen} />
      <Stack.Screen name="MerchantPinLocationScreen" component={MerchantPinLocationScreen} />
      <Stack.Screen name="MerchantUploadDocumentsScreen" component={MerchantUploadDocumentsScreen} />
      <Stack.Screen name="MerchantReviewSubmitScreen" component={MerchantReviewSubmitScreen} />
      <Stack.Screen name="MerchantUnderReviewScreen" component={MerchantUnderReviewScreen} />
      <Stack.Screen name="MerchantApprovedScreen" component={MerchantApprovedScreen} />
      <Stack.Screen name="MerchantChangesRequiredScreen" component={MerchantChangesRequiredScreen} />
      <Stack.Screen name="MerchantShopsScreen" component={MerchantShopsScreen} />
      <Stack.Screen name="EditShopScreen" component={EditShopScreen} />

      <Stack.Screen name="MerchantShopInfoScreen" component={MerchantShopInfoScreen} />
      <Stack.Screen name="MerchantShopModelsYearsScreen" component={MerchantShopModelsYearsScreen} />
      
      <Stack.Screen name="ForgetPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="NotificationScreen" component={NotificationScreen} />
      {/* <Stack.Screen name="NotificationDetailScreen" component={NotificationDetailScreen} /> */}
      <Stack.Screen name="ShopLikesReviewsScreen" component={ShopLikesReviewsScreen} />
      <Stack.Screen name="EmailOtpScreen" component={EmailOtpScreen}/>
      <Stack.Screen name="PasswordResetSuccess" component={PasswordResetSuccess}/>
      <Stack.Screen name="PasswordResetScreen" component={PasswordResetScreen}/>
      <Stack.Screen name="Register" component={Register} />

    </Stack.Navigator>
  );
}
