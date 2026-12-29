import React, { useRef } from "react";
import { tr } from "@/i18n/tr";
import logo from "@/assets/logo-black.png";
import { useNavigate } from "react-router-dom";
import { useTranslation } from 'react-i18next';

const OtpPage = () => {
  const inputsRef = useRef([]);
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleChange = (index, e) => {
    let value = e.target.value.replace(/\D/g, "");
    if (value.length > 1) value = value.slice(0, 1);
    e.target.value = value;

    if (value && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !e.target.value && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const code = inputsRef.current
      .map((input) => input?.value || "")
      .join("");
       console.log("Entered OTP:", code);
       navigate("/password-reset");
    // TODO: verify OTP, then navigate to reset-password page when you have it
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

        {/* Heading + subtext */}
        <div className="mt-10">
          <h1 className="text-3xl font-semibold text-gray-900">
            {t('auth.otp.heading')}
          </h1>
          <p className="mt-3 text-sm text-gray-600">
            {t('auth.otp.subtitle')}
          </p>
        </div>

        {/* OTP form */}
        <form
          onSubmit={handleSubmit}
          className="mx-auto mt-10 w-full max-w-md text-center"
        >
          {/* OTP inputs */}
          <div className="flex justify-center space-x-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <input
                key={index}
                type="text"
                inputMode="numeric"
                maxLength={1}
                placeholder="-"
                ref={(el) => (inputsRef.current[index] = el)}
                onChange={(e) => handleChange(index, e)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                className="h-14 w-14 rounded-xl border border-gray-300 bg-white text-center text-xl font-semibold text-gray-900 tracking-widest placeholder:text-gray-300 focus:border-[#0E7A43] focus:outline-none focus:ring-1 focus:ring-[#0E7A43]"
              />
            ))}
          </div>

          {/* Verify button */}
          <button
            type="submit"
            className="mt-8 w-full rounded-xl bg-black py-3 text-sm font-semibold text-white shadow-sm hover:bg-gray-900"
          >
            {t('auth.otp.verify_button')}
          </button>

          {/* Resend text */}
          <p className="mt-6 text-sm text-gray-600">
            {t('auth.otp.resend_text')}{" "}
            <button
              type="button"
              className="text-[#0E7A43] underline-offset-2 hover:underline"
            >
              {t('auth.otp.resend_button')}
            </button>
          </p>
        </form>
      </div>
    </div>
  );
};

export default OtpPage;