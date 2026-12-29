// src/pages/merchants/components/StatusBadge.jsx
import React from "react";
import { useTranslation } from "react-i18next";

const STATUS_STYLES = {
  Active: { bg: "bg-emerald-50", text: "text-emerald-700", ring: "ring-emerald-600/20", dot: "bg-emerald-500" },
  Suspended: { bg: "bg-red-50", text: "text-red-700", ring: "ring-red-600/20", dot: "bg-red-500" },
  Inactive: { bg: "bg-amber-50", text: "text-amber-700", ring: "ring-amber-600/20", dot: "bg-amber-500" },
  Pending: { bg: "bg-yellow-50", text: "text-yellow-700", ring: "ring-yellow-600/20", dot: "bg-yellow-500" },
  Rejected: { bg: "bg-red-50", text: "text-red-700", ring: "ring-red-600/20", dot: "bg-red-500" },
};

const norm = (s) => (typeof s === "string" && s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : s);

const StatusBadge = ({ status: raw }) => {
  const status = norm(raw);
  const { t } = useTranslation();
  const style = STATUS_STYLES[status] || STATUS_STYLES.Pending;
  const labelMap = {
    Active: t("common.active"),
    Suspended: t("users.status_suspended"),
    Inactive: t("common.inactive"),
    Pending: t("users.status_pending"),
    Rejected: t("users.status_rejected"),
  };
  
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${style.bg} ${style.text} ${style.ring}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {labelMap[status] || status}
    </span>
  );
};

export default StatusBadge;