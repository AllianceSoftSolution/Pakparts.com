// src/pages/merchants/components/ViewShopModal.jsx
import React, { useState, useEffect } from "react";
import { tr } from "@/i18n/tr";
import { useTranslation } from "react-i18next";
import { resolveUrl } from "@/utils/helpers";
import { getToken, API_BASE_URL, apiGet } from "@/services/api";
import StatusBadge from "../ui/StatusBadge";
import DocBadge from "../ui/DocBadge";
import { SearchIcon } from "../ui/Icons";
import { DOC_CATEGORIES, getDocUrls } from "../ui/docUtils";
import {
  StoreIcon,
  UserIcon,
  MapPinIcon,
  TagIcon,
  CalendarIcon,
  CopyIcon,
  ExternalLinkIcon,
  ImageIcon,
  DocumentIcon,
  StarIcon,
  XIcon,
  EmptyBoxIcon,
} from "../ui/ShopPageIcons";

const CHIP_LIMIT = 8;

const getInitials = (name) => {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "S";
  return `${parts[0].charAt(0)}${parts.length > 1 ? parts[parts.length - 1].charAt(0) : ""}`.toUpperCase();
};

/* ---------- friendly dates ---------- */

const toDate = (value) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

// e.g. "16 Oct 2026, 4:29 PM"
const formatFriendlyDate = (value, locale) => {
  const d = toDate(value);
  if (!d) return null;
  try {
    return new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(d);
  } catch {
    return d.toLocaleString();
  }
};

// e.g. "2 days ago"
const RELATIVE_UNITS = [
  ["year", 31536000],
  ["month", 2592000],
  ["week", 604800],
  ["day", 86400],
  ["hour", 3600],
  ["minute", 60],
  ["second", 1],
];
const formatRelative = (value, locale) => {
  const d = toDate(value);
  if (!d) return null;
  const diffSec = Math.round((d.getTime() - Date.now()) / 1000);
  const abs = Math.abs(diffSec);
  const [unit, size] = RELATIVE_UNITS.find(([, sec]) => abs >= sec) || ["second", 1];
  try {
    return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(
      Math.round(diffSec / size),
      unit
    );
  } catch {
    return null;
  }
};

const FriendlyDate = ({ value, locale, emptyLabel = "-" }) => {
  const full = formatFriendlyDate(value, locale);
  if (!full) return <span className="text-sm font-medium text-gray-400">{emptyLabel}</span>;
  const relative = formatRelative(value, locale);
  return (
    <span className="block">
      <span className="block text-sm font-semibold text-gray-900 tabular-nums">{full}</span>
      {relative && <span className="mt-0.5 block text-xs font-medium text-gray-500">{relative}</span>}
    </span>
  );
};

/* ---------- small presentational pieces ---------- */

const SectionCard = ({ icon, title, action, children, className = "" }) => (
  <section
    className={`rounded-2xl border border-gray-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] ${className}`}
  >
    <div className="mb-4 flex items-center justify-between gap-3 border-b border-gray-100 pb-3">
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-900 text-white">
          {icon}
        </span>
        <h3 className="text-[15px] font-semibold tracking-tight text-gray-900">{title}</h3>
      </div>
      {action}
    </div>
    {children}
  </section>
);

const Field = ({ label, children, className = "" }) => (
  <div className={`min-w-0 ${className}`}>
    <dt className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
      {label}
    </dt>
    <dd className="mt-1 break-words text-sm font-medium leading-relaxed text-gray-900">{children}</dd>
  </div>
);

const CopyButton = ({ value }) => {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  if (!value || !navigator?.clipboard) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(String(value));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard not available */
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? t("users.copied") : t("users.copy")}
      aria-label={copied ? t("users.copied") : t("users.copy")}
      className={`inline-flex h-7 shrink-0 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-900/30 ${
        copied
          ? "bg-gray-900 text-white"
          : "text-gray-400 hover:bg-gray-100 hover:text-gray-900"
      }`}
    >
      <CopyIcon className="h-3.5 w-3.5" />
      {copied ? t("users.copied") : null}
    </button>
  );
};

