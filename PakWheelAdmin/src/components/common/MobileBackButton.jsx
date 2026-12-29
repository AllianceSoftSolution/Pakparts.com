// Phone-only (< md) back link shown above module pages. Goes back in history
// when the user came from inside the app, otherwise to the dashboard.
import React from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

const MobileBackButton = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const goBack = () => {
    const idx = window.history.state?.idx;
    if (typeof idx === "number" && idx > 0) navigate(-1);
    else navigate("/dashboard", { replace: true });
  };
  return (
    <button
      type="button"
      data-mobile-back
      onClick={goBack}
      className="mb-3 inline-flex h-9 items-center gap-1.5 rounded-xl border border-gray-200 bg-white pe-3.5 ps-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 md:hidden"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true">
        <path d="M19 12H5M11 18l-6-6 6-6" />
      </svg>
      {t("ui.back")}
    </button>
  );
};

export default MobileBackButton;
