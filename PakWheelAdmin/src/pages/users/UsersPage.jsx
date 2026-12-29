// Admin "Users" module: customers (role "user"), same set as the dashboard
// Customers card. List + filters + sort, details, edit, suspend/activate,
// delete (server cascades reviews/reactions), bulk actions.
import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { getToken, API_BASE_URL, apiGet, apiPost, apiPatch, apiDelete } from "@/services/api";
import { ModalShell, SectionCard, FriendlyDate, EmptyState, SkeletonBlock } from "@/components/shops/ui/ModalKit";
import CatalogConfirmModal from "@/components/common/CatalogConfirm";
import { DetailHero, StatTiles, InfoGrid } from "@/components/common/CatalogDetail";
import { BLACK_BTN, OUTLINE_BTN } from "@/components/common/catalogStyles";
import { PencilIcon, BinIcon, BanIcon, CheckCircleIcon, KeyIcon, EyeIcon } from "@/components/common/CatalogIcons";
import { XIcon } from "@/components/shops/ui/ShopPageIcons";
import Loader from "@/components/common/Loader";
import DateCell from "@/components/common/DateCell";
import FieldIconWrap from "@/components/common/FieldIconWrap";
import { CatalogHeader, CatalogToolbar, CatalogFilter, CatalogTable, CatalogPagination, CatalogToast, Avatar } from "@/components/common/CatalogKit";
import { useListSort, applySortParams } from "@/components/common/catalogSort";
import { LockFieldIcon, UserFieldIcon, MailFieldIcon, PhoneFieldIcon, MapPinFieldIcon, ShieldFieldIcon, CalendarFieldIcon, KeyFieldIcon, MessageFieldIcon } from "@/components/common/FieldIcons";

const LIMIT = 10;
const imgUrl = (u) => (!u ? null : /^(https?:|data:|blob:)/.test(u) ? u : `${API_BASE_URL}${u.startsWith("/") ? "" : "/"}${u}`);
const displayName = (u) => [u?.fullName, u?.lastName].filter(Boolean).join(" ").trim() || u?.email || "-";
const daysAgoIso = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);

/* ---------- badges ---------- */
const Pill = ({ tone, children, dot = true }) => {
  const tones = {
    green: "bg-emerald-50 text-emerald-700 ring-emerald-600/20", red: "bg-red-50 text-red-700 ring-red-600/20",
    gray: "bg-gray-100 text-gray-700 ring-gray-500/20", sky: "bg-sky-50 text-sky-700 ring-sky-600/20", dark: "bg-gray-900 text-white ring-gray-900",
  };
  const dots = { green: "bg-emerald-500", red: "bg-red-500", gray: "bg-gray-400", sky: "bg-sky-500", dark: "bg-white" };
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${tones[tone]}`}>
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${dots[tone]}`} />}
      {children}
    </span>
  );
};
const StatusBadge = ({ status }) => {
  const { t } = useTranslation();
  return status === "suspended" ? <Pill tone="red">{t("customers.status_suspended")}</Pill> : <Pill tone="green">{t("customers.status_active")}</Pill>;
};
const ProviderBadge = ({ provider }) => {
  const { t } = useTranslation();
  const label = { google: t("customers.provider_google"), apple: t("customers.provider_apple") }[provider] || t("customers.provider_email");
  return <Pill tone={provider === "apple" ? "dark" : provider === "google" ? "sky" : "gray"} dot={false}>{label}</Pill>;
};
const VerifiedBadge = ({ verified }) => {
  const { t } = useTranslation();
  return verified ? <Pill tone="green" dot={false}>{t("customers.verified")}</Pill> : <Pill tone="gray" dot={false}>{t("customers.unverified")}</Pill>;
};

/* ---------- summary ---------- */
const SummaryCards = ({ summary, loading }) => {
  const { t, i18n } = useTranslation();
  const fmt = (n) => (typeof n === "number" ? new Intl.NumberFormat(i18n.language).format(n) : "–");
  const items = [
    { key: "total", label: t("customers.sum_total"), value: summary?.total, tone: "text-gray-900" },
    { key: "active", label: t("customers.sum_active"), value: summary?.active, tone: "text-emerald-600" },
    { key: "suspended", label: t("customers.sum_suspended"), value: summary?.suspended, tone: "text-red-600" },
    { key: "new", label: t("customers.sum_new30"), value: summary?.newLast30Days, tone: "text-[#0E7A43]" },
  ];
  return (
    <div data-users-summary className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map((c) => (
        <div key={c.key} className="min-w-0 rounded-2xl border border-gray-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-gray-500">{c.label}</p>
          {loading && !summary ? <SkeletonBlock className="mt-2 h-7 w-14" /> : <p className={`mt-1 text-2xl font-bold tabular-nums ${c.tone}`}>{fmt(c.value)}</p>}
        </div>
      ))}
    </div>
  );
};

