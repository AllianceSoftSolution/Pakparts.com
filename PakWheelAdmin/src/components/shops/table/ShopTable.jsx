import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { ShopIcon } from "../ui/Icons";
import { RowActionsButton } from "@/components/common/RowActionsMenu";
import StatusBadge from "../ui/StatusBadge";
import DocBadge from "../ui/DocBadge";
import ShopAnalyticsModal from "../modals/ShopAnalyticsModal";
import { StarIcon, ChartIcon, ChevronIcon, EmptyBoxIcon, SortIcon } from "../ui/ShopPageIcons";

const COLUMN_COUNT = 7;

// Sortable header cell (server-side sort; cycles none -> asc -> desc)
const SortableTh = ({ field, label, sortBy, sortOrder, onSortChange, className = "" }) => {
  const { t } = useTranslation();
  const isSorted = sortBy === field;
  const direction = isSorted ? sortOrder : "";
  const ariaSort = !isSorted ? "none" : sortOrder === "asc" ? "ascending" : "descending";

  if (!onSortChange) {
    return <th scope="col" className={`px-3 py-3 text-start ${className}`}>{label}</th>;
  }

  return (
    <th scope="col" aria-sort={ariaSort} className={`px-1.5 py-2 text-start ${className}`}>
      <button
        type="button"
        onClick={() => onSortChange(field)}
        aria-label={t("users.sort_by", { label })}
        className={`group/sort inline-flex max-w-full items-center gap-1 rounded-lg px-1.5 py-1.5 uppercase tracking-wide transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E7A43]/30 ${
          isSorted
            ? "bg-[#EAF6EF] text-[#0E7A43]"
            : "text-gray-500 hover:bg-white hover:text-gray-900"
        }`}
      >
        {label}
        <SortIcon
          direction={direction}
          className={`h-3 w-3 transition ${isSorted ? "" : "opacity-60 group-hover/sort:opacity-100"}`}
        />
      </button>
    </th>
  );
};

const PlainTh = ({ children, className = "" }) => (
  <th scope="col" className={`px-3 py-3 text-start ${className}`}>{children}</th>
);

const getInitials = (name) => {
  if (!name) return "U";
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  const first = parts[0].charAt(0);
  const last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : "";
  return `${first}${last}`.toUpperCase();
};

const SkeletonRows = ({ count = 6 }) =>
  Array.from({ length: count }, (_, i) => (
    <tr key={`skeleton-${i}`} className="border-b border-gray-100 last:border-0">
      <td className="px-3 py-3.5">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 shrink-0 animate-pulse rounded-full bg-gray-200" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-3 w-3/4 animate-pulse rounded-full bg-gray-200" />
            <div className="h-2.5 w-1/2 animate-pulse rounded-full bg-gray-100" />
          </div>
        </div>
      </td>
      <td className="px-3 py-3.5">
        <div className="space-y-2">
          <div className="h-3 w-3/4 animate-pulse rounded-full bg-gray-200" />
          <div className="h-2.5 w-1/2 animate-pulse rounded-full bg-gray-100" />
        </div>
      </td>
      {Array.from({ length: 2 }, (_, j) => (
        <td key={`p${j}`} className="px-3 py-3.5">
          <div className="h-6 w-20 animate-pulse rounded-full bg-gray-100" />
        </td>
      ))}
      {Array.from({ length: 2 }, (_, j) => (
        <td key={`b${j}`} className="px-3 py-3.5">
          <div className="h-7 w-20 animate-pulse rounded-full bg-gray-100" />
        </td>
      ))}
      <td className="px-2 py-3.5">
        <div className="ms-auto h-9 w-9 animate-pulse rounded-xl bg-gray-100" />
      </td>
    </tr>
  ));

const PillActionButton = ({ enabled, onClick, icon, label, title, disabledTitle }) => (
  <span title={enabled ? title : disabledTitle} className="inline-flex">
    <button
      type="button"
      onClick={onClick}
      disabled={!enabled}
      aria-label={enabled ? title : disabledTitle}
      className={`inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 text-xs font-semibold transition ${
        enabled
          ? "border-[#B7E1C8] bg-[#EAF6EF] text-[#0E7A43] hover:border-[#0E7A43] hover:bg-[#D5ECDE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E7A43]/30"
          : "cursor-not-allowed border-gray-200 bg-gray-50 text-gray-400"
      }`}
    >
      {icon}
      {label}
    </button>
  </span>
);

