// src/pages/merchants/components/DocBadge.jsx
import React from "react";
import { useTranslation } from "react-i18next";

const DOC_STYLES = {
  Verified: { bg: "bg-emerald-50", text: "text-emerald-700", ring: "ring-emerald-600/20", dot: "bg-emerald-500" },
  Unverified: { bg: "bg-red-50", text: "text-red-700", ring: "ring-red-600/20", dot: "bg-red-500" },
};

const norm = (s) => (typeof s === "string" && s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : s);

const DocBadge = ({ state: raw }) => {
  const state = norm(raw);
  const { t } = useTranslation();
  const style = DOC_STYLES[state] || DOC_STYLES.Unverified;
  const labelMap = {
    Verified: t("users.doc_verified"),
    Unverified: t("users.doc_unverified"),
  };
  
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${style.bg} ${style.text} ${style.ring}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {labelMap[state] || state}
    </span>
  );
};

export default DocBadge;