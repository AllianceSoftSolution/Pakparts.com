// Admin dashboard: KPIs with trends, charts, activity feed and recent
// registrations from GET /api/admin/dashboard/overview (read-only).
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from "recharts";
import { apiGet } from "@/services/api";
import AnchoredMenu from "@/components/common/AnchoredMenu";
import DateCell from "@/components/common/DateCell";
import { Card, Kpi, Skel, Empty } from "@/components/dashboard/overview/DashKit";
import { useFmt } from "@/components/dashboard/overview/fmt";
import { IStore, IUsers, IUser, ITag, IStar, IPhone, INav, IBell, IDoc, IBan, ICheck, ICal, IRefresh } from "@/components/dashboard/overview/icons";

const INDIGO = "#0E7A43";
const PALETTE = ["#0E7A43", "#0D1210", "#10B981", "#F59E0B", "#EF4444", "#0E7A43", "#0E7A43", "#7B8880"];
const STATUS_COLORS = { active: "#10B981", pending: "#F59E0B", suspended: "#EF4444", rejected: "#7B8880", verified: "#0E7A43", unverified: "#F59E0B" };
const RANGES = ["7d", "30d", "90d"];
const tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch { return "UTC"; } })();
const todayStr = () => new Date().toISOString().slice(0, 10);

const ChartBox = ({ loading, empty, emptyText, height = 260, children }) => (
  <div style={{ height }} className="w-full min-w-0" dir="ltr">
    {loading ? <Skel className="h-full w-full" /> : empty ? <Empty text={emptyText} /> : children}
  </div>
);

const TooltipBox = ({ active, payload, label, labelFmt, rtl }) => {
  if (!active || !payload?.length) return null;
  return (
    <div dir={rtl ? "rtl" : "ltr"} className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs shadow-lg">
      {label !== undefined && <p className="mb-1 font-semibold text-gray-900">{labelFmt ? labelFmt(label) : label}</p>}
      {payload.map((p) => (
        <p key={p.dataKey || p.name} className="flex items-center gap-2 text-gray-600">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.payload?.fill }} />
          <span className="flex-1">{p.name}</span>
          <span className="font-semibold tabular-nums text-gray-900">{p.value}</span>
        </p>
      ))}
    </div>
  );
};

const DashboardPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { num, dec, rtl, lang } = useFmt();
  const [range, setRange] = useState("30d");
  const [custom, setCustom] = useState({ from: "", to: "" });
  const [draft, setDraft] = useState({ from: "", to: "" });
  const [customOpen, setCustomOpen] = useState(false);
  const [customErr, setCustomErr] = useState("");
  const customRef = useRef(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (range === "custom" && !(custom.from && custom.to)) return undefined;
    const ctrl = new AbortController();
    const params = new URLSearchParams({ range, tz });
    if (range === "custom") { params.set("from", custom.from); params.set("to", custom.to); }
    Promise.resolve().then(() => { setLoading(true); setError(""); });
    apiGet(`/api/admin/dashboard/overview?${params}`, { signal: ctrl.signal })
      .then((d) => setData(d?.data || null))
      .catch((e) => { if (e.name !== "AbortError") setError(e.message || t("dash.load_error")); })
      .finally(() => { if (!ctrl.signal.aborted) setLoading(false); });
    return () => ctrl.abort();
  }, [range, custom, reload, t]);

  const k = data?.kpis;
  const ch = data?.charts;
  const week = data?.range?.bucket === "week";
  const dayFmt = useMemo(() => new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-US", { month: "short", day: "numeric", timeZone: "UTC" }), [lang]);
  const keyLabel = useCallback((key) => {
    if (!key) return "";
    if (week) return key.replace(/^\d{4}-W/, t("dash.week_short") + " ");
    const [y, m, d] = key.split("-").map(Number);
    return dayFmt.format(new Date(Date.UTC(y, m - 1, d)));
  }, [week, dayFmt, t]);

  const series = ch?.series || [];
  const hasSeries = series.some((p) => p.customers || p.shops || p.calls || p.directions);
  const statusLabel = (s) => t(`dash.status_${s}`, { defaultValue: s });
  const rangeLabel = range === "custom" && custom.from ? `${custom.from} → ${custom.to}` : t(`dash.range_${range}`);
  const vsLabel = t("dash.vs_previous");

  const applyCustom = () => {
    if (!draft.from || !draft.to) return setCustomErr(t("dash.custom_required"));
    if (draft.to < draft.from) return setCustomErr(t("dash.custom_order"));
    if ((new Date(draft.to) - new Date(draft.from)) / 864e5 > 366) return setCustomErr(t("dash.custom_too_long"));
    setCustomErr(""); setCustom(draft); setRange("custom"); setCustomOpen(false);
  };
  const closeCustom = useCallback(() => setCustomOpen(false), []);

  const kpis = [
    { key: "shops", icon: <IStore />, label: t("dash.kpi_shops"), value: num(k?.shops.total), sub: t("dash.kpi_new_in_range", { n: num(k?.shops.new.value) }), trend: k?.shops.new.changePct, to: "/dashboard/shops" },
    { key: "active", icon: <ICheck />, tone: "green", label: t("dash.kpi_active_shops"), value: num(k?.shops.active), sub: t("dash.kpi_pending", { n: num(k?.shops.pending) }) },
    { key: "susp", icon: <IBan />, tone: "red", label: t("dash.kpi_suspended_shops"), value: num(k?.shops.suspended), sub: t("dash.kpi_rejected", { n: num(k?.shops.rejected) }) },
    { key: "merch", icon: <IUsers />, tone: "violet", label: t("dash.kpi_merchants"), value: num(k?.merchants.total), sub: t("dash.kpi_active_suspended", { a: num(k?.merchants.active), s: num(k?.merchants.suspended) }), trend: k?.merchants.new.changePct },
    { key: "cust", icon: <IUser />, tone: "sky", label: t("dash.kpi_customers"), value: num(k?.customers.total), sub: t("dash.kpi_new_in_range", { n: num(k?.customers.new.value) }), trend: k?.customers.new.changePct, to: "/dashboard/users" },
    { key: "catalog", icon: <ITag />, label: t("dash.kpi_catalog"), value: num(k?.catalog.brands), sub: t("dash.kpi_catalog_sub", { m: num(k?.catalog.models), y: num(k?.catalog.years) }), to: "/dashboard/brands" },
    { key: "reviews", icon: <IStar />, tone: "amber", label: t("dash.kpi_rating"), value: k ? `${dec(k.reviews.avgRating)} / ${num(5)}` : "–", sub: t("dash.kpi_reviews", { n: num(k?.reviews.total) }), trend: k?.reviews.new.changePct },
    { key: "calls", icon: <IPhone />, tone: "green", label: t("dash.kpi_calls"), value: num(k?.clicks.calls.value), sub: t("dash.kpi_all_time", { n: num(k?.clicks.totalCalls) }), trend: k?.clicks.calls.changePct },
    { key: "dirs", icon: <INav />, tone: "sky", label: t("dash.kpi_directions"), value: num(k?.clicks.directions.value), sub: t("dash.kpi_all_time", { n: num(k?.clicks.totalDirections) }), trend: k?.clicks.directions.changePct },
    { key: "notif", icon: <IBell />, label: t("dash.kpi_notifications"), value: num(k?.notifications.sent.value), sub: t("dash.kpi_all_time", { n: num(k?.notifications.total) }), trend: k?.notifications.sent.changePct, to: "/dashboard/notifications" },
    { key: "docs", icon: <IDoc />, tone: "amber", label: t("dash.kpi_pending_docs"), value: num(k?.pendingDocs), sub: t("dash.kpi_pending_docs_sub"), to: "/dashboard/shops" },
  ];

  const axis = { tick: { fontSize: 11, fill: "#55625A" }, tickLine: false, axisLine: false };
  const tip = (fmt) => <Tooltip content={<TooltipBox labelFmt={fmt} rtl={rtl} />} cursor={{ fill: "rgba(79,70,229,0.06)" }} />;
  const activityIcon = { shop: <IStore />, merchant: <IUsers />, customer: <IUser />, review: <IStar />, notification: <IBell /> };

  return (
    <div className="mx-auto max-w-[1400px] space-y-5">
      {/* Title + range */}
      <div className="flex flex-col gap-3 rounded-3xl border border-gray-200/80 bg-gradient-to-br from-white via-white to-[#EAF6EF] p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:p-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">{t("dashboard.heading")}</h1>
          <p className="mt-1 text-sm text-[#0E7A43]">{t("dash.subtitle")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="radiogroup" aria-label={t("dash.range_label")} className="inline-flex rounded-xl border border-gray-200 bg-white p-1 shadow-sm">
            {RANGES.map((r) => (
              <button key={r} type="button" role="radio" aria-checked={range === r} onClick={() => setRange(r)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${range === r ? "bg-black text-white shadow" : "text-gray-600 hover:bg-gray-100"}`}>
                {t(`dash.range_${r}`)}
              </button>
            ))}
            <button ref={customRef} type="button" role="radio" aria-checked={range === "custom"} aria-haspopup="dialog" aria-expanded={customOpen}
              onClick={() => { setDraft(custom.from ? custom : { from: new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10), to: todayStr() }); setCustomErr(""); setCustomOpen((o) => !o); }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${range === "custom" ? "bg-black text-white shadow" : "text-gray-600 hover:bg-gray-100"}`}>
              <span className="[&>svg]:h-3.5 [&>svg]:w-3.5"><ICal /></span>{t("dash.range_custom")}
            </button>
          </div>
          <button type="button" onClick={() => setReload((v) => v + 1)} disabled={loading} aria-label={t("dashboard.refresh")} title={t("dashboard.refresh")}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-black text-white shadow-[0_8px_20px_-8px_rgba(0,0,0,0.5)] transition hover:bg-gray-900 disabled:opacity-70">
            <IRefresh spin={loading} />
          </button>
        </div>
      </div>

      <AnchoredMenu open={customOpen} anchorRef={customRef} onClose={closeCustom} width={300} label={t("dash.range_custom")}>
        <div className="space-y-3 p-4">
          <p className="text-sm font-semibold text-gray-900">{t("dash.range_custom")}</p>
          {[["from", t("dash.from")], ["to", t("dash.to")]].map(([f, l]) => (
            <label key={f} className="block text-xs font-medium text-gray-600">
              {l}
              <input type="date" value={draft[f]} max={todayStr()} onChange={(e) => setDraft((d) => ({ ...d, [f]: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#0E7A43] focus:outline-none focus:ring-1 focus:ring-[#0E7A43]" />
            </label>
          ))}
          {customErr && <p role="alert" className="text-xs text-red-600">{customErr}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={closeCustom} className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-50">{t("common.cancel")}</button>
            <button type="button" onClick={applyCustom} className="rounded-xl bg-black px-4 py-2 text-xs font-semibold text-white hover:bg-gray-900">{t("dash.apply")}</button>
          </div>
        </div>
      </AnchoredMenu>

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button type="button" onClick={() => setReload((v) => v + 1)} className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-red-700 shadow-sm">{t("dashboard.try_again")}</button>
        </div>
      )}

      <p className="text-xs text-gray-500">{t("dash.showing", { range: rangeLabel })} · {vsLabel}</p>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {kpis.map(({ key, to, ...p }) => <Kpi key={key} loading={loading && !data} onClick={to ? () => navigate(to) : undefined} {...p} />)}
      </div>

      {/* Growth + activity */}
      <div className="grid gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2" title={t("dash.chart_registrations")} subtitle={t("dash.chart_registrations_sub")}>
          <ChartBox loading={loading && !data} empty={!hasSeries} emptyText={t("dash.empty_range")} height={280}>
            <ResponsiveContainer>
              <AreaChart data={series} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  {[["gC", INDIGO], ["gS", "#10B981"]].map(([id, c]) => (
                    <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={c} stopOpacity={0.25} /><stop offset="100%" stopColor={c} stopOpacity={0} /></linearGradient>
                  ))}
                </defs>
                <CartesianGrid stroke="#EFF4F1" vertical={false} />
                <XAxis dataKey="key" tickFormatter={keyLabel} reversed={rtl} minTickGap={24} {...axis} />
                <YAxis tickFormatter={num} allowDecimals={false} orientation={rtl ? "right" : "left"} width={40} {...axis} />
                {tip(keyLabel)}
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                <Area isAnimationActive={false} type="monotone" dataKey="customers" name={t("dash.s_customers")} stroke={INDIGO} fill="url(#gC)" strokeWidth={2} />
                <Area isAnimationActive={false} type="monotone" dataKey="shops" name={t("dash.s_shops")} stroke="#10B981" fill="url(#gS)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </ChartBox>
        </Card>

        <Card title={t("dash.activity")} subtitle={t("dash.activity_sub")} bodyClassName="!p-0">
          {loading && !data ? (
            <div className="space-y-3 p-4">{[0, 1, 2, 3, 4].map((i) => <Skel key={i} className="h-10" />)}</div>
          ) : !data?.activity?.length ? <Empty text={t("dash.empty_activity")} /> : (
            <ul className="max-h-[320px] divide-y divide-gray-100 overflow-y-auto">
              {data.activity.map((a) => (
                <li key={`${a.type}-${a.refId}`} className="flex items-center gap-3 px-4 py-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EAF6EF] text-[#0E7A43] [&>svg]:h-4 [&>svg]:w-4">{activityIcon[a.type]}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-gray-900">{a.title || "—"}</p>
                    <p className="truncate text-[11px] text-gray-500">
                      {t(`dash.act_${a.type}`)}
                      {a.type === "review" && a.rating ? ` · ★ ${dec(a.rating)}` : ""}
                      {a.type === "shop" && a.status ? ` · ${statusLabel(a.status)}` : ""}
                    </p>
                  </div>
                  <span className="shrink-0"><DateCell inline relativeOnly value={a.at} /></span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Shop activity + status */}
      <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
        <Card className="xl:col-span-2" title={t("dash.chart_engagement")} subtitle={t("dash.chart_engagement_sub")}>
          <ChartBox loading={loading && !data} empty={!series.some((p) => p.calls || p.directions)} emptyText={t("dash.empty_range")}>
            <ResponsiveContainer>
              <BarChart data={series} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid stroke="#EFF4F1" vertical={false} />
                <XAxis dataKey="key" tickFormatter={keyLabel} reversed={rtl} minTickGap={24} {...axis} />
                <YAxis tickFormatter={num} allowDecimals={false} orientation={rtl ? "right" : "left"} width={40} {...axis} />
                {tip(keyLabel)}
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                <Bar isAnimationActive={false} dataKey="calls" name={t("dash.s_calls")} stackId="a" fill={INDIGO} radius={[0, 0, 0, 0]} />
                <Bar isAnimationActive={false} dataKey="directions" name={t("dash.s_directions")} stackId="a" fill="#0D1210" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartBox>
        </Card>

        <Card title={t("dash.chart_status")} subtitle={t("dash.chart_status_sub")}>
          <ChartBox loading={loading && !data} empty={!ch?.shopsByStatus?.some((x) => x.count)} emptyText={t("dash.empty_shops")}>
            <ResponsiveContainer>
              <BarChart layout="vertical" data={[...(ch?.shopsByStatus || []), ...(ch?.shopsByDocStatus || [])].map((x) => ({ ...x, label: statusLabel(x.name) }))} margin={{ top: 0, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#EFF4F1" horizontal={false} />
                <XAxis type="number" tickFormatter={num} allowDecimals={false} reversed={rtl} {...axis} />
                <YAxis type="category" dataKey="label" width={84} interval={0} orientation={rtl ? "right" : "left"} {...axis} tick={{ fontSize: 11, fill: "#29342E" }} />
                {tip()}
                <Bar isAnimationActive={false} dataKey="count" name={t("dash.s_shops")} radius={rtl ? [6, 0, 0, 6] : [0, 6, 6, 0]} barSize={14}>
                  {[...(ch?.shopsByStatus || []), ...(ch?.shopsByDocStatus || [])].map((x) => <Cell key={x.name} fill={STATUS_COLORS[x.name] || INDIGO} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartBox>
        </Card>
      </div>

      {/* Brands / business types / top shops */}
      <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
        <Card title={t("dash.chart_brands")} subtitle={t("dash.chart_brands_sub")}>
          <ChartBox loading={loading && !data} empty={!ch?.topBrands?.length} emptyText={t("dash.empty_shops")}>
            <ResponsiveContainer>
              <BarChart layout="vertical" data={ch?.topBrands || []} margin={{ top: 0, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#EFF4F1" horizontal={false} />
                <XAxis type="number" tickFormatter={num} allowDecimals={false} reversed={rtl} {...axis} />
                <YAxis type="category" dataKey="name" width={90} orientation={rtl ? "right" : "left"} {...axis} tick={{ fontSize: 11, fill: "#29342E" }} />
                {tip()}
                <Bar isAnimationActive={false} dataKey="count" name={t("dash.s_shops")} fill={INDIGO} radius={rtl ? [6, 0, 0, 6] : [0, 6, 6, 0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </ChartBox>
        </Card>

        <Card title={t("dash.chart_business")} subtitle={t("dash.chart_business_sub")}>
          <ChartBox loading={loading && !data} empty={!ch?.businessTypes?.length} emptyText={t("dash.empty_shops")}>
            <ResponsiveContainer>
              <PieChart>
                <Pie isAnimationActive={false} data={ch?.businessTypes || []} dataKey="count" nameKey="name" innerRadius="55%" outerRadius="80%" paddingAngle={2} stroke="none">
                  {(ch?.businessTypes || []).map((x, i) => <Cell key={x.name} fill={PALETTE[i % PALETTE.length]} />)}
                </Pie>
                <Tooltip content={<TooltipBox rtl={rtl} />} />
                <Legend iconType="circle" layout="horizontal" verticalAlign="bottom" wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </ChartBox>
        </Card>

        <Card title={t("dash.top_shops")} subtitle={t("dash.top_shops_sub")} className="lg:col-span-2 xl:col-span-1" bodyClassName="!p-0">
          {loading && !data ? <div className="space-y-3 p-4">{[0, 1, 2, 3].map((i) => <Skel key={i} className="h-11" />)}</div>
            : !ch?.topShops?.length ? <Empty text={t("dash.empty_clicks")} /> : (
              <ol className="divide-y divide-gray-100">
                {ch.topShops.map((s, i) => {
                  const max = ch.topShops[0].total || 1;
                  return (
                    <li key={s.shopId}>
                      <button type="button" disabled={!s.merchantId} onClick={() => navigate(`/dashboard/shops/${s.merchantId}/${s.shopId}`)}
                        className="flex w-full items-center gap-3 px-4 py-3 text-start transition hover:bg-[#EAF6EF] disabled:cursor-default">
                        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${i === 0 ? "bg-black text-white" : "bg-gray-100 text-gray-700"}`}>{num(i + 1)}</span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-gray-900">{s.name}</p>
                          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-gray-100"><div className="h-full rounded-full bg-[#0E7A43]" style={{ width: `${(s.total / max) * 100}%` }} /></div>
                        </div>
                        <div className="shrink-0 text-end text-[11px] leading-tight text-gray-500 tabular-nums">
                          <p><span className="font-semibold text-gray-900">{num(s.calls)}</span> {t("dash.s_calls")}</p>
                          <p><span className="font-semibold text-gray-900">{num(s.directions)}</span> {t("dash.s_directions")}</p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
        </Card>
      </div>

      {/* Recent registrations */}
      <Card title={t("dash.recent_registrations")} subtitle={t("dash.recent_registrations_sub")} bodyClassName="!p-0"
        action={<button type="button" onClick={() => navigate("/dashboard/shops")} className="rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 transition hover:border-[#B7E1C8] hover:bg-[#EAF6EF] hover:text-[#0E7A43]">{t("dash.view_all")}</button>}>
        {loading && !data ? <div className="space-y-3 p-4">{[0, 1, 2].map((i) => <Skel key={i} className="h-10" />)}</div>
          : !data?.recentRegistrations?.length ? <Empty text={t("dash.empty_registrations")} /> : (
            <>
              <ul className="divide-y divide-gray-100 md:hidden">
                {data.recentRegistrations.map((r) => (
                  <li key={r.id} className="flex items-center gap-3 px-4 py-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0E7A43] text-xs font-bold text-white">{String(r.fullName || "?").slice(0, 2).toUpperCase()}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-gray-900">{r.fullName}</p>
                      <p className="truncate text-xs text-gray-500">{r.shop?.shopName || t("dash.no_shop")}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2"><StatusDot s={r.status} label={statusLabel(r.status)} /><DateCell inline value={r.createdAt} /></div>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gradient-to-r from-[#EAF6EF] via-[#F5F8F6] to-[#F5F8F6] text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                      <th className="px-5 py-3 text-start">{t("dash.col_owner")}</th>
                      <th className="px-3 py-3 text-start">{t("dash.col_shop")}</th>
                      <th className="w-[120px] px-3 py-3 text-start">{t("common.status")}</th>
                      <th className="w-[130px] px-3 py-3 text-start">{t("dash.col_docs")}</th>
                      <th className="w-[150px] px-3 py-3 text-start">{t("dash.col_registered")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentRegistrations.map((r) => (
                      <tr key={r.id} className="border-b border-gray-100 last:border-0 hover:bg-[#F6FBF8]">
                        <td className="px-5 py-3"><p className="font-semibold text-gray-900">{r.fullName}</p><p className="text-xs text-gray-500">{r.email}</p></td>
                        <td className="px-3 py-3 text-gray-700">{r.shop?.shopName || <span className="text-gray-400">{t("dash.no_shop")}</span>}</td>
                        <td className="px-3 py-3"><StatusDot s={r.status} label={statusLabel(r.status)} /></td>
                        <td className="px-3 py-3">{r.shop?.documentationStatus ? <StatusDot s={r.shop.documentationStatus} label={statusLabel(r.shop.documentationStatus)} /> : "–"}</td>
                        <td className="px-3 py-3"><DateCell value={r.createdAt} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
      </Card>
    </div>
  );
};

const StatusDot = ({ s, label }) => (
  <span className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-gray-700">
    <span className="h-1.5 w-1.5 rounded-full" style={{ background: STATUS_COLORS[s] || "#7B8880" }} />{label}
  </span>
);

export default DashboardPage;
