import React from "react";
import { Routes, Route, Navigate, useParams } from "react-router-dom";
import LoginPage from "@/pages/auth/LoginPage";
import ForgotPasswordPage from "@/pages/auth/ForgotPasswordPage";
import OtpPage from "@/pages/auth/OtpPage";
import PasswordResetPage from "@/pages/auth/PasswordResetPage";
import SetNewPasswordPage from "@/pages/auth/SetNewPasswordPage";
import AdminLayout from "@/layout/AdminLayout";
import DashboardPage from "@/pages/DashboardPage";
import ShopsPage from "@/pages/shops/ShopsPage";
import ShopDetailsPage from "@/pages/shops/ShopDetailsPage";
import BrandsPage from "@/pages/catalog/BrandsPage";
import ModelsPage from "@/pages/catalog/ModelsPage";
import YearsPage from "@/pages/catalog/YearsPage";
import IndustrialAreasPage from "@/pages/IndustrialAreasPage";
import NotificationsPage from "@/pages/notifications/NotificationsPage";
import UsersPage from "@/pages/users/UsersPage";
import NotificationDetailPage from "@/pages/notifications/NotificationDetailPage";
import PlatformSettingsPage from "@/pages/PlatformSettingsPage";
import ProfilePage from "@/pages/profile/ProfilePage";
import AdminInboxPage from "@/pages/inbox/AdminInboxPage";
import { FEATURES } from "@/utils/featureFlags";

const LegacyShopDetailsRedirect = () => {
  const { merchantId, shopId } = useParams();
  return <Navigate to={`/dashboard/shops/${merchantId}/${shopId}`} replace />;
};

function App() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/verify-otp" element={<OtpPage />} />
      <Route path="/password-reset" element={<PasswordResetPage />} />
      <Route path="/set-new-password" element={<SetNewPasswordPage />} />

      <Route path="/dashboard" element={<AdminLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="shops" element={<ShopsPage />} />
        <Route path="shops/:merchantId/:shopId" element={<ShopDetailsPage />} />
        <Route path="merchants" element={<Navigate to="/dashboard/shops" replace />} />
        <Route
          path="merchants/:merchantId/shops/:shopId"
          element={<LegacyShopDetailsRedirect />}
        />
        <Route path="brands" element={<BrandsPage />} />
        <Route path="models" element={<ModelsPage />} />
        <Route path="years" element={<YearsPage />} />
        <Route path="industrial-areas" element={<IndustrialAreasPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route
          path="notifications/:notificationId"
          element={<NotificationDetailPage />}
        />
        <Route path="settings" element={FEATURES.platformSettings ? <PlatformSettingsPage /> : <Navigate to="/dashboard" replace />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="inbox" element={<AdminInboxPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
