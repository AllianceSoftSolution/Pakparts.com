// Shared list-page kit giving Brands / Models / Years / Industrial Areas /
// Notifications the same look & feel as the Shops module (header, toolbar,
// sortable table with mobile cards, skeletons, pagination, portal actions).
import React, { useCallback, useEffect, useRef, useState } from "react";
import { tr } from "@/i18n/tr";
import { useTranslation } from "react-i18next";
import SearchableSelect from "@/components/common/SearchableSelect";
import RowActionsMenu, { RowActionsButton, getMenuPosition } from "@/components/common/RowActionsMenu";
import { ActionIcon } from "@/components/common/CatalogIcons";
import { PlusIcon, ChevronIcon, EmptyBoxIcon, SortIcon, XIcon } from "@/components/shops/ui/ShopPageIcons";

const SearchGlyph = () => (
  <svg className="h-4 w-4 shrink-0 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
    <circle cx="11" cy="11" r="6" strokeWidth="1.5" />
    <path d="m16 16 3.5 3.5" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/* ---------- header ---------- */
export const CatalogHeader = ({ icon, title, subtitle, actionLabel, onAction, actionIcon }) => (
  <div className="relative overflow-hidden rounded-3xl border border-gray-200/80 bg-gradient-to-br from-white via-white to-[#EAF6EF] px-4 py-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_12px_32px_-16px_rgba(79,70,229,0.25)] sm:px-8 sm:py-6">
    <div aria-hidden="true" className="pointer-events-none absolute -top-16 end-[-4rem] h-48 w-48 rounded-full bg-[#0E7A43]/10 blur-3xl" />
    <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5">
      <div className="flex min-w-0 items-center gap-3 text-start sm:gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0E7A43] to-[#0E7A43] text-white shadow-[0_10px_24px_-8px_rgba(79,70,229,0.6)] sm:h-12 sm:w-12 [&>svg]:h-6 [&>svg]:w-6">
          {icon}
        </span>
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-gray-900 sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-[#0E7A43]">{subtitle}</p>}
        </div>
      </div>
      {onAction && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-black px-5 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgba(0,0,0,0.5)] transition hover:-translate-y-0.5 hover:bg-gray-900 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#0E7A43]/30 sm:w-auto"
        >
          {actionIcon || <PlusIcon className="h-4 w-4" />}
          {typeof actionLabel === "string" ? actionLabel.replace(/^\s*\+\s*/, "") : actionLabel}
        </button>
      )}
    </div>
  </div>
);

/* ---------- toolbar ---------- */
export const CatalogFilter = ({ id, label, icon, value, onChange, options, searchable = false, className = "sm:w-56", disabled = false, searchPlaceholder }) => (
  <div className={`w-full min-w-0 ${className}`}>
    <label htmlFor={id} className="sr-only">{label}</label>
    <SearchableSelect
      id={id}
      variant="filter"
      searchable={searchable}
      icon={icon}
      ariaLabel={label}
      options={options}
      value={value}
      onChange={(v) => onChange(v ?? "")}
      placeholder={options[0]?.label}
      searchPlaceholder={searchPlaceholder}
      disabled={disabled}
    />
  </div>
);

