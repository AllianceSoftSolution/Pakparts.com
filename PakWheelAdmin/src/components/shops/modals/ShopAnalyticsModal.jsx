// frontend/src/components/MerchantManagement/ShopAnalyticsModal.jsx
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { getToken, apiGet, apiDelete } from "@/services/api";
import {
  ModalShell,
  SectionCard,
  CountPill,
  EmptyState,
  SkeletonBlock,
  FriendlyDate,
} from "../ui/ModalKit";
import { ChartIcon, ClockIcon, EmptyBoxIcon, PulseIcon } from "../ui/ShopPageIcons";

const PhoneIcon = ({ className = "h-5 w-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" />
  </svg>
);

const NavigationIcon = ({ className = "h-5 w-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M3 11l18-8-8 18-2-8z" />
  </svg>
);

const ACTIVITY_LIMIT = 10;
const ACTIVITY_TABS = [
  { key: "all", labelKey: "users.tab_all", emptyKey: "users.no_activity_yet" },
  { key: "call", labelKey: "users.tab_calls", emptyKey: "users.no_call_clicks_yet" },
  { key: "directions", labelKey: "users.tab_directions", emptyKey: "users.no_direction_clicks_yet" },
];

const clickType = (click) => {
  const type = String(click?.buttonType || "").toLowerCase();
  if (type.includes("call")) return "call";
  if (type.includes("direction")) return "directions";
  return type;
};

const KpiTile = ({ icon, label, value, share }) => (
  <div className="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
    <div className="flex items-start justify-between gap-2">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-900 text-white">{icon}</span>
      {share != null && (
        <span className="rounded-full bg-[#EAF6EF] px-2 py-0.5 text-[11px] font-bold text-[#0E7A43] tabular-nums">
          {share}%
        </span>
      )}
    </div>
    <p className="mt-3 text-3xl font-bold tracking-tight text-gray-900 tabular-nums">{value}</p>
    <p className="mt-0.5 text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</p>
  </div>
);

const ShopAnalyticsModal = ({ open, shopId, shopName, onClose }) => {
  const { t } = useTranslation();

  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activityTab, setActivityTab] = useState("all");
  const tabRefs = useRef([]);

  useEffect(() => {
    if (!open || !shopId) return;
    fetchAnalytics();
  }, [open, shopId]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError("");

      if (!getToken()) {
        window.location.href = "/";
        return;
      }

      const data = await apiGet(`/api/admin/shops/${shopId}/analytics`);
      setAnalytics(data.analytics || {});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    if (!window.confirm(t("users.reset_analytics_confirm"))) {
      return;
    }

    try {
      if (!getToken()) {
        window.location.href = "/";
        return;
      }

      await apiDelete(`/api/admin/shops/${shopId}/analytics`);

      setAnalytics({
        callButtonClicks: 0,
        directionsButtonClicks: 0,
        totalClicks: 0,
        lastClickedAt: null,
      });
    } catch (err) {
      setError(err.message);
    }
  };

  if (!open) return null;

  const calls = Number(analytics?.callButtonClicks) || 0;
  const directions = Number(analytics?.directionsButtonClicks) || 0;
  const total = Number(analytics?.totalClicks) || 0;
  const pct = (n) => (total > 0 ? Math.round((n / total) * 100) : 0);
  // API returns the full click history (capped at 1000 server-side), so we
  // filter by type first, then take the last 10 of that type.
  const fullHistory = Array.isArray(analytics?.clickHistory) ? analytics.clickHistory : [];
  const countsByTab = {
    all: fullHistory.length,
    call: fullHistory.filter((c) => clickType(c) === "call").length,
    directions: fullHistory.filter((c) => clickType(c) === "directions").length,
  };
  const history = (
    activityTab === "all" ? fullHistory : fullHistory.filter((c) => clickType(c) === activityTab)
  )
    .slice(-ACTIVITY_LIMIT)
    .reverse();
  const activeTabMeta = ACTIVITY_TABS.find((tab) => tab.key === activityTab) || ACTIVITY_TABS[0];

  const handleTabKeyDown = (e, index) => {
    let next = null;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      const isRtl = document.documentElement.dir === "rtl";
      const forward = (e.key === "ArrowRight") !== isRtl;
      next = (index + (forward ? 1 : -1) + ACTIVITY_TABS.length) % ACTIVITY_TABS.length;
    } else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = ACTIVITY_TABS.length - 1;
    if (next === null) return;
    e.preventDefault();
    setActivityTab(ACTIVITY_TABS[next].key);
    tabRefs.current[next]?.focus();
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      icon={<ChartIcon className="h-4 w-4" />}
      title={t("users.analytics")}
      subtitle={shopName}
      labelId="shop-analytics-title"
      footer={
        <button
          type="button"
          onClick={handleReset}
          disabled={loading}
          className="rounded-xl bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 ring-1 ring-inset ring-red-600/20 transition hover:bg-red-100 disabled:opacity-50"
        >
          {t("users.reset_analytics")}
        </button>
      }
    >
      {loading ? (
        <div className="space-y-4" aria-busy="true">
          <div className="grid gap-3 sm:grid-cols-3">
            <SkeletonBlock className="h-32" />
            <SkeletonBlock className="h-32" />
            <SkeletonBlock className="h-32" />
          </div>
          <SkeletonBlock className="h-24" />
          <SkeletonBlock className="h-40" />
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-800" role="alert">
          {error}
        </div>
      ) : analytics ? (
        <div className="space-y-5">
          {/* KPI tiles */}
          <div className="grid gap-3 sm:grid-cols-3">
            <KpiTile icon={<PhoneIcon className="h-5 w-5" />} label={t("users.call_clicks")} value={calls} share={pct(calls)} />
            <KpiTile icon={<NavigationIcon className="h-5 w-5" />} label={t("users.direction_clicks")} value={directions} share={pct(directions)} />
            <KpiTile icon={<PulseIcon className="h-5 w-5" />} label={t("users.total_clicks")} value={total} />
          </div>

          {/* Split bar */}
          <SectionCard icon={<ChartIcon className="h-4 w-4" />} title={t("users.click_breakdown")}>
            <div className="flex h-3 overflow-hidden rounded-full bg-gray-100">
              <div className="h-full bg-gray-900 transition-all" style={{ width: `${pct(calls)}%` }} />
              <div className="h-full bg-gradient-to-r from-[#0E7A43] to-[#0E7A43] transition-all" style={{ width: `${pct(directions)}%` }} />
            </div>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-gray-600">
                <span className="h-2.5 w-2.5 rounded-full bg-gray-900" /> {t("users.call_clicks")}
                <span className="font-semibold text-gray-900 tabular-nums">{calls}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-gray-600">
                <span className="h-2.5 w-2.5 rounded-full bg-[#0E7A43]" /> {t("users.direction_clicks")}
                <span className="font-semibold text-gray-900 tabular-nums">{directions}</span>
              </span>
            </div>
            <div className="mt-4 border-t border-gray-100 pt-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">{t("users.last_activity")}</p>
              <div className="mt-1">
                <FriendlyDate value={analytics.lastClickedAt} emptyLabel={t("users.not_available")} />
              </div>
            </div>
          </SectionCard>

          {/* Recent activity */}
          <SectionCard
            icon={<ClockIcon className="h-4 w-4" />}
            title={t("users.recent_activity")}
          >
            <div
              role="tablist"
              aria-label={t("users.recent_activity")}
              className="mb-4 inline-flex w-full gap-1 rounded-xl bg-gray-100 p-1 sm:w-auto"
            >
              {ACTIVITY_TABS.map((tab, index) => {
                const selected = tab.key === activityTab;
                return (
                  <button
                    key={tab.key}
                    ref={(el) => {
                      tabRefs.current[index] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`activity-tab-${tab.key}`}
                    aria-selected={selected}
                    aria-controls="activity-tabpanel"
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setActivityTab(tab.key)}
                    onKeyDown={(e) => handleTabKeyDown(e, index)}
                    className={`inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E7A43]/40 sm:flex-none ${
                      selected
                        ? "bg-white text-[#0E7A43] shadow-sm ring-1 ring-[#B7E1C8]"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    {t(tab.labelKey)}
                    <CountPill className={selected ? "" : "opacity-60"}>{countsByTab[tab.key]}</CountPill>
                  </button>
                );
              })}
            </div>

            <div
              role="tabpanel"
              id="activity-tabpanel"
              aria-labelledby={`activity-tab-${activityTab}`}
            >
            {history.length === 0 ? (
              <EmptyState icon={<EmptyBoxIcon className="h-8 w-8" />} title={t(activeTabMeta.emptyKey)} />
            ) : (
              <ul className="max-h-64 divide-y divide-gray-100 overflow-y-auto">
                {history.map((click, idx) => {
                  const isCall = String(click.buttonType || "").toLowerCase().includes("call");
                  return (
                    <li key={idx} className="flex items-center justify-between gap-3 py-2.5">
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${isCall ? "bg-gray-900 text-white" : "bg-[#EAF6EF] text-[#0E7A43]"}`}>
                          {isCall ? <PhoneIcon className="h-4 w-4" /> : <NavigationIcon className="h-4 w-4" />}
                        </span>
                        <span className="truncate text-sm font-semibold capitalize text-gray-900">{click.buttonType}</span>
                      </span>
                      <span className="shrink-0 text-end">
                        <FriendlyDate value={click.clickedAt} inline />
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
            </div>
          </SectionCard>
        </div>
      ) : null}
    </ModalShell>
  );
};

export default ShopAnalyticsModal;
