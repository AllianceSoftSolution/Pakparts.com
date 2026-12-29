import React, { useState } from "react";
import { tr } from "@/i18n/tr";
import { LockFieldIcon } from "@/components/common/FieldIcons";
import { useNavigate } from "react-router-dom";
import logo from "@/assets/logo-black.png";
import { useTranslation } from 'react-i18next';

const LockIcon = ({ className = "" }) => (
  <svg
    className={className}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <rect
      x="4"
      y="10"
      width="16"
      height="10"
      rx="2"
      ry="2"
      strokeWidth="1.5"
    />
    <path
      d="M8 10V8a4 4 0 0 1 8 0v2"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

const EyeIcon = () => (
  <svg
    className="h-4 w-4 text-[#55625A]"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      d="M2.25 12s2.25-7.25 9.75-7.25S21.75 12 21.75 12 19.5 19.25 12 19.25 2.25 12 2.25 12Z"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="12" r="3" strokeWidth="1.5" />
  </svg>
);

const EyeOffIcon = () => (
  <svg
    className="h-4 w-4 text-[#7B8880]"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      d="M3 3l18 18"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M10.584 10.59A2.25 2.25 0 0 0 12 14.25a2.25 2.25 0 0 0 2.25-2.25c0-.46-.14-.886-.381-1.242"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M9.88 5.084A9.4 9.4 0 0 1 12 4.75c4.5 0 8.25 3.25 9.75 7.75a10.78 10.78 0 0 1-2.07 3.4M6.18 6.19C4.115 7.45 2.66 9.32 2.25 11.75c.75 3.75 3.5 6.75 7.75 7.5a9.9 9.9 0 0 0 3.15 0"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const SetNewPasswordPage = () => {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const navigate = useNavigate();
  const { t } = useTranslation();

  const isValid = password.length > 0 && password === confirm;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isValid) return;

    // TODO: call API to update password
    navigate("/"); // send back to login for now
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

        {/* Heading + helper text */}
        <div className="mt-10">
          <h1 className="text-3xl font-semibold text-gray-900">
            {t('auth.set_new_password.heading')}
          </h1>
          <p className="mt-3 text-left text-sm leading-relaxed text-gray-600">
            {t('auth.set_new_password.subtitle')}
          </p>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="mx-auto mt-10 w-full max-w-md space-y-6 text-left"
        >
          {/* Password */}
          <div>
            <div className="mb-1 flex items-center space-x-2 text-[13px] font-medium text-black">
              <LockIcon className="h-4 w-4" />
              <span>{t('auth.set_new_password.password_label')}</span>
            </div>
            <div className="group flex items-center rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm focus-within:border-[#0E7A43] focus-within:ring-1 focus-within:ring-[#0E7A43]">
              <span aria-hidden="true" className="me-3 flex h-5 w-5 shrink-0 items-center justify-center text-gray-400 transition-colors group-focus-within:text-[#0E7A43] [&>svg]:h-4 [&>svg]:w-4">
                <LockFieldIcon />
              </span>
              <input
                type={showPass ? "text" : "password"}
                placeholder={t('auth.set_new_password.password_placeholder')}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="flex-1 border-none bg-transparent text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-0"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? tr("ui.hide_password") : tr("ui.show_password")}
                className="ms-3 flex h-5 w-5 items-center justify-center text-gray-400"
              >
                {showPass ? <EyeIcon /> : <EyeOffIcon />}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div>
            <div className="mb-1 flex items-center space-x-2 text-[13px] font-medium text-black">
              <LockIcon className="h-4 w-4" />
              <span>{t('auth.set_new_password.confirm_password_label')}</span>
            </div>
            <div className="group flex items-center rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm focus-within:border-[#0E7A43] focus-within:ring-1 focus-within:ring-[#0E7A43]">
              <span aria-hidden="true" className="me-3 flex h-5 w-5 shrink-0 items-center justify-center text-gray-400 transition-colors group-focus-within:text-[#0E7A43] [&>svg]:h-4 [&>svg]:w-4">
                <LockFieldIcon />
              </span>
              <input
                type={showConfirm ? "text" : "password"}
                placeholder={t('auth.set_new_password.confirm_password_placeholder')}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="flex-1 border-none bg-transparent text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-0"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                aria-label={showConfirm ? tr("ui.hide_password") : tr("ui.show_password")}
                className="ms-3 flex h-5 w-5 items-center justify-center text-gray-400"
              >
                {showConfirm ? <EyeIcon /> : <EyeOffIcon />}
              </button>
            </div>
          </div>

          {/* Update button */}
          <button
            type="submit"
            disabled={!isValid}
            className={`mt-4 w-full rounded-xl py-3 text-sm font-semibold text-white shadow-sm transition ${
              isValid
                ? "bg-black hover:bg-gray-900"
                : "cursor-not-allowed bg-[#D4D4D4]"
            }`}
          >
            {t('auth.set_new_password.button')}
          </button>
        </form>
      </div>
    </div>
  );
};

export default SetNewPasswordPage;