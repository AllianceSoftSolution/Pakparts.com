import React from "react";
import { tr } from "@/i18n/tr";
import { MailFieldIcon } from "@/components/common/FieldIcons";
import logo from "@/assets/logo-black.png";
import { useNavigate } from "react-router-dom";
import { useTranslation } from 'react-i18next';

const MailCircleIcon = () => (
  <span className="flex h-5 w-5 items-center justify-center rounded-full border border-[#0E7A43] text-[#0E7A43]">
    <svg
      className="h-3 w-3"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
    >
      <rect
        x="3.5"
        y="5.5"
        width="17"
        height="13"
        rx="2"
        strokeWidth="1.5"
      />
      <path d="M4.5 7l7.5 5.5L19.5 7" strokeWidth="1.5" />
    </svg>
  </span>
);

const ForgotPasswordPage = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-[#F4F7F5] px-4">
      {/* Centered content */}
      <div className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center text-center">
        {/* Logo */}
        <div className="flex flex-col items-center">
          <div className="flex items-center space-x-2 text-black">
                            <img
                              width='auto'
                              src={logo}
                              alt={tr("ui.logo_alt")}
                              className="h-16 w-auto object-contain"
                            />
          </div>
        </div>

        {/* Heading + description */}
        <div className="mt-10">
          <h1 className="text-3xl font-semibold text-gray-900">
            {t('auth.forgot_password.heading')}
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            {t('auth.forgot_password.subtitle')}
          </p>
        </div>

        {/* Form */}
        <form
          className="mx-auto mt-10 w-full max-w-md space-y-6 text-left"
          onSubmit={(e) => {
            e.preventDefault()
             navigate("/verify-otp");
             }}
        >
          {/* Email field */}
          <div>
            <div className="mb-2 flex items-center space-x-2 text-[13px] font-medium text-gray-800">
              <MailCircleIcon />
              <span>{t('auth.forgot_password.email_label')}</span>
            </div>
            <div className="group flex items-center rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm shadow-sm focus-within:border-[#0E7A43] focus-within:ring-1 focus-within:ring-[#0E7A43]">
              <span aria-hidden="true" className="me-3 flex h-5 w-5 shrink-0 items-center justify-center text-gray-400 transition-colors group-focus-within:text-[#0E7A43] [&>svg]:h-4 [&>svg]:w-4">
                <MailFieldIcon />
              </span>
              <input
                type="email"
                placeholder={t('auth.forgot_password.email_placeholder')}
                className="w-full border-none bg-transparent text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-0"
              />
            </div>
          </div>

          {/* Button */}
          <button
            type="submit"
            className="mt-2 w-full rounded-xl bg-black py-3 text-sm font-semibold text-white shadow-sm hover:bg-gray-900"
          >
            {t('auth.forgot_password.button')}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;