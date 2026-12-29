import React from "react";
import { tr } from "@/i18n/tr";
import { useNavigate } from "react-router-dom";
import logo from "@/assets/logo-black.png";
import { useTranslation } from 'react-i18next';

const PasswordResetPage = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleConfirm = () => {
    // After confirming you can send user to login or the next screen
    navigate("/set-new-password");
  };

  return (
    <div className="min-h-screen bg-[#F4F7F5] px-4">
      <div className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center text-center">
        {/* Logo */}
        <div className="flex flex-col items-center">
          <div className="flex items-center space-x-2 text-black">
             <div className="flex items-center space-x-2 text-black">
                                                 <img
                                                   width='auto'
                                                   src={logo}
                                                   alt={tr("ui.logo_alt")}
                                                   className="h-16 w-auto object-contain"
                                                 />
                               </div>
          </div>
        </div>

        {/* Heading + description */}
        <div className="mt-10">
          <h1 className="text-3xl font-semibold text-gray-900">
            {t('auth.password_reset.heading')}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-gray-600">
            {t('auth.password_reset.subtitle')}
          </p>
        </div>

        {/* Button */}
        <div className="mt-10 w-full max-w-md">
          <button
            type="button"
            onClick={handleConfirm}
            className="w-full rounded-xl bg-black py-3 text-sm font-semibold text-white shadow-sm hover:bg-gray-900"
          >
            {t('auth.password_reset.button')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PasswordResetPage;