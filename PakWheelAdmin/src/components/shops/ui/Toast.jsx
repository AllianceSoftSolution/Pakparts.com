import React from "react";
import { useTranslation } from "react-i18next";

const Toast = ({ open, type = "success", message, onClose }) => {
  const { t } = useTranslation();
  if (!open || !message) return null;

  const bg =
    type === "error"
      ? "bg-red-500"
      : type === "info"
      ? "bg-emerald-500"
      : "bg-emerald-500";

  return (
    <div className="fixed bottom-6 right-6 z-[80]">
      <div className={`${bg} rounded-xl px-4 py-3 text-xs text-white shadow-xl flex items-start gap-3`}>
        <span>{message}</span>
        <button
          type="button"
          onClick={onClose}
          className="ml-2 text-[11px] font-semibold underline"
        >
          {t("common.close")}
        </button>
      </div>
    </div>
  );
};

export default Toast;