const ShopTable = ({
  rows,
  loading,
  page,
  limit,
  totalCount,
  totalPages,
  onPageChange,
  onMenuOpen,
  onViewReviews,
  sortBy = "",
  sortOrder = "",
  onSortChange,
  busyRowIds = [],
}) => {
  // First load (no rows yet) shows skeleton rows; later refreshes (filter, sort,
  // page) keep the current rows visible, dimmed, under a progress bar.
  const initialLoading = loading && rows.length === 0;
  const refreshing = loading && rows.length > 0;
  const sortProps = { sortBy, sortOrder, onSortChange };
  const { t } = useTranslation();
  const [selectedShopAnalytics, setSelectedShopAnalytics] = useState(null);

  const from = totalCount === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, totalCount);

  const pageItems = Array.from({ length: totalPages }, (_, i) => i + 1)
    .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
    .reduce((acc, p, i, arr) => {
      if (i > 0 && p - arr[i - 1] > 1) acc.push("...");
      acc.push(p);
      return acc;
    }, []);

  const navBtn =
    "inline-flex h-9 items-center gap-1 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 shadow-sm transition hover:border-[#B7E1C8] hover:bg-[#EAF6EF] hover:text-[#0E7A43] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-gray-200 disabled:hover:bg-white disabled:hover:text-gray-700";

  return (
    <div className="relative mt-6 overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04),0_12px_32px_-16px_rgba(16,24,40,0.14)]">
      {refreshing && (
        <div className="absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden bg-[#EAF6EF]" role="progressbar" aria-label={t("common.loading")}>
          <div className="h-full w-1/3 animate-[progress_1.1s_ease-in-out_infinite] rounded-full bg-[#0E7A43]" />
        </div>
      )}
      {/* Mobile (< md): stacked cards; the table below takes over from md up */}
      <ul className="divide-y divide-gray-100 md:hidden" aria-busy={loading}>
        {initialLoading &&
          Array.from({ length: 4 }).map((_, i) => (
            <li key={`sk-${i}`} className="animate-pulse space-y-3 px-4 py-4">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-full bg-gray-200" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3 w-2/3 rounded bg-gray-200" />
                  <div className="h-2.5 w-1/2 rounded bg-gray-100" />
                </div>
              </div>
              <div className="h-3 w-3/4 rounded bg-gray-100" />
            </li>
          ))}
        {!initialLoading &&
          rows.map((row) => {
            const hasShop = row.hasShop !== false;
            const rowBusy = busyRowIds.includes(row.id) || busyRowIds.includes(row.ownerId);
            return (
              <li
                key={row.id || row.ownerId}
                aria-busy={rowBusy || undefined}
                className={`px-4 py-4 transition-opacity ${refreshing ? "pointer-events-none opacity-60" : ""} ${rowBusy ? "bg-[#EAF6EF]/50" : ""}`}
              >
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full ring-2 ring-white shadow-sm">
                    {row.ownerAvatar ? (
                      <img src={row.ownerAvatar} alt={row.ownerName || row.email || ""} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0E7A43] to-[#0E7A43] text-xs font-bold text-white">
                        {getInitials(row.ownerName || row.email)}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-gray-900">{row.ownerName || row.email || "-"}</p>
                    {row.ownerName ? <p className="truncate text-xs text-gray-500">{row.email}</p> : null}
                    <div className="mt-2 flex min-w-0 items-center gap-2">
                      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${hasShop ? "bg-[#EAF6EF] text-[#0E7A43]" : "bg-gray-100 text-gray-400"}`}>
                        <ShopIcon />
                      </span>
                      <span className={`min-w-0 truncate text-sm font-medium ${hasShop ? "text-gray-800" : "italic text-gray-400"}`}>
                        {row.shopName || t("common.na")}
                      </span>
                    </div>
                    {row.phone ? <p className="mt-0.5 truncate text-xs text-gray-500" dir="ltr"><span className="block truncate text-start rtl:text-end">{row.phone}</span></p> : null}
                  </div>
                  <div className="shrink-0">
                    {rowBusy ? (
                      <span className="inline-flex h-9 w-9 items-center justify-center" role="status" aria-label={t("common.loading")}>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#B7E1C8] border-t-[#0E7A43]" />
                      </span>
                    ) : (
                      <RowActionsButton variant="dark" onClick={(e) => onMenuOpen(e, row)} />
                    )}
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <StatusBadge status={row.status} />
                  <DocBadge state={row.documentation} />
                  <PillActionButton
                    enabled={hasShop}
                    onClick={() => hasShop && onViewReviews(row)}
                    icon={<StarIcon className="h-3.5 w-3.5" />}
                    label={t("users.reviews")}
                    title={t("users.view_reviews")}
                    disabledTitle={t("users.no_shop_yet")}
                  />
                  <PillActionButton
                    enabled={hasShop}
                    onClick={() => hasShop && setSelectedShopAnalytics(row)}
                    icon={<ChartIcon className="h-3.5 w-3.5" />}
                    label={t("users.analytics")}
                    title={t("users.view_analytics")}
                    disabledTitle={t("users.no_shop_yet")}
                  />
                </div>
              </li>
            );
          })}
        {!loading && rows.length === 0 && (
          <li className="flex flex-col items-center px-6 py-14 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF6EF] text-[#0E7A43]">
              <EmptyBoxIcon className="h-7 w-7" />
            </span>
            <p className="mt-4 text-sm font-semibold text-gray-900">{t("users.no_users_found")}</p>
            <p className="mt-1 max-w-sm text-xs text-gray-500">{t("users.empty_hint")}</p>
          </li>
        )}
      </ul>

      <div className="hidden w-full overflow-x-auto md:block">
        <table className="w-full min-w-[860px] table-fixed border-collapse text-start text-sm" aria-busy={loading}>
          <thead>
            <tr className="border-b border-gray-200 bg-gradient-to-r from-[#EAF6EF] via-[#F5F8F6] to-[#F5F8F6] text-[11px] font-semibold uppercase tracking-wide text-gray-500">
              <SortableTh field="ownerName" label={t("users.owner_profile")} {...sortProps} />
              <SortableTh field="shopName" label={t("users.shop_name_col")} {...sortProps} />
              <SortableTh field="status" label={t("common.status")} className="w-[112px]" {...sortProps} />
              <SortableTh field="documentation" label={t("users.documentation")} className="w-[140px]" {...sortProps} />
              <PlainTh className="w-[112px]">{t("users.reviews")}</PlainTh>
              <PlainTh className="w-[120px]">{t("users.analytics")}</PlainTh>
              <th scope="col" className="w-[52px] px-2 py-3 text-end">
                <span className="sr-only">{t("common.actions")}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {initialLoading && <SkeletonRows count={Math.min(limit || 6, 6)} />}

            {!initialLoading &&
              rows.map((row) => {
                const hasShop = row.hasShop !== false;
                const rowBusy =
                  busyRowIds.includes(row.id) || busyRowIds.includes(row.ownerId);

                return (
                  <tr
                    key={row.id || row.ownerId}
                    aria-busy={rowBusy || undefined}
                    className={`group border-b border-gray-100 transition-[colors,opacity] last:border-0 hover:bg-[#EAF6EF]/60 ${
                      refreshing ? "pointer-events-none opacity-60" : ""
                    } ${rowBusy ? "bg-[#EAF6EF]/50" : ""}`}
                  >
                    {/* Owner: name + email */}
                    <td className="px-3 py-3.5">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full ring-2 ring-white shadow-sm">
                          {row.ownerAvatar ? (
                            <img
                              src={row.ownerAvatar}
                              alt={row.ownerName || row.email || ""}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0E7A43] to-[#0E7A43] text-xs font-bold text-white">
                              {getInitials(row.ownerName || row.email)}
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 text-sm">
                          {/* Owner name is optional: fall back to the email as the main line */}
                          <p className="truncate font-semibold text-gray-900" title={row.ownerName || row.email}>
                            {row.ownerName || row.email || "-"}
                          </p>
                          {row.ownerName ? (
                            <p className="truncate text-xs text-gray-500" title={row.email}>
                              {row.email}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </td>

                    {/* Shop: name + phone */}
                    <td className="px-3 py-3.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                            hasShop
                              ? "bg-[#EAF6EF] text-[#0E7A43]"
                              : "bg-gray-100 text-gray-400"
                          }`}
                        >
                          <ShopIcon />
                        </div>
                        <div className="min-w-0 text-sm">
                          <p
                            className={`truncate font-semibold ${hasShop ? "text-gray-900" : "italic text-gray-400"}`}
                            title={row.shopName || undefined}
                          >
                            {row.shopName || t("common.na")}
                          </p>
                          <p className="truncate text-xs text-gray-500" dir="ltr" title={row.phone}>
                            <span className="block truncate text-start rtl:text-end">{row.phone}</span>
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-3 py-3.5">
                      <StatusBadge status={row.status} />
                    </td>

                    {/* Documentation */}
                    <td className="px-3 py-3.5">
                      <DocBadge state={row.documentation} />
                    </td>

                    {/* Reviews */}
                    <td className="px-2 py-3.5">
                      <PillActionButton
                        enabled={hasShop}
                        onClick={() => hasShop && onViewReviews(row)}
                        icon={<StarIcon className="h-3.5 w-3.5" />}
                        label={t("users.reviews")}
                        title={t("users.view_reviews")}
                        disabledTitle={t("users.no_shop_yet")}
                      />
                    </td>

                    {/* Analytics */}
                    <td className="px-2 py-3.5">
                      <PillActionButton
                        enabled={hasShop}
                        onClick={() => hasShop && setSelectedShopAnalytics(row)}
                        icon={<ChartIcon className="h-3.5 w-3.5" />}
                        label={t("users.analytics")}
                        title={t("users.view_analytics")}
                        disabledTitle={t("users.no_shop_yet")}
                      />
                    </td>

                    {/* Actions */}
                    <td className="px-2 py-3.5 text-end">
                      {rowBusy ? (
                        <span className="inline-flex h-8 w-8 items-center justify-center" role="status" aria-label={t("common.loading")}>
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#B7E1C8] border-t-[#0E7A43]" />
                        </span>
                      ) : (
                        <RowActionsButton variant="dark" onClick={(e) => onMenuOpen(e, row)} />
                      )}
                    </td>
                  </tr>
                );
              })}

            {!loading && rows.length === 0 && (
              <tr>
                <td colSpan={COLUMN_COUNT} className="px-6 py-16">
                  <div className="flex flex-col items-center justify-center text-center">
                    <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EAF6EF] text-[#0E7A43]">
                      <EmptyBoxIcon className="h-8 w-8" />
                    </span>
                    <p className="mt-4 text-sm font-semibold text-gray-900">
                      {t("users.no_users_found")}
                    </p>
                    <p className="mt-1 max-w-sm text-xs text-gray-500">
                      {t("users.empty_hint")}
                    </p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Footer / Pagination */}
      {!initialLoading && totalCount > 0 && (
        <div className="flex flex-col items-center gap-3 border-t border-gray-100 bg-[#F5F8F6]/70 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-xs text-gray-500">
            {t("common.showing")}{" "}
            <span className="font-semibold text-gray-900">{from}</span>–<span className="font-semibold text-gray-900">{to}</span>{" "}
            {t("common.of")} <span className="font-semibold text-gray-900">{totalCount}</span> {t("users.results")}
          </p>
          {totalPages > 1 && (
            <nav className="flex flex-wrap items-center justify-center gap-1.5" aria-label={t("users.pagination")}>
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => onPageChange(page - 1)}
                aria-label={t("common.previous")}
                className={navBtn}
              >
                <ChevronIcon className="h-3.5 w-3.5" direction="left" />
                <span className="hidden sm:inline">{t("common.previous")}</span>
              </button>
              {pageItems.map((item, i) =>
                item === "..." ? (
                  <span key={`ellip-${i}`} className="px-1 text-xs text-gray-400">…</span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    onClick={() => onPageChange(item)}
                    aria-current={item === page ? "page" : undefined}
                    className={`h-9 min-w-[36px] rounded-xl px-2 text-xs font-semibold transition ${
                      item === page
                        ? "bg-gradient-to-br from-[#0E7A43] to-[#0E7A43] text-white shadow-[0_6px_16px_-6px_rgba(79,70,229,0.6)]"
                        : "border border-gray-200 bg-white text-gray-700 shadow-sm hover:border-[#B7E1C8] hover:bg-[#EAF6EF] hover:text-[#0E7A43]"
                    }`}
                  >
                    {item}
                  </button>
                )
              )}
              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => onPageChange(page + 1)}
                aria-label={t("common.next")}
                className={navBtn}
              >
                <span className="hidden sm:inline">{t("common.next")}</span>
                <ChevronIcon className="h-3.5 w-3.5" direction="right" />
              </button>
            </nav>
          )}
        </div>
      )}

      {selectedShopAnalytics && (
        <ShopAnalyticsModal
          open={!!selectedShopAnalytics}
          shopId={selectedShopAnalytics?.id}
          shopName={selectedShopAnalytics?.shopName}
          onClose={() => setSelectedShopAnalytics(null)}
        />
      )}
    </div>
  );
};

export default ShopTable;
