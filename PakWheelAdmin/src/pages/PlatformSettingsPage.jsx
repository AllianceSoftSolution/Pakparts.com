import React from "react";
import { useTranslation } from "react-i18next";

const PlatformSettingsPage = () => {
  const { t } = useTranslation();
  return (
    <div>
      <h1 className="text-2xl font-semibold text-gray-900">{t('settings.heading')}</h1>
      <p className="mt-2 text-sm text-gray-600">
        {t('settings.placeholder')}
      </p>
    </div>
  );
};

export default PlatformSettingsPage;