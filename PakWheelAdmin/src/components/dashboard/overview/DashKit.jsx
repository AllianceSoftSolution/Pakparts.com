// Building blocks for the admin dashboard (cards, trend pill, skeletons, empty).
import React from "react";
import { useTranslation } from "react-i18next";
import { useFmt } from "./fmt";

export const Card = ({ title, subtitle, action, children, className = "", bodyClassName = "" }) => (
  <section className={`min-w-0 rounded-2xl border border-gray-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)] ${className}`}>
    {(title || action) && (
      <header className="flex flex-wrap items-start justify-between gap-2 border-b border-gray-100 px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold tracking-tight text-gray-900">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-gray-500">{subtitle}</p>}
        </div>
        {action}
      </header>
    )}
    <div className={`p-4 sm:p-5 ${bodyClassName}`}>{children}</div>
  </section>
);

export const Skel = ({ className = "" }) => <div className={`animate-pulse rounded-lg bg-gray-100 ${className}`} />;

export const Empty = ({ text }) => (
  <div className="flex h-full min-h-[160px] flex-col items-center justify-center gap-2 text-center">
    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EAF6EF] text-[#0E7A43]">
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true"><path d="M3 3v18h18" /><path d="m7 15 4-4 3 3 5-6" /></svg>
    </span>
    <p className="text-sm text-gray-500">{text}</p>
  </div>
);

export const TrendPill = ({ change, invert = false }) => {
  const { t } = useTranslation();
  const { pct } = useFmt();
  if (change === null || change === undefined) return <span className="rounded-full bg-[#EAF6EF] px-2 py-0.5 text-[11px] font-semibold text-[#0E7A43]">{t("dash.new_badge")}</span>;
  const up = change > 0, flat = change === 0;
  const good = invert ? !up : up;
  const tone = flat ? "bg-gray-100 text-gray-600" : good ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700";
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${tone}`} dir="ltr">
      {!flat && <svg className={`h-3 w-3 ${up ? "" : "rotate-180"}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true"><path d="m6 15 6-6 6 6" strokeLinecap="round" strokeLinejoin="round" /></svg>}
      {pct(change)}
    </span>
  );
};

export const Kpi = ({ icon, label, value, sub, trend, invert, loading, tone = "indigo", onClick }) => {
  const tones = { indigo: "bg-[#EAF6EF] text-[#0E7A43]", green: "bg-emerald-50 text-emerald-600", red: "bg-red-50 text-red-600", amber: "bg-amber-50 text-amber-600", dark: "bg-gray-900 text-white", violet: "bg-emerald-50 text-emerald-600", sky: "bg-sky-50 text-sky-600" };
  const Tag = onClick ? "button" : "div";
  return (
    <Tag type={onClick ? "button" : undefined} onClick={onClick}
      className={`group flex min-w-0 flex-col gap-3 rounded-2xl border border-gray-200/80 bg-white p-4 text-start shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition ${onClick ? "hover:-translate-y-0.5 hover:border-[#B7E1C8] hover:shadow-md focus:outline-none focus-visible:ring-4 focus-visible:ring-[#0E7A43]/20" : ""}`}>
      <div className="flex items-center justify-between gap-2">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl [&>svg]:h-[18px] [&>svg]:w-[18px] ${tones[tone]}`}>{icon}</span>
        {!loading && trend !== undefined && <TrendPill change={trend} invert={invert} />}
      </div>
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-gray-500">{label}</p>
        {loading ? <Skel className="mt-1.5 h-7 w-20" /> : <p className="mt-0.5 truncate text-2xl font-bold tracking-tight text-gray-900 tabular-nums">{value}</p>}
        {loading ? <Skel className="mt-1.5 h-3 w-28" /> : sub && <p className="mt-1 truncate text-[11px] text-gray-500">{sub}</p>}
      </div>
    </Tag>
  );
};