export const CatalogToolbar = ({ searchValue, onSearchChange, placeholder, loading = false, onClear, hasActive, children }) => {
  const { t } = useTranslation();
  return (
    <div className="mt-6 rounded-2xl border border-gray-200/80 bg-white p-3 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-16px_rgba(16,24,40,0.12)]">
      <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center">
        <label className="group flex h-11 w-full min-w-0 shrink-0 items-center gap-3 lg:w-auto lg:min-w-[16rem] lg:flex-1 rounded-xl border border-gray-200 bg-[#F5F8F6] px-4 transition focus-within:border-[#0E7A43] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#0E7A43]/10">
          <SearchGlyph />
          <input
            type="search"
            placeholder={placeholder}
            aria-label={placeholder}
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full min-w-0 border-none bg-transparent text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-0"
          />
          {loading && (
            <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-[#B7E1C8] border-t-[#0E7A43]" role="status" aria-label={t("common.loading")} />
          )}
        </label>
        {(children || (onClear && hasActive)) && (
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            {children}
            {onClear && hasActive && (
              <button
                type="button"
                onClick={onClear}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-gray-500 transition hover:bg-[#EAF6EF] hover:text-[#0E7A43] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#0E7A43]/20"
              >
                <XIcon className="h-3.5 w-3.5" />
                {t("users.clear_filters")}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------- badges / avatar ---------- */
export const ActiveBadge = ({ active, activeLabel, inactiveLabel }) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
      active ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20" : "bg-gray-100 text-gray-600 ring-gray-500/20"
    }`}
  >
    <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-gray-400"}`} />
    {active ? activeLabel : inactiveLabel}
  </span>
);

// Image when available; otherwise an entity icon (same chip as Industrial
// Areas) when `icon` is given, else the first letter.
export const Avatar = ({ src, name, fallback = "?", size = "h-10 w-10", icon }) =>
  src ? (
    <img src={src} alt={name || ""} loading="lazy" className={`${size} shrink-0 rounded-xl border border-gray-200 bg-white object-cover`} />
  ) : icon ? (
    <span className={`${size} flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#EAF6EF] to-[#D5ECDE] text-[#0E7A43] [&>svg]:h-4 [&>svg]:w-4`} aria-hidden="true">
      {icon}
    </span>
  ) : (
    <span className={`${size} flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#EAF6EF] to-[#D5ECDE] text-sm font-bold text-[#0E7A43]`}>
      {(name || fallback).charAt(0).toUpperCase()}
    </span>
  );

/* ---------- table ---------- */
const SortTh = ({ col, sortBy, sortOrder, onSort }) => {
  const { t } = useTranslation();
  const width = col.width ? { width: col.width } : undefined;
  const align = col.align === "end" ? "text-end" : "text-start";
  if (!col.sortField || !onSort) {
    return <th scope="col" style={width} className={`px-3 py-3 ${align}`}>{col.label}</th>;
  }
  const isSorted = sortBy === col.sortField;
  return (
    <th scope="col" style={width} aria-sort={!isSorted ? "none" : sortOrder === "asc" ? "ascending" : "descending"} className={`px-1.5 py-2 ${align}`}>
      <button
        type="button"
        onClick={() => onSort(col.sortField)}
        aria-label={t("users.sort_by", { label: col.label })}
        className={`group/sort inline-flex max-w-full items-center gap-1 rounded-lg px-1.5 py-1.5 uppercase tracking-wide transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E7A43]/30 ${
          isSorted ? "bg-[#EAF6EF] text-[#0E7A43]" : "text-gray-500 hover:bg-white hover:text-gray-900"
        }`}
      >
        {col.label}
        <SortIcon direction={isSorted ? sortOrder : ""} className={`h-3 w-3 transition ${isSorted ? "" : "opacity-60 group-hover/sort:opacity-100"}`} />
      </button>
    </th>
  );
};

/* ---------- selection checkbox (44px touch target on phones) ---------- */
export const SelectBox = ({ checked, indeterminate = false, onChange, label, disabled = false }) => {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = Boolean(indeterminate && !checked);
  }, [indeterminate, checked]);
  return (
    <label
      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition md:h-9 md:w-9 ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:bg-gray-100"}`}
      onClick={(e) => e.stopPropagation()}
    >
      <input
        ref={ref}
        type="checkbox"
        data-select-box
        checked={checked}
        disabled={disabled}
        aria-label={label}
        onChange={(e) => onChange?.(e.target.checked)}
        className="h-[18px] w-[18px] cursor-pointer rounded border-gray-300 accent-black focus:outline-none focus-visible:ring-2 focus-visible:ring-black/40 disabled:cursor-not-allowed"
      />
    </label>
  );
};

/**
 * columns: [{ key, label, sortField?, width?, align?, render(row) }]
 * renderCard(row) -> mobile card body (actions button is added automatically)
 * getActions(row) -> [{ action, label, danger? }]; onAction(action, row)
 * selection (optional): { selectedKeys: Set, onToggleRow(row, checked),
 *   onToggleAll(checked), allLabel, rowLabel(row), disabled }  -> checkbox
 *   column on md+ and a checkbox per card + "select all on page" on phones.
 */
export const CatalogTable = ({
  columns,
  rows,
  rowKey = (r) => r._id || r.id,
  loading,
  refreshing = false,
  emptyTitle,
  emptyHint,
  renderCard,
  getActions,
  onAction,
  onRowClick,
  sortBy,
  sortOrder,
  onSort,
  minWidth = 760,
  skeletonCount = 6,
  footer,
  actionsVariant = "default", // "dark" = black trigger + icons in the menu
  selection = null,
}) => {
  const { t } = useTranslation();
  const [menu, setMenu] = useState({ open: false, row: null, top: 0, left: 0 });
  const closeMenu = useCallback(() => setMenu({ open: false, row: null, top: 0, left: 0 }), []);
  const openMenu = (e, row) => {
    e.stopPropagation();
    const items = getActions(row);
    const { top, left } = getMenuPosition(e, 240, 56 + items.length * 44);
    setMenu({ open: true, row, top, left });
  };
  const hasActions = Boolean(getActions);
  const initialLoading = loading && rows.length === 0;
  const busy = (loading && rows.length > 0) || refreshing;
  const sel = selection;
  const isSel = (row) => Boolean(sel?.selectedKeys?.has(String(rowKey(row))));
  const selCount = sel ? rows.filter(isSel).length : 0;
  const allSel = rows.length > 0 && selCount === rows.length;
  const someSel = selCount > 0 && !allSel;
  const extraCols = (hasActions ? 1 : 0) + (sel ? 1 : 0);

  const empty = (
    <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#EAF6EF] to-[#D5ECDE] text-[#0E7A43]">
        <EmptyBoxIcon className="h-8 w-8" />
      </span>
      <p className="mt-4 text-sm font-semibold text-gray-900">{emptyTitle}</p>
      {emptyHint && <p className="mt-1 max-w-sm text-xs text-gray-500">{emptyHint}</p>}
    </div>
  );

  return (
    <div className="relative mt-6 overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04),0_12px_32px_-16px_rgba(16,24,40,0.14)]">
      {busy && (
        <div className="absolute inset-x-0 top-0 z-[1] h-0.5 overflow-hidden bg-[#EAF6EF]" role="status" aria-label={t("common.loading")}>
          <div className="h-full w-1/3 animate-[pulse_1s_ease-in-out_infinite] bg-gradient-to-r from-[#0E7A43] to-[#0E7A43]" />
        </div>
      )}

      {/* Phones / small tablets: cards */}
      <ul className={`divide-y divide-gray-100 md:hidden ${busy ? "opacity-60" : ""}`} aria-busy={loading}>
        {initialLoading &&
          Array.from({ length: Math.min(skeletonCount, 4) }).map((_, i) => (
            <li key={`sk-${i}`} className="flex animate-pulse items-center gap-3 px-4 py-4">
              <div className="h-10 w-10 shrink-0 rounded-xl bg-gray-200" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="h-3 w-2/3 rounded-full bg-gray-200" />
                <div className="h-2.5 w-1/3 rounded-full bg-gray-100" />
              </div>
              <div className="h-9 w-9 rounded-xl bg-gray-100" />
            </li>
          ))}
        {!initialLoading && sel && rows.length > 0 && (
          <li data-select-all-row className="flex items-center gap-1 bg-[#F5F8F6] px-2 py-0.5">
            <SelectBox checked={allSel} indeterminate={someSel} disabled={sel.disabled} label={sel.allLabel} onChange={sel.onToggleAll} />
            <span className="min-w-0 truncate text-xs font-semibold text-gray-700">{sel.allLabel}</span>
          </li>
        )}
        {!initialLoading &&
          rows.map((row) => (
            <li
              key={rowKey(row)}
              data-selected={sel ? isSel(row) : undefined}
              className={`flex items-start gap-3 px-4 py-4 ${sel ? "ps-2" : ""} ${sel && isSel(row) ? "bg-gray-50" : ""} ${onRowClick ? "cursor-pointer active:bg-[#EAF6EF]/60" : ""}`}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
            >
              {sel && (
                <div className="-my-1.5 -me-2 shrink-0">
                  <SelectBox checked={isSel(row)} disabled={sel.disabled} label={sel.rowLabel?.(row)} onChange={(c) => sel.onToggleRow(row, c)} />
                </div>
              )}
              <div className="min-w-0 flex-1">{renderCard(row)}</div>
              {hasActions && (
                <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                  <RowActionsButton variant={actionsVariant} onClick={(e) => openMenu(e, row)} />
                </div>
              )}
            </li>
          ))}
        {!initialLoading && rows.length === 0 && <li>{empty}</li>}
      </ul>

      {/* md+: table */}
      <div className="hidden w-full overflow-x-auto md:block">
        <table className="w-full table-fixed border-collapse text-start text-sm" style={{ minWidth }} aria-busy={loading}>
          <thead>
            <tr className="border-b border-gray-200 bg-gradient-to-r from-[#EAF6EF] via-[#F5F8F6] to-[#F5F8F6] text-[11px] font-semibold uppercase tracking-wide text-gray-500">
              {sel && (
                <th scope="col" style={{ width: 52 }} className="ps-2 py-1.5">
                  <SelectBox checked={allSel} indeterminate={someSel} disabled={sel.disabled || rows.length === 0} label={sel.allLabel} onChange={sel.onToggleAll} />
                </th>
              )}
              {columns.map((col) => (
                <SortTh key={col.key} col={col} sortBy={sortBy} sortOrder={sortOrder} onSort={onSort} />
              ))}
              {hasActions && (
                <th scope="col" style={{ width: 56 }} className="px-2 py-3 text-end">
                  <span className="sr-only">{t("common.actions")}</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {initialLoading &&
              Array.from({ length: skeletonCount }).map((_, i) => (
                <tr key={`sk-${i}`} className="border-b border-gray-100">
                  {sel && <td className="ps-2 py-4"><div className="ms-2 h-[18px] w-[18px] animate-pulse rounded bg-gray-100" /></td>}
                  {columns.map((col, ci) => (
                    <td key={col.key} className="px-3 py-4">
                      {ci === 0 ? (
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 shrink-0 animate-pulse rounded-xl bg-gray-200" />
                          <div className="h-3 w-2/3 animate-pulse rounded-full bg-gray-200" />
                        </div>
                      ) : (
                        <div className="h-3 w-3/4 animate-pulse rounded-full bg-gray-100" />
                      )}
                    </td>
                  ))}
                  {hasActions && (
                    <td className="px-2 py-4">
                      <div className="ms-auto h-9 w-9 animate-pulse rounded-xl bg-gray-100" />
                    </td>
                  )}
                </tr>
              ))}
            {!initialLoading &&
              rows.map((row) => (
                <tr
                  key={rowKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  data-selected={sel ? isSel(row) : undefined}
                  className={`group border-b border-gray-100 transition-[colors,opacity] last:border-0 hover:bg-[#EAF6EF]/60 ${sel && isSel(row) ? "bg-gray-50" : ""} ${busy ? "pointer-events-none opacity-60" : ""} ${onRowClick ? "cursor-pointer" : ""}`}
                >
                  {sel && (
                    <td className="ps-2 py-2 align-middle" onClick={(e) => e.stopPropagation()}>
                      <SelectBox checked={isSel(row)} disabled={sel.disabled} label={sel.rowLabel?.(row)} onChange={(c) => sel.onToggleRow(row, c)} />
                    </td>
                  )}
                  {columns.map((col) => (
                    <td key={col.key} className={`px-3 py-3.5 align-middle ${col.align === "end" ? "text-end" : ""}`}>
                      {col.render(row)}
                    </td>
                  ))}
                  {hasActions && (
                    <td className="px-2 py-3.5 text-end" onClick={(e) => e.stopPropagation()}>
                      <RowActionsButton variant={actionsVariant} onClick={(e) => openMenu(e, row)} />
                    </td>
                  )}
                </tr>
              ))}
            {!initialLoading && rows.length === 0 && (
              <tr>
                <td colSpan={columns.length + extraCols}>{empty}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {footer}

      {hasActions && menu.open && menu.row && (
        <RowActionsMenu
          open
          top={menu.top}
          left={menu.left}
          items={actionsVariant === "dark" ? getActions(menu.row).map((it) => ({ ...it, icon: it.icon || <ActionIcon action={it.action} /> })) : getActions(menu.row)}
          row={menu.row}
          onAction={onAction}
          onClose={closeMenu}
        />
      )}
    </div>
  );
};

/* ---------- pagination ---------- */
export const CatalogPagination = ({ page, totalPages, total, perPage, onPageChange, loading = false }) => {
  const { t } = useTranslation();
  if (!total) return null;
  const from = (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, total);
  const items = Array.from({ length: totalPages }, (_, i) => i + 1)
    .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
    .reduce((acc, p, i, arr) => {
      if (i > 0 && p - arr[i - 1] > 1) acc.push("...");
      acc.push(p);
      return acc;
    }, []);
  const navBtn =
    "inline-flex h-9 items-center gap-1 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 shadow-sm transition hover:border-[#B7E1C8] hover:bg-[#EAF6EF] hover:text-[#0E7A43] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-gray-200 disabled:hover:bg-white disabled:hover:text-gray-700";
  return (
    <div className="flex flex-col items-center gap-3 border-t border-gray-100 bg-[#F5F8F6]/70 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <p className="text-xs text-gray-500">
        {t("common.showing")} <span className="font-semibold text-gray-900">{from}</span>–<span className="font-semibold text-gray-900">{to}</span>{" "}
        {t("common.of")} <span className="font-semibold text-gray-900">{total}</span> {t("users.results")}
      </p>
      {totalPages > 1 && (
        <nav className="flex flex-wrap items-center justify-center gap-1.5" aria-label={t("users.pagination")}>
          <button type="button" disabled={page <= 1 || loading} onClick={() => onPageChange(page - 1)} aria-label={t("common.previous")} className={navBtn}>
            <ChevronIcon className="h-3.5 w-3.5" direction="left" />
            <span className="hidden sm:inline">{t("common.previous")}</span>
          </button>
          {items.map((item, i) =>
            item === "..." ? (
              <span key={`e-${i}`} className="px-1 text-xs text-gray-400">…</span>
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
          <button type="button" disabled={page >= totalPages || loading} onClick={() => onPageChange(page + 1)} aria-label={t("common.next")} className={navBtn}>
            <span className="hidden sm:inline">{t("common.next")}</span>
            <ChevronIcon className="h-3.5 w-3.5" direction="right" />
          </button>
        </nav>
      )}
    </div>
  );
};

/* ---------- toast (same placement on every page, RTL-safe) ---------- */
export const CatalogToast = ({ toast, onClose }) =>
  toast?.open ? (
    <div className="fixed inset-x-4 bottom-4 z-[95] flex justify-center sm:inset-x-auto sm:bottom-6 sm:end-6" role="status">
      <div
        className={`${toast.type === "error" ? "bg-red-600" : toast.type === "info" ? "bg-[#0E7A43]" : "bg-emerald-600"} flex max-w-md items-start gap-3 rounded-xl px-4 py-3 text-sm text-white shadow-xl`}
      >
        <span className="min-w-0 break-words">{toast.message}</span>
        <button type="button" onClick={onClose} aria-label={tr("ui.close")} className="shrink-0 text-base leading-none opacity-80 hover:opacity-100">×</button>
      </div>
    </div>
  ) : null;
