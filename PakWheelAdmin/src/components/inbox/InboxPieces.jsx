import React from "react";
import { useTranslation } from "react-i18next";

export const InboxTabs = ({ value, onChange, unreadCount }) => {
  const { t } = useTranslation();
  const tabs = [["all", t("inbox.all")], ["unread", t("inbox.unread")]];
  return (
    <div role="tablist" aria-label={t("inbox.filter")} className="inline-flex rounded-xl bg-gray-100 p-1">
      {tabs.map(([k, label]) => (
        <button
          key={k}
          type="button"
          role="tab"
          aria-selected={value === k}
          onClick={() => onChange(k)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${value === k ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-800"}`}
        >
          {label}
          {k === "unread" && unreadCount > 0 && (
            <span dir="ltr" className="rounded-full bg-[#0E7A43] px-1.5 text-[10px] font-bold leading-4 text-white tabular-nums">{unreadCount > 99 ? "99+" : unreadCount}</span>
          )}
        </button>
      ))}
    </div>
  );
};

export const InboxSkeleton = ({ rows = 4 }) => (
  <div aria-hidden="true">
    {Array.from({ length: rows }, (_, i) => (
      <div key={i} className="flex items-start gap-3 px-4 py-3.5">
        <div className="h-9 w-9 shrink-0 animate-pulse rounded-xl bg-gray-100" />
        <div className="flex-1 space-y-2 pt-0.5">
          <div className="h-3 w-2/3 animate-pulse rounded bg-gray-100" />
          <div className="h-3 w-full animate-pulse rounded bg-gray-100" />
        </div>
      </div>
    ))}
  </div>
);

export const InboxEmpty = ({ unread }) => {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center" data-inbox-empty>
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF6EF] text-[#0E7A43]">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
      </span>
      <p className="mt-3 text-sm font-semibold text-gray-900">{unread ? t("inbox.empty_unread_title") : t("inbox.empty_title")}</p>
      <p className="mt-1 text-xs text-gray-500">{unread ? t("inbox.empty_unread_hint") : t("inbox.empty_hint")}</p>
    </div>
  );
};