const ContactRow = ({ label, value, ltr = false }) => (
  <div className="flex items-center justify-between gap-3 py-2.5">
    <div className="min-w-0 flex-1">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">{label}</p>
      <p
        dir={ltr ? "ltr" : undefined}
        className={`mt-0.5 break-all text-sm font-medium ${value ? "text-gray-900" : "text-gray-400"} ${ltr ? "text-start rtl:text-end" : ""}`}
      >
        {value || "-"}
      </p>
    </div>
    <CopyButton value={value} />
  </div>
);

const SEARCH_THRESHOLD = 10;

const Chip = ({ children }) => (
  <span className="inline-flex h-7 items-center rounded-full border border-gray-200 bg-white px-3 text-xs font-medium text-gray-900 shadow-[0_1px_1px_rgba(16,24,40,0.04)]">
    {children}
  </span>
);

/**
 * Catalog group: preview of the first CHIP_LIMIT chips, inline search when
 * long, scrollable (max-h) when expanded. Optional grouping via getGroup.
 */
const ChipList = ({ label, items, getKey, getLabel, getGroup, icon }) => {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState("");

  const list = [...(items || [])].sort((a, b) =>
    String(getLabel(a)).localeCompare(String(getLabel(b)), undefined, { numeric: true })
  );
  const q = query.trim().toLowerCase();
  const filtered = q
    ? list.filter((item) => String(getLabel(item)).toLowerCase().includes(q))
    : list;
  const showAll = expanded || Boolean(q);
  const visible = showAll ? filtered : filtered.slice(0, CHIP_LIMIT);
  const hidden = list.length - CHIP_LIMIT;
  const searchable = list.length > SEARCH_THRESHOLD;

  // Optional grouping (e.g. models by brand)
  const groups = [];
  if (getGroup) {
    const map = new Map();
    visible.forEach((item) => {
      const g = getGroup(item) || "";
      if (!map.has(g)) map.set(g, []);
      map.get(g).push(item);
    });
    [...map.keys()]
      .sort((a, b) => (a === "" ? 1 : b === "" ? -1 : a.localeCompare(b)))
      .forEach((g) => groups.push([g, map.get(g)]));
  }

  const renderChips = (arr) => (
    <div className="flex flex-wrap gap-2">
      {arr.map((item, i) => (
        <Chip key={getKey(item) || i}>{getLabel(item)}</Chip>
      ))}
    </div>
  );

  return (
    <div className="py-4 first:pt-0 last:pb-0">
      <div className="mb-3 flex flex-wrap items-center gap-2.5">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gray-900 text-white">
          {icon}
        </span>
        <p className="text-sm font-semibold text-gray-900">{label}</p>
        <span className="rounded-full bg-gradient-to-br from-[#0E7A43] to-[#0E7A43] px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
          {list.length}
        </span>
        {searchable && (
          <label className="ms-auto flex h-8 w-full items-center gap-2 rounded-lg border border-gray-200 bg-white px-2.5 transition focus-within:border-gray-900 sm:w-56">
            <SearchIcon />
            <span className="sr-only">{t("users.search_in_group", { label })}</span>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("users.search_in_group", { label })}
              className="w-full border-none bg-transparent p-0 text-xs text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-0"
            />
          </label>
        )}
      </div>

      {list.length === 0 ? (
        <p className="ps-[38px] text-sm text-gray-400">{t("users.none_added")}</p>
      ) : filtered.length === 0 ? (
        <p className="ps-[38px] text-sm text-gray-400">{t("users.no_matches")}</p>
      ) : (
        <div className="ps-[38px]">
          <div
            className={`relative ${
              showAll && filtered.length > CHIP_LIMIT
                ? "max-h-48 overflow-y-auto rounded-xl border border-gray-100 bg-gray-50/60 p-3 [mask-image:linear-gradient(to_bottom,black_85%,transparent)] pb-6"
                : ""
            }`}
          >
            {getGroup ? (
              <div className="space-y-3">
                {groups.map(([g, arr]) => (
                  <div key={g || "other"}>
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                      {g || t("users.other")}
                      <span className="ms-1.5 inline-flex rounded-full bg-[#EAF6EF] px-1.5 py-px text-[10px] font-bold text-[#0E7A43] tabular-nums">{arr.length}</span>
                    </p>
                    {renderChips(arr)}
                  </div>
                ))}
              </div>
            ) : (
              renderChips(visible)
            )}
          </div>
          {hidden > 0 && !q && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="mt-3 inline-flex h-7 items-center rounded-full bg-gradient-to-br from-[#0E7A43] to-[#0E7A43] px-3 text-xs font-semibold text-white shadow-[0_6px_16px_-8px_rgba(79,70,229,0.6)] transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E7A43]/30"
            >
              {expanded ? t("users.show_less") : t("users.show_more", { count: hidden })}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

const VIEW_DOC_CATEGORIES = DOC_CATEGORIES.map((c) => ({
  ...c,
  titleKey:
    c.field === "tradeLicense"
      ? "users.trade_license"
      : c.field === "nationalId"
        ? "users.national_id"
        : "users.shop_front_photo",
}));

const DocumentTile = ({ label, url, isImage, viewLabel, notUploadedLabel }) => (
  <div className="group flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white transition hover:border-gray-300 hover:shadow-md">
    <div className="relative flex h-28 items-center justify-center overflow-hidden bg-gradient-to-br from-gray-50 to-gray-100">
      {url && isImage ? (
        <img src={url} alt={label} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
      ) : (
        <span className={url ? "text-gray-900" : "text-gray-300"}>
          {isImage ? <ImageIcon className="h-8 w-8" /> : <DocumentIcon className="h-8 w-8" />}
        </span>
      )}
    </div>
    <div className="flex flex-1 flex-col gap-2 p-3">
      <p className="line-clamp-2 text-xs font-semibold text-gray-800" title={label}>{label}</p>
      {url ? (
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="mt-auto inline-flex items-center gap-1 text-xs font-semibold text-gray-900 hover:underline"
        >
          {viewLabel}
          <ExternalLinkIcon className="h-3 w-3" />
        </a>
      ) : (
        <p className="mt-auto text-xs text-gray-400">{notUploadedLabel}</p>
      )}
    </div>
  </div>
);

const RatingBar = ({ label, value }) => {
  const v = Number(value) || 0;
  return (
    <div>
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-gray-600">{label}</span>
        <span className="font-semibold text-gray-900 tabular-nums">{v.toFixed(1)}</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-gray-100">
        <div
          className="h-full rounded-full bg-gray-900"
          style={{ width: `${Math.min(Math.max(v / 5, 0), 1) * 100}%` }}
        />
      </div>
    </div>
  );
};

const StatPill = ({ label, value }) => (
  <div className="min-w-[84px] rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-center">
    <p className="text-lg font-bold text-gray-900 tabular-nums">{value}</p>
    <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-500">{label}</p>
  </div>
);

const DetailSkeleton = () => (
  <div className="space-y-5" aria-hidden="true">
    <div className="h-44 animate-pulse rounded-2xl bg-gray-100" />
    <div className="grid gap-5 md:grid-cols-2">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="space-y-3 rounded-2xl border border-gray-100 p-5">
          <div className="h-4 w-32 animate-pulse rounded-full bg-gray-200" />
          <div className="h-3 w-full animate-pulse rounded-full bg-gray-100" />
          <div className="h-3 w-2/3 animate-pulse rounded-full bg-gray-100" />
        </div>
      ))}
    </div>
  </div>
);

/* ---------- modal ---------- */

const ViewShopModal = ({ shopId, onClose, showMessage, merchantJoinedAt, merchantLastLogin }) => {
  const { t, i18n } = useTranslation();
  const [shop, setShop] = useState(null);
  const [loading, setLoading] = useState(true);

  const apiBaseUrl = API_BASE_URL;

  useEffect(() => {
    if (!shopId) return;

    const fetchShop = async () => {
      try {
        setLoading(true);
        if (!getToken()) {
          window.location.href = "/";
          return;
        }

        const data = await apiGet(`/api/shops/${shopId}`);
        setShop(data.data || data.shop || data);
      } catch (err) {
        console.error(err);
        showMessage?.(err.message || tr("ui.err_load_shop"), "error");
      } finally {
        setLoading(false);
      }
    };

    fetchShop();
  }, [shopId, apiBaseUrl, showMessage]);

  // Close on Escape
  useEffect(() => {
    if (!shopId) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shopId, onClose]);

  if (!shopId) return null;

  const statusLabel = shop?.status
    ? shop.status.charAt(0).toUpperCase() + shop.status.slice(1)
    : "Pending";

  const docLabel = shop?.documentationStatus === "verified"
    ? "Verified"
    : "Unverified";

  const coords = shop?.location?.coordinates;
  const hasCoords = Array.isArray(coords) && coords.length === 2;
  const mapsUrl = hasCoords
    ? `https://www.google.com/maps/search/?api=1&query=${coords[1]},${coords[0]}`
    : shop?.fullAddress
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shop.fullAddress)}`
      : null;

  const owner = shop?.merchant && typeof shop.merchant === "object" ? shop.merchant : null;
  const photoUrl = shop?.shopFrontPhoto ? resolveUrl(apiBaseUrl, shop.shopFrontPhoto) : null;
  const ownerAvatar = owner?.avatar ? resolveUrl(apiBaseUrl, owner.avatar) : null;
  const avgRating = shop
    ? [shop.avgAmenitiesRating, shop.avgCommunicationRating, shop.avgValueForMoneyRating, shop.avgHygieneRating]
        .map((v) => Number(v) || 0)
        .filter((v) => v > 0)
    : [];
  const overallRating = avgRating.length
    ? (avgRating.reduce((a, b) => a + b, 0) / avgRating.length).toFixed(1)
    : null;

  const brandNameById = Object.fromEntries(
    (shop?.brands || [])
      .filter((b) => b && typeof b === "object")
      .map((b) => [String(b._id), b.name])
  );

  const isImageUrl = (u) => /\.(png|jpe?g|webp|gif|avif)(\?|$)/i.test(u || "");

  return (
    <>
      <div className="fixed inset-0 z-[60] bg-gray-900/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className="fixed inset-0 z-[70] flex items-stretch justify-center sm:items-center sm:p-6" onClick={onClose}>
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="view-shop-title"
          onClick={(e) => e.stopPropagation()}
          className="flex h-[100dvh] max-h-[100dvh] w-full max-w-4xl flex-col overflow-hidden border-gray-200/80 bg-[#F5F8F6] sm:h-auto sm:max-h-[92vh] sm:rounded-3xl sm:border shadow-[0_24px_64px_-16px_rgba(16,24,40,0.35)]"
        >
          {/* Sticky header */}
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-gray-200 bg-white px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 sm:py-3.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-gray-900 to-black text-white">
                <StoreIcon className="h-4 w-4" />
              </span>
              <h2 id="view-shop-title" className="text-base font-semibold text-gray-900">
                {t("users.menu_view_details")}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t("common.close")}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition hover:bg-red-50 hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-900/30"
            >
              <XIcon className="h-4 w-4" />
            </button>
          </div>

          {/* Scrollable body */}
          <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-3 py-4 sm:px-6 sm:py-5">
            {loading ? (
              <DetailSkeleton />
            ) : !shop ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-900 text-white">
                  <EmptyBoxIcon className="h-8 w-8" />
                </span>
                <p className="mt-4 text-sm font-semibold text-gray-900">{t("users.shop_not_found")}</p>
                <p className="mt-1 max-w-sm text-xs text-gray-500">{t("users.empty_hint")}</p>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Hero */}
                <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-[0_8px_24px_-16px_rgba(16,24,40,0.35)]">
                  {/* Cover banner */}
                  <div className="relative h-48 bg-gray-900 sm:h-64">
                    {photoUrl ? (
                      <a
                        href={photoUrl}
                        target="_blank"
                        rel="noreferrer"
                        title={t("users.view_photo")}
                        className="absolute inset-0 block overflow-hidden focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-white/60"
                      >
                        {/* blurred backdrop fills the banner; full image on top */}
                        <img
                          src={photoUrl}
                          alt=""
                          aria-hidden="true"
                          className="absolute inset-0 h-full w-full scale-110 object-cover opacity-70 blur-xl brightness-50"
                        />
                        <img
                          src={photoUrl}
                          alt={shop.shopName}
                          className="relative h-full w-full object-contain"
                        />
                      </a>
                    ) : (
                      <div className="h-full w-full bg-gradient-to-br from-gray-900 via-gray-800 to-black" />
                    )}
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/40 to-transparent" />
                    {/* Logo tile overlaps the banner bottom edge */}
                    {photoUrl ? (
                      <a
                        href={photoUrl}
                        target="_blank"
                        rel="noreferrer"
                        title={t("users.view_photo")}
                        className="absolute -bottom-10 start-5 z-10 flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-white p-1 shadow-lg ring-1 ring-gray-200 transition hover:scale-105 focus:outline-none focus-visible:ring-4 focus-visible:ring-gray-900/30"
                      >
                        <img src={photoUrl} alt="" className="h-full w-full rounded-lg object-contain" />
                      </a>
                    ) : (
                      <div className="absolute -bottom-10 start-5 z-10 flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-gradient-to-br from-gray-900 to-black text-2xl font-bold text-white shadow-lg">
                        {getInitials(shop.shopName)}
                      </div>
                    )}
                  </div>

                  {/* Info block: always fully below the banner */}
                  <div className="px-5 pb-5 pt-14">
                    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                      <div className="min-w-0 flex-1">
                        <h3 className="break-words text-2xl font-bold leading-tight tracking-tight text-gray-900">
                          {shop.shopName}
                        </h3>
                        {shop.businessType && (
                          <p className="mt-1 text-sm font-medium text-gray-500">{shop.businessType}</p>
                        )}
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <StatusBadge status={statusLabel} />
                          <DocBadge state={docLabel} />
                          {shop.isMostPopular && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-gray-900 px-2.5 py-1 text-xs font-semibold text-white">
                              <StarIcon className="h-3 w-3" />
                              {t("users.most_popular")}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="grid w-full grid-cols-3 gap-2 md:w-auto md:shrink-0">
                        <StatPill label={t("users.reviews")} value={shop.reviewCount || 0} />
                        <StatPill label={t("users.likes")} value={shop.likesCount || 0} />
                        <StatPill label={t("users.dislikes")} value={shop.dislikesCount || 0} />
                      </div>
                    </div>
                    {shop.shortDescription && (
                      <p className="mt-4 rounded-xl bg-gray-50 px-4 py-3 text-sm leading-relaxed text-gray-600">
                        {shop.shortDescription}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  {/* Owner & Contact */}
                  <SectionCard icon={<UserIcon className="h-4 w-4" />} title={t("users.owner_contact")}>
                    {owner && (
                      <div className="mb-4 flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#0E7A43] to-[#0E7A43] text-sm font-bold text-white ring-2 ring-white shadow-sm">
                          {ownerAvatar ? (
                            <img src={ownerAvatar} alt={owner.fullName || owner.email || ""} className="h-full w-full object-cover" />
                          ) : (
                            getInitials(owner.fullName || owner.email)
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-gray-900">{owner.fullName || owner.email || "-"}</p>
                          <p className="text-xs text-gray-500">{t("users.shop_owner")}</p>
                        </div>
                      </div>
                    )}
                    <div className="divide-y divide-gray-100 rounded-xl border border-gray-100 bg-[#F5F8F6] px-4">
                      {owner && (
                        <ContactRow label={t("users.email")} value={owner.email} ltr />
                      )}
                      <ContactRow label={t("users.contact_phone")} value={shop.contactPhone} ltr />
                    </div>
                  </SectionCard>

                  {/* Location */}
                  <SectionCard icon={<MapPinIcon className="h-4 w-4" />} title={t("users.detail_location")}>
                    <dl className="flex flex-col gap-4">
                      <Field label={t("users.full_address")}>
                        {shop.fullAddress || <span className="text-gray-400">-</span>}
                      </Field>
                      <Field label={t("users.industrial_area_name")}>
                        {shop.industrialAreaName || <span className="text-gray-400">-</span>}
                      </Field>
                      {hasCoords && (
                        <Field label={t("users.coordinates")}>
                          <span dir="ltr" className="font-mono text-xs text-gray-700">
                            {Number(coords[1]).toFixed(5)}, {Number(coords[0]).toFixed(5)}
                          </span>
                        </Field>
                      )}
                      {mapsUrl && (
                        <div>
                          <a
                            href={mapsUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-900 bg-gray-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-gray-800"
                          >
                            <MapPinIcon className="h-3.5 w-3.5" />
                            {t("users.open_in_maps")}
                            <ExternalLinkIcon className="h-3 w-3" />
                          </a>
                        </div>
                      )}
                    </dl>
                  </SectionCard>

                  {/* Catalog */}
                  <SectionCard
                    icon={<TagIcon className="h-4 w-4" />}
                    title={t("users.detail_catalog")}
                    className="md:col-span-2"
                  >
                    <div className="divide-y divide-gray-100">
                      <ChipList
                        label={t("users.detail_brands")}
                        icon={<TagIcon className="h-3.5 w-3.5" />}
                        items={shop.brands}
                        getKey={(b) => b?._id || b}
                        getLabel={(b) => b?.name || b}
                      />
                      <ChipList
                        label={t("users.detail_models")}
                        icon={<StoreIcon className="h-3.5 w-3.5" />}
                        items={(shop.models || []).filter(Boolean)}
                        getKey={(m) => m?._id || m}
                        getLabel={(m) => m?.name || m}
                        getGroup={(m) => brandNameById[String(m?.brand?._id || m?.brand || "")] || ""}
                      />
                      <ChipList
                        label={t("users.detail_years")}
                        icon={<CalendarIcon className="h-3.5 w-3.5" />}
                        items={(shop.years || []).filter(Boolean)}
                        getKey={(y) => y?._id || y}
                        getLabel={(y) => y?.year || y}
                      />
                      {Array.isArray(shop.industrialAreas) && (
                        <ChipList
                          label={t("users.detail_industrial_areas")}
                          icon={<MapPinIcon className="h-3.5 w-3.5" />}
                          items={shop.industrialAreas.filter(Boolean)}
                          getKey={(a) => a?._id || a}
                          getLabel={(a) => a?.name || a}
                        />
                      )}
                    </div>
                  </SectionCard>

                  {/* Documents */}
                  <SectionCard
                    icon={<DocumentIcon className="h-4 w-4" />}
                    title={t("users.documentation")}
                    action={<DocBadge state={docLabel} />}
                    className="md:col-span-2"
                  >
                    {/* Every file of every category (legacy single URL + multi-file arrays) */}
                    <div className="space-y-4">
                      {VIEW_DOC_CATEGORIES.map((c) => {
                        const urls = getDocUrls(shop, c);
                        return (
                          <div key={c.field}>
                            <div className="mb-2 flex items-center gap-2">
                              <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">{t(c.titleKey)}</p>
                              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600">{urls.length}</span>
                            </div>
                            <div className="grid gap-3 sm:grid-cols-3">
                              {urls.length ? (
                                urls.map((u, i) => (
                                  <DocumentTile
                                    key={u}
                                    label={urls.length > 1 ? `${t(c.titleKey)} ${i + 1}/${urls.length}` : t(c.titleKey)}
                                    url={resolveUrl(apiBaseUrl, u)}
                                    isImage={c.field === "shopFrontPhoto" ? !/\.pdf($|[?#])/i.test(u) : isImageUrl(u)}
                                    viewLabel={c.field === "shopFrontPhoto" ? t("users.view_photo") : t("users.view_document")}
                                    notUploadedLabel={t("users.not_uploaded")}
                                  />
                                ))
                              ) : (
                                <DocumentTile
                                  label={t(c.titleKey)}
                                  url={null}
                                  isImage={c.field === "shopFrontPhoto"}
                                  viewLabel=""
                                  notUploadedLabel={t("users.not_uploaded")}
                                />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </SectionCard>

                  {/* Ratings */}
                  <SectionCard icon={<StarIcon className="h-4 w-4" />} title={t("users.ratings_reviews")}>
                    <div className="mb-4 flex items-center gap-3">
                      <p className="text-3xl font-bold text-gray-900 tabular-nums">{overallRating || "–"}</p>
                      <div>
                        <p className="text-xs font-semibold text-gray-700">{t("users.avg_rating")}</p>
                        <p className="text-xs text-gray-500">
                          {shop.reviewCount || 0} {t("users.reviews")}
                        </p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <RatingBar label={t("users.rating_amenities")} value={shop.avgAmenitiesRating} />
                      <RatingBar label={t("users.rating_communication")} value={shop.avgCommunicationRating} />
                      <RatingBar label={t("users.rating_value")} value={shop.avgValueForMoneyRating} />
                      <RatingBar label={t("users.rating_hygiene")} value={shop.avgHygieneRating} />
                    </div>
                  </SectionCard>

                  {/* Timestamps */}
                  <SectionCard icon={<CalendarIcon className="h-4 w-4" />} title={t("users.timestamps")}>
                    <dl className="flex flex-col gap-4">
                      <Field label={t("models.created_at")}>
                        <FriendlyDate value={shop.createdAt} locale={i18n.language} />
                      </Field>
                      <Field label={t("users.updated_at")}>
                        <FriendlyDate value={shop.updatedAt} locale={i18n.language} />
                      </Field>
                      <Field label={t("users.joined")}>
                        <FriendlyDate value={merchantJoinedAt} locale={i18n.language} emptyLabel={t("users.not_available")} />
                      </Field>
                      <Field label={t("users.last_login")}>
                        <FriendlyDate value={merchantLastLogin} locale={i18n.language} emptyLabel={t("users.not_available")} />
                      </Field>
                    </dl>
                  </SectionCard>
                </div>
              </div>
            )}
          </div>

          {/* Sticky footer */}
          <div data-modal-footer className="grid shrink-0 grid-flow-col auto-cols-fr items-center gap-2 border-t border-gray-200 bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:flex sm:flex-wrap sm:justify-end sm:px-6 [&>button]:inline-flex [&>button]:h-11 [&>button]:min-w-0 [&>button]:items-center [&>button]:justify-center [&>button]:whitespace-nowrap [&>button]:px-5 [&>button]:py-0 [&>button]:text-sm [&>button]:font-semibold sm:[&>button]:min-w-[7.5rem]">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gray-900 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-gray-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-900/30"
            >
              <XIcon className="h-4 w-4" />
              {t("common.close")}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default ViewShopModal;