/* ---------- details popup ---------- */
const CustomerDetails = ({ customer: base, onClose, onEdit, onPassword }) => {
  const { t } = useTranslation();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const id = base?.id;
  useEffect(() => {
    if (!id) return undefined;
    const c = new AbortController();
    apiGet(`/api/admin/customers/${id}`, { signal: c.signal })
      .then((d) => setData(d))
      .catch((e) => { if (e.name !== "AbortError") setError(e.message || t("customers.load_error")); });
    return () => c.abort();
  }, [id, t]);
  if (!base) return null;
  const u = data?.customer || base;
  const a = data?.activity;
  return (
    <ModalShell open onClose={onClose} title={t("customers.details_title")} icon={<UserFieldIcon />} maxWidth="max-w-2xl" bodyClassName="bg-[#F5F8F6]"
      footer={<button type="button" onClick={() => onEdit(u)} className={BLACK_BTN}><PencilIcon />{t("customers.edit")}</button>}>
      <div className="space-y-4">
        <DetailHero image={imgUrl(u.avatar)} name={displayName(u)} subtitle={u.email} icon={<UserFieldIcon />} badge={<StatusBadge status={u.status} />} />
        {error && <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</div>}
        <StatTiles items={[
          { key: "rev", label: t("customers.reviews"), value: a?.reviews, loading: !a && !error },
          { key: "like", label: t("customers.likes"), value: a?.likes, loading: !a && !error },
          { key: "dis", label: t("customers.dislikes"), value: a?.dislikes, loading: !a && !error },
        ]} />
        <SectionCard icon={<UserFieldIcon />} title={t("customers.profile_section")}>
          <InfoGrid rows={[
            { label: t("customers.f_email"), value: <span dir="ltr">{u.email}</span> },
            { label: t("customers.f_phone"), value: u.phone ? <span dir="ltr">{u.phone}</span> : "-" },
            { label: t("customers.f_location"), value: u.location || "-" },
            { label: t("customers.f_provider"), value: <ProviderBadge provider={u.provider} /> },
            { label: t("customers.f_verified"), value: <VerifiedBadge verified={u.isEmailVerified} /> },
            { label: t("customers.f_status"), value: <StatusBadge status={u.status} /> },
            { label: t("customers.f_joined"), value: <FriendlyDate value={u.createdAt} /> },
            { label: t("customers.f_last_login"), value: <FriendlyDate value={u.lastLoginAt} emptyLabel={t("customers.never")} /> },
          ]} />
        </SectionCard>
        <SectionCard icon={<LockFieldIcon />} title={t("customers.pw_section")}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="min-w-0 text-sm text-gray-600">{u.provider && u.provider !== "email" ? t("customers.pw_section_social", { provider: t(`customers.provider_${u.provider}`) }) : t("customers.pw_section_hint")}</p>
            <button type="button" data-details-password onClick={() => onPassword(u)} className={`${OUTLINE_BTN} h-11 shrink-0 !py-0`}><KeyIcon />{t("customers.change_password")}</button>
          </div>
        </SectionCard>
        <SectionCard icon={<MessageFieldIcon />} title={t("customers.recent_reviews")}>
          {!a && !error ? (
            <div className="space-y-2"><SkeletonBlock className="h-12 w-full" /><SkeletonBlock className="h-12 w-full" /></div>
          ) : a?.recentReviews?.length ? (
            <ul data-recent-reviews className="divide-y divide-gray-100">
              {a.recentReviews.map((r) => (
                <li key={r.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <p className="min-w-0 truncate text-sm font-semibold text-gray-900">{r.shop?.name || t("customers.deleted_shop")}</p>
                    {r.rating != null && <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700 tabular-nums" dir="ltr">★ {r.rating}</span>}
                  </div>
                  {r.reviewDetail && <p className="mt-1 line-clamp-3 break-words text-sm text-gray-600">{r.reviewDetail}</p>}
                  <div className="mt-1"><DateCell inline value={r.createdAt} /></div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon={<MessageFieldIcon />} title={t("customers.no_reviews")} />
          )}
        </SectionCard>
      </div>
    </ModalShell>
  );
};

/* ---------- edit form ---------- */
const inputCls = (err) => `w-full rounded-2xl border bg-white px-4 py-2.5 ps-10 text-sm focus:outline-none focus:ring-1 ${err ? "border-red-400 focus:border-red-500 focus:ring-red-500" : "border-gray-200 focus:border-[#0E7A43] focus:ring-[#0E7A43]"}`;
const CustomerEditModal = ({ customer, onClose, onSaved, showToast }) => {
  const { t } = useTranslation();
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm({
    defaultValues: {
      fullName: customer?.fullName || "", lastName: customer?.lastName || "", email: customer?.email || "",
      phone: customer?.phone || "", location: customer?.location || "", isEmailVerified: Boolean(customer?.isEmailVerified),
    },
  });
  if (!customer) return null;
  const onSubmit = async (v) => {
    try {
      const res = await apiPatch(`/api/admin/customers/${customer.id}`, {
        fullName: v.fullName.trim(), lastName: v.lastName.trim(), email: v.email.trim(), phone: v.phone.trim(), location: v.location.trim(), isEmailVerified: Boolean(v.isEmailVerified),
      });
      showToast(t("customers.updated"), "success");
      onSaved(res.customer);
    } catch (err) {
      const fieldErrs = err?.data?.errors || err?.errors || err?.response?.data?.errors;
      if (fieldErrs && typeof fieldErrs === "object") Object.entries(fieldErrs).forEach(([k, m]) => setError(k, { type: "server", message: k === "email" && /in use/i.test(m) ? t("customers.email_taken") : m }));
      if (/in use/i.test(err?.message || "")) setError("email", { type: "server", message: t("customers.email_taken") });
      showToast(/in use/i.test(err?.message || "") ? t("customers.email_taken") : err?.message || t("customers.update_error"), "error");
    }
  };
  const close = () => !isSubmitting && onClose();
  const Field = ({ name, label, icon, required, type = "text", rules, dir, autoComplete }) => (
    <div>
      <label htmlFor={`cust-${name}`} className="mb-1 block text-sm font-medium text-gray-900">{label}{required && <span className="text-red-500"> *</span>}</label>
      <FieldIconWrap icon={icon} error={!!errors[name]}>
        <input id={`cust-${name}`} type={type} dir={dir} autoComplete={autoComplete} aria-invalid={!!errors[name]} className={inputCls(errors[name])} {...register(name, rules)} />
      </FieldIconWrap>
      {errors[name] && <p className="mt-1 text-xs text-red-600" role="alert">{errors[name].message}</p>}
    </div>
  );
  return (
    <ModalShell open onClose={close} title={t("customers.edit_title")} icon={<PencilIcon />} maxWidth="max-w-lg" closeDisabled={isSubmitting}
      overlay={isSubmitting && <Loader overlay />} hideDefaultClose noFooter bodyClassName="bg-white !pb-0">
      <form data-customer-form noValidate className="flex min-h-full flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
        <div className="grid gap-4 sm:grid-cols-2">
          {Field({ name: "fullName", label: t("customers.f_first_name"), icon: <UserFieldIcon />, required: true, autoComplete: "off",
            rules: { validate: (x) => (x.trim() ? true : t("customers.v_name_required")), maxLength: { value: 100, message: t("customers.v_max", { n: 100 }) } } })}
          {Field({ name: "lastName", label: t("customers.f_last_name"), icon: <UserFieldIcon />, autoComplete: "off", rules: { maxLength: { value: 100, message: t("customers.v_max", { n: 100 }) } } })}
        </div>
        {Field({ name: "email", label: t("customers.f_email"), icon: <MailFieldIcon />, required: true, type: "email", dir: "ltr", autoComplete: "off",
          rules: { validate: (x) => (!x.trim() ? t("customers.v_email_required") : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x.trim()) ? true : t("customers.v_email_invalid")) } })}
        {Field({ name: "phone", label: t("customers.f_phone"), icon: <PhoneFieldIcon />, type: "tel", dir: "ltr", autoComplete: "off",
          rules: { validate: (x) => (!x.trim() || /^\+?[\d\s()-]{6,30}$/.test(x.trim()) ? true : t("customers.v_phone_invalid")) } })}
        {Field({ name: "location", label: t("customers.f_location"), icon: <MapPinFieldIcon />, autoComplete: "off", rules: { maxLength: { value: 200, message: t("customers.v_max", { n: 200 }) } } })}
        <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-gray-200 px-4 py-3">
          <span className="text-gray-400 [&>svg]:h-4 [&>svg]:w-4"><ShieldFieldIcon /></span>
          <span className="min-w-0 flex-1 text-sm font-medium text-gray-900">{t("customers.f_verified_toggle")}</span>
          <input type="checkbox" className="h-[18px] w-[18px] accent-black" {...register("isEmailVerified")} />
        </label>
        <div className="sticky bottom-0 z-[2] -mx-3 mt-auto grid grid-cols-2 gap-2 border-t border-gray-200 bg-white px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:flex sm:justify-end sm:px-6 [&>button]:h-11 [&>button]:py-0 sm:[&>button]:min-w-[7.5rem]">
          <button type="button" onClick={close} disabled={isSubmitting} className={OUTLINE_BTN}>{t("common.cancel")}</button>
          <button type="submit" disabled={isSubmitting} aria-busy={isSubmitting} className={`${BLACK_BTN} disabled:cursor-not-allowed disabled:opacity-80`}>
            {isSubmitting && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />}
            {isSubmitting ? t("customers.saving") : t("customers.save")}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* ---------- change password ---------- */
// Mirrors the backend rule (auth.validator passwordRule): 6-128 characters.
const PW_MIN = 6;
const PW_MAX = 128;
const EyeOffIcon = () => (
  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24M10.73 5.08A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a13.2 13.2 0 0 1-1.67 2.68M6.61 6.61A13.5 13.5 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.39-1.61M2 2l20 20" />
  </svg>
);
const pwStrength = (v = "") => {
  if (v.length < PW_MIN) return 0;
  const variety = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(v)).length;
  return v.length >= 10 && variety >= 3 ? 3 : v.length >= 8 && variety >= 2 ? 2 : 1;
};
const CustomerPasswordModal = ({ customer, onClose, onDone, showToast }) => {
  const { t } = useTranslation();
  const [show, setShow] = useState({ newPassword: false, confirmPassword: false });
  const { register, handleSubmit, control, setError, formState: { errors, isSubmitting } } = useForm({ mode: "onTouched", defaultValues: { newPassword: "", confirmPassword: "" } });
  const pw = useWatch({ control, name: "newPassword" }) || "";
  const strength = pwStrength(pw);
  const social = customer?.provider && customer.provider !== "email";
  const close = () => !isSubmitting && onClose();
  const onSubmit = async (v) => {
    try {
      await apiPatch(`/api/admin/customers/${customer.id}/password`, { newPassword: v.newPassword, confirmPassword: v.confirmPassword });
      showToast(t("customers.pw_updated"), "success");
      onDone();
    } catch (err) {
      const fe = err?.data?.errors;
      const mapped = fe && typeof fe === "object" ? Object.keys(fe).filter((k) => k === "newPassword" || k === "confirmPassword") : [];
      // Field errors show under the inputs in the backend rule wording; the toast stays localized.
      mapped.forEach((k) => setError(k, { type: "server", message: k === "confirmPassword" ? t("customers.pw_v_mismatch") : t("customers.pw_v_range", { min: PW_MIN, max: PW_MAX }) }));
      showToast(mapped.length ? t("customers.pw_error") : err?.message || t("customers.pw_error"), "error");
    }
  };
  const field = (name, label, rules, autoComplete) => (
    <div>
      <label htmlFor={`cust-${name}`} className="mb-1 block text-sm font-medium text-gray-900">{label}<span className="text-red-500"> *</span></label>
      <FieldIconWrap icon={<LockFieldIcon />} error={!!errors[name]}>
        <input id={`cust-${name}`} type={show[name] ? "text" : "password"} dir="ltr" autoComplete={autoComplete} maxLength={PW_MAX + 1} aria-invalid={!!errors[name]}
          className={`${inputCls(errors[name])} pe-11`} {...register(name, rules)} />
        <button type="button" data-eye={name} onClick={() => setShow((x) => ({ ...x, [name]: !x[name] }))}
          aria-label={show[name] ? t("customers.pw_hide") : t("customers.pw_show")} aria-pressed={show[name]}
          className="absolute inset-y-0 end-0 flex w-11 items-center justify-center rounded-e-2xl text-gray-400 transition hover:text-gray-700 focus:outline-none focus-visible:text-gray-900">
          {show[name] ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      </FieldIconWrap>
      {errors[name] && <p className="mt-1 text-xs text-red-600" role="alert">{errors[name].message}</p>}
    </div>
  );
  const bars = ["bg-red-500", "bg-amber-500", "bg-emerald-500"];
  return (
    <ModalShell open onClose={close} title={t("customers.change_password")} subtitle={displayName(customer)} icon={<KeyIcon />} maxWidth="max-w-md" closeDisabled={isSubmitting}
      overlay={isSubmitting && <Loader overlay />} hideDefaultClose noFooter bodyClassName="bg-white !pb-0">
      <form data-password-form noValidate className="flex min-h-full flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
        {social && (
          <div data-pw-social className="rounded-2xl border border-sky-100 bg-sky-50 px-4 py-3 text-sm text-sky-800">
            {t("customers.pw_social_note", { provider: t(`customers.provider_${customer.provider}`) })}
          </div>
        )}
        {field("newPassword", t("customers.pw_new"), {
          required: t("customers.pw_v_required"),
          minLength: { value: PW_MIN, message: t("customers.pw_v_min", { n: PW_MIN }) },
          maxLength: { value: PW_MAX, message: t("customers.pw_v_max", { n: PW_MAX }) },
        }, "new-password")}
        <div data-pw-strength aria-live="polite">
          <div className="flex gap-1.5" aria-hidden="true">
            {[1, 2, 3].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${strength >= i ? bars[strength - 1] : "bg-gray-200"}`} />)}
          </div>
          <p className="mt-1.5 text-xs text-gray-500">
            {pw ? <span className="font-semibold text-gray-700">{t(`customers.pw_strength_${strength}`)} · </span> : null}
            {t("customers.pw_rule", { min: PW_MIN, max: PW_MAX })}
          </p>
        </div>
        {field("confirmPassword", t("customers.pw_confirm"), {
          required: t("customers.pw_v_confirm_required"),
          validate: (x, all) => x === all.newPassword || t("customers.pw_v_mismatch"),
        }, "new-password")}
        <p className="text-xs text-gray-500">{t("customers.pw_sessions_note")}</p>
        <div className="sticky bottom-0 z-[2] -mx-3 mt-auto grid grid-cols-2 gap-2 border-t border-gray-200 bg-white px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:flex sm:justify-end sm:px-6 [&>button]:h-11 [&>button]:min-w-0 [&>button]:py-0 sm:[&>button]:w-52">
          <button type="button" onClick={close} disabled={isSubmitting} className={OUTLINE_BTN}><XIcon className="h-4 w-4" />{t("common.close")}</button>
          <button type="submit" disabled={isSubmitting} aria-busy={isSubmitting} className={`${BLACK_BTN} disabled:cursor-not-allowed disabled:opacity-80`}>
            {isSubmitting ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" /> : <KeyIcon />}
            <span className="truncate">{isSubmitting ? t("customers.saving") : t("customers.pw_submit")}</span>
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* ---------- page ---------- */
const UsersPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [summary, setSummary] = useState(null);
  const [reloadVersion, setReloadVersion] = useState(0);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [verified, setVerified] = useState("");
  const [provider, setProvider] = useState("");
  const [joined, setJoined] = useState("");
  const sort = useListSort(() => setPage(1));

  const [details, setDetails] = useState(null);
  const [editing, setEditing] = useState(null);
  const [pwFor, setPwFor] = useState(null);
  const [confirm, setConfirm] = useState(null); // { kind: suspend|activate|delete, row } | { kind, bulk: true }
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState(() => new Set());

  const [toast, setToast] = useState({ open: false, type: "success", message: "" });
  const toastTimer = useRef(null);
  useEffect(() => () => clearTimeout(toastTimer.current), []);
  const showToast = (message, type = "success") => {
    setToast({ open: true, type, message });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast((x) => ({ ...x, open: false })), 3000);
  };

  useEffect(() => {
    const id = setTimeout(() => { setSearch(searchInput.trim()); setPage(1); }, 400);
    return () => clearTimeout(id);
  }, [searchInput]);

  useEffect(() => {
    const c = new AbortController();
    (async () => {
      try {
        setLoading(true); setLoadError("");
        if (!getToken()) { navigate("/"); return; }
        const params = new URLSearchParams({ page: String(page), limit: String(LIMIT) });
        if (search) params.set("search", search);
        if (status) params.set("status", status);
        if (verified) params.set("verified", verified);
        if (provider) params.set("provider", provider);
        if (joined) params.set("from", daysAgoIso(Number(joined)));
        applySortParams(params, { sortBy: sort.sortBy, sortOrder: sort.sortOrder });
        const [list, sum] = await Promise.all([
          apiGet(`/api/admin/customers?${params}`, { signal: c.signal }),
          apiGet("/api/admin/customers/summary", { signal: c.signal }).catch(() => null),
        ]);
        const data = list.data || [];
        setRows(data);
        setTotalCount(list.meta?.total || 0);
        setTotalPages(list.meta?.totalPages || 1);
        if (sum) setSummary(sum);
        const onPage = new Set(data.map((r) => r.id));
        setSelected((prev) => (prev.size ? new Set([...prev].filter((id) => onPage.has(id))) : prev));
        if (list.meta && page > (list.meta.totalPages || 1)) setPage(list.meta.totalPages || 1);
      } catch (err) {
        if (err.name === "AbortError") return;
        console.error(err);
        setLoadError(err.message || t("customers.load_error"));
        setRows([]);
      } finally {
        if (!c.signal.aborted) setLoading(false);
      }
    })();
    return () => c.abort();
  }, [page, search, status, verified, provider, joined, sort.sortBy, sort.sortOrder, reloadVersion, navigate, t]);

  const reload = (removed = 0) => {
    if (removed) {
      const last = Math.max(Math.ceil(Math.max(totalCount - removed, 0) / LIMIT), 1);
      setPage((p) => Math.min(p, last));
    }
    setReloadVersion((v) => v + 1);
  };

  const hasFilters = Boolean(searchInput.trim() || status || verified || provider || joined);
  const clearFilters = () => { setSearchInput(""); setStatus(""); setVerified(""); setProvider(""); setJoined(""); setPage(1); };
  const f = (setter) => (v) => { setter(v); setPage(1); };

  const selectedRows = rows.filter((r) => selected.has(r.id));
  const toggleRow = (row, on) => setSelected((prev) => { const n = new Set(prev); if (on) n.add(row.id); else n.delete(row.id); return n; });

  const runConfirm = async () => {
    if (!confirm) return;
    const { kind } = confirm;
    try {
      setBusy(true);
      if (confirm.bulk) {
        const ids = selectedRows.map((r) => r.id);
        const res = await apiPost("/api/admin/customers/bulk", { action: kind, ids });
        const n = kind === "delete" ? res.deletedCount : res.matched;
        showToast(t(`customers.bulk_${kind}_done`, { count: Number(n) || 0 }), "success");
        setSelected(new Set());
        reload(kind === "delete" ? Number(n) || 0 : 0);
      } else if (kind === "delete") {
        await apiDelete(`/api/admin/customers/${confirm.row.id}`);
        showToast(t("customers.deleted"), "success");
        reload(1);
      } else {
        await apiPatch(`/api/admin/customers/${confirm.row.id}/status`, { status: kind === "suspend" ? "suspended" : "active" });
        showToast(kind === "suspend" ? t("customers.suspended_toast") : t("customers.activated_toast"), "success");
        reload();
      }
      setConfirm(null);
    } catch (err) {
      console.error(err);
      showToast(err.message || t("customers.action_error"), "error");
    } finally {
      setBusy(false);
    }
  };

  const handleAction = (action, row) => {
    if (action === "Details") setDetails(row);
    else if (action === "Edit") setEditing(row);
    else if (action === "Change password") setPwFor(row);
    else if (action === "Suspend User") setConfirm({ kind: "suspend", row });
    else if (action === "Activate User") setConfirm({ kind: "activate", row });
    else if (action === "Delete") setConfirm({ kind: "delete", row });
  };

  const nameCell = (row) => (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar src={imgUrl(row.avatar)} name={displayName(row)} icon={!row.avatar && !row.fullName ? <UserFieldIcon /> : undefined} />
      <div className="min-w-0">
        <p className="truncate font-semibold text-gray-900" title={displayName(row)}>{displayName(row)}</p>
        <p className="truncate text-xs text-gray-500" dir="ltr" title={row.email}>{row.email}</p>
      </div>
    </div>
  );

  const columns = [
    { key: "name", label: t("customers.col_user"), sortField: "name", render: nameCell },
    { key: "provider", label: t("customers.col_signin"), width: 110, render: (r) => <ProviderBadge provider={r.provider} /> },
    { key: "status", label: t("customers.f_status"), sortField: "status", width: 120, render: (r) => <StatusBadge status={r.status} /> },
    { key: "reviews", label: t("customers.reviews"), width: 90, render: (r) => <span className="text-sm font-semibold tabular-nums text-gray-900">{r.reviewsCount}</span> },
    { key: "createdAt", label: t("customers.f_joined"), sortField: "createdAt", width: 120, render: (r) => <DateCell value={r.createdAt} /> },
    { key: "lastLogin", label: t("customers.f_last_login"), sortField: "lastLogin", width: 120, render: (r) => <DateCell value={r.lastLoginAt} emptyLabel={t("customers.never")} /> },
  ];

  const c = confirm;
  const bulkCount = selectedRows.length;
  const confirmCopy = c && {
    kind: c.kind === "delete" ? "delete" : c.kind === "suspend" ? "deactivate" : "activate",
    title: t(`customers.confirm_${c.kind}_title${c.bulk ? "_bulk" : ""}`),
    message: t(`customers.confirm_${c.kind}_message${c.bulk ? "_bulk" : ""}`),
    note: t(`customers.confirm_${c.kind}_note`),
    confirmLabel: t(`customers.confirm_${c.kind}_button`),
    pendingLabel: c.kind === "delete" ? t("common.deleting") : t("customers.updating"),
    entity: c.bulk
      ? { name: t("customers.count", { count: bulkCount }), subtitle: t("customers.selected_on_page", { page }), icon: <UserFieldIcon /> }
      : { name: displayName(c.row), subtitle: c.row.email, image: imgUrl(c.row.avatar), fallback: "U" },
  };

  return (
    <div className="pb-8">
      <CatalogHeader icon={<UserFieldIcon />} title={t("customers.heading")} subtitle={t("customers.subtitle")} />
      <SummaryCards summary={summary} loading={loading} />

      <CatalogToolbar searchValue={searchInput} onSearchChange={setSearchInput} placeholder={t("customers.search_placeholder")} loading={loading} hasActive={hasFilters} onClear={clearFilters}>
        <CatalogFilter id="users-status" label={t("customers.f_status")} icon={<ShieldFieldIcon />} value={status} onChange={f(setStatus)} className="sm:w-44"
          options={[{ value: "", label: t("customers.filter_all_status") }, { value: "active", label: t("customers.status_active") }, { value: "suspended", label: t("customers.status_suspended") }]} />
        <CatalogFilter id="users-verified" label={t("customers.f_verified")} icon={<MailFieldIcon />} value={verified} onChange={f(setVerified)} className="sm:w-44"
          options={[{ value: "", label: t("customers.filter_all_verified") }, { value: "true", label: t("customers.verified") }, { value: "false", label: t("customers.unverified") }]} />
        <CatalogFilter id="users-provider" label={t("customers.col_signin")} icon={<KeyFieldIcon />} value={provider} onChange={f(setProvider)} className="sm:w-44"
          options={[{ value: "", label: t("customers.filter_all_providers") }, { value: "email", label: t("customers.provider_email") }, { value: "google", label: t("customers.provider_google") }, { value: "apple", label: t("customers.provider_apple") }]} />
        <CatalogFilter id="users-joined" label={t("customers.f_joined")} icon={<CalendarFieldIcon />} value={joined} onChange={f(setJoined)} className="sm:w-44"
          options={[{ value: "", label: t("customers.filter_any_time") }, { value: "7", label: t("customers.joined_7") }, { value: "30", label: t("customers.joined_30") }, { value: "90", label: t("customers.joined_90") }, { value: "365", label: t("customers.joined_365") }]} />
      </CatalogToolbar>

      {bulkCount > 0 && (
        <div data-selection-bar role="region" aria-label={t("customers.selected_count", { count: bulkCount })}
          className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl bg-gray-900 px-4 py-3 text-white shadow-[0_12px_32px_-16px_rgba(0,0,0,0.6)] [&>button]:h-11 [&>button]:min-w-0 [&>button]:whitespace-nowrap">
          <p className="me-auto min-w-0 truncate text-sm font-semibold" aria-live="polite">{t("customers.selected_count", { count: bulkCount })}</p>
          <button type="button" onClick={() => setSelected(new Set())} disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/30 px-4 text-sm font-semibold text-white transition hover:bg-white/10 disabled:opacity-60">
            <XIcon className="h-3.5 w-3.5" />{t("customers.clear_selection")}
          </button>
          <div className="grid w-full grid-cols-3 gap-2 sm:flex sm:w-auto [&>button]:h-11 [&>button]:min-w-0 [&>button]:whitespace-nowrap">
            <button type="button" data-bulk="activate" onClick={() => setConfirm({ kind: "activate", bulk: true })} disabled={busy} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/10 px-3 text-sm font-semibold text-white transition hover:bg-white/20 disabled:opacity-60"><CheckCircleIcon className="h-4 w-4 shrink-0" /><span className="truncate">{t("customers.activate")}</span></button>
            <button type="button" data-bulk="suspend" onClick={() => setConfirm({ kind: "suspend", bulk: true })} disabled={busy} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/10 px-3 text-sm font-semibold text-white transition hover:bg-white/20 disabled:opacity-60"><BanIcon className="h-4 w-4 shrink-0" /><span className="truncate">{t("customers.suspend")}</span></button>
            <button type="button" data-bulk="delete" onClick={() => setConfirm({ kind: "delete", bulk: true })} disabled={busy} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white px-3 text-sm font-semibold text-gray-900 transition hover:bg-gray-100 disabled:opacity-60"><BinIcon className="h-4 w-4 shrink-0" /><span className="truncate">{t("customers.delete")}</span></button>
          </div>
        </div>
      )}

      {loadError && <div className="mt-4 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{loadError}</div>}

      <CatalogTable
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id}
        loading={loading}
        emptyTitle={hasFilters ? t("customers.no_results_filtered") : t("customers.no_results")}
        emptyHint={hasFilters ? t("customers.no_results_hint") : undefined}
        onRowClick={(r) => setDetails(r)}
        actionsVariant="dark"
        getActions={(r) => [
          { action: "Details", label: t("customers.view_details") },
          { action: "Edit", label: t("customers.edit") },
          { action: "Change password", label: t("customers.change_password"), icon: <KeyIcon className="h-4 w-4" /> },
          r.status === "suspended" ? { action: "Activate User", label: t("customers.activate") } : { action: "Suspend User", label: t("customers.suspend") },
          { action: "Delete", label: t("customers.delete"), danger: true },
        ]}
        onAction={handleAction}
        selection={{
          selectedKeys: selected,
          onToggleRow: toggleRow,
          onToggleAll: (on) => setSelected(on ? new Set(rows.map((r) => r.id)) : new Set()),
          allLabel: t("customers.select_all_page"),
          rowLabel: (r) => t("customers.select_row", { name: displayName(r) }),
          disabled: busy,
        }}
        sortBy={sort.sortBy}
        sortOrder={sort.sortOrder}
        onSort={sort.toggle}
        minWidth={860}
        renderCard={(r) => (
          <div className="min-w-0">
            {nameCell(r)}
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <StatusBadge status={r.status} />
              <ProviderBadge provider={r.provider} />
              <span className="text-[11px] text-gray-500">{t("customers.reviews_n", { n: r.reviewsCount })}</span>
            </div>
            <div className="mt-1.5"><DateCell inline value={r.createdAt} /></div>
          </div>
        )}
        footer={<CatalogPagination page={page} totalPages={totalPages} total={totalCount} perPage={LIMIT} onPageChange={(p) => setPage(Math.min(Math.max(p, 1), totalPages))} loading={loading} />}
      />

      {details && <CustomerDetails key={details.id} customer={details} onClose={() => setDetails(null)} onEdit={(u) => { setDetails(null); setEditing(u); }} onPassword={(u) => { setDetails(null); setPwFor(u); }} />}
      {pwFor && <CustomerPasswordModal key={pwFor.id} customer={pwFor} showToast={showToast} onClose={() => setPwFor(null)} onDone={() => setPwFor(null)} />}
      {editing && <CustomerEditModal key={editing.id} customer={editing} showToast={showToast} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}

      <CatalogConfirmModal open={!!c} {...(confirmCopy || {})} loading={busy} onClose={() => !busy && setConfirm(null)} onConfirm={runConfirm} />
      <CatalogToast toast={toast} onClose={() => setToast((x) => ({ ...x, open: false }))} />
    </div>
  );
};

export default UsersPage;
