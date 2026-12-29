// Shared presentational helpers for the Shops page modals
// (same visual language as ViewShopModal).
import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { XIcon } from "./ShopPageIcons";
import { formatFriendlyDate, formatRelative } from "./modalUtils";

export const FriendlyDate = ({ value, emptyLabel = "-", inline = false }) => {
  const { i18n } = useTranslation();
  const full = formatFriendlyDate(value, i18n.language);
  if (!full) return <span className="text-sm font-medium text-gray-400">{emptyLabel}</span>;
  const relative = formatRelative(value, i18n.language);
  if (inline) {
    return (
      <span className="text-xs text-gray-500">
        <span className="font-medium text-gray-700 tabular-nums">{full}</span>
        {relative && <span className="text-gray-400"> · {relative}</span>}
      </span>
    );
  }
  return (
    <span className="block">
      <span className="block text-sm font-semibold text-gray-900 tabular-nums">{full}</span>
      {relative && <span className="mt-0.5 block text-xs font-medium text-gray-500">{relative}</span>}
    </span>
  );
};

export const CountPill = ({ children, className = "" }) => (
  <span
    className={`inline-flex items-center rounded-full bg-gradient-to-br from-[#0E7A43] to-[#0E7A43] px-2 py-0.5 text-[11px] font-bold text-white tabular-nums ${className}`}
  >
    {children}
  </span>
);

export const SectionCard = ({ icon, title, action, children, className = "" }) => (
  <section
    className={`min-w-0 rounded-2xl border border-gray-200/80 bg-white p-4 sm:p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] ${className}`}
  >
    {(icon || title || action) && (
      <div className="mb-4 flex items-center justify-between gap-3 border-b border-gray-100 pb-3">
        <div className="flex items-center gap-2.5">
          {icon && (
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-900 text-white">
              {icon}
            </span>
          )}
          <h3 className="text-[15px] font-semibold tracking-tight text-gray-900">{title}</h3>
        </div>
        {action}
      </div>
    )}
    {children}
  </section>
);

export const EmptyState = ({ icon, title, hint }) => (
  <div className="flex flex-col items-center justify-center py-14 text-center">
    <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-900 text-white">
      {icon}
    </span>
    <p className="mt-4 text-sm font-semibold text-gray-900">{title}</p>
    {hint && <p className="mt-1 max-w-sm text-xs text-gray-500">{hint}</p>}
  </div>
);

export const SkeletonBlock = ({ className = "" }) => (
  <div className={`animate-pulse rounded-xl bg-gray-100 ${className}`} aria-hidden="true" />
);

/* ---------- modal shell ---------- */

/**
 * Wide modal with blurred backdrop, sticky header (black icon tile + title +
 * close) and sticky footer, scrollable gray body. Escape / outside click close.
 */
export const ModalShell = ({
  open = true,
  onClose,
  icon,
  title,
  subtitle,
  footer,
  children,
  maxWidth = "max-w-3xl",
  labelId = "shop-modal-title",
  closeDisabled = false, // e.g. while submitting
  hideDefaultClose = false, // footer provides its own Cancel/primary buttons
  overlay = null, // e.g. a loading overlay rendered over the dialog
  noFooter = false, // children render their own (sticky) action bar
  bodyClassName = "bg-[#F5F8F6]",
}) => {
  const { t } = useTranslation();
  const requestClose = () => {
    if (!closeDisabled) onClose?.();
  };

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape" && !closeDisabled) onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, closeDisabled]);

  // Lock page scroll behind the dialog (restores the previous value)
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  // Phones: small dialogs (confirm popups) become a bottom sheet, larger ones
  // (forms, details) go full-screen. From sm up it is a centered card.
  const sheet = /max-w-(xs|sm|md|lg)$/.test(maxWidth);

  return (
    <>
      <div className="fixed inset-0 z-[60] bg-gray-900/40 backdrop-blur-[2px]" onClick={requestClose} />
      <div className={`fixed inset-0 z-[70] flex justify-center sm:items-center sm:p-6 ${sheet ? "items-end" : "items-stretch"}`} onClick={requestClose}>
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={labelId}
          onClick={(e) => e.stopPropagation()}
          className={`relative flex w-full ${maxWidth} flex-col overflow-hidden border-gray-200/80 sm:h-auto sm:max-h-[92vh] sm:rounded-3xl sm:border ${
            sheet ? "max-h-[92dvh] rounded-t-3xl border-t" : "h-[100dvh] max-h-[100dvh]"
          } bg-[#F5F8F6] shadow-[0_24px_64px_-16px_rgba(16,24,40,0.35)]`}
        >
          {overlay}
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-gray-200 bg-white px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 sm:py-3.5">
            <div className="flex min-w-0 items-center gap-2.5">
              {icon && (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-900 text-white">
                  {icon}
                </span>
              )}
              <div className="min-w-0">
                <h2 id={labelId} className="truncate text-base font-semibold text-gray-900">
                  {title}
                </h2>
                {subtitle && <p className="truncate text-xs text-gray-500">{subtitle}</p>}
              </div>
            </div>
            <button
              type="button"
              onClick={requestClose}
              disabled={closeDisabled}
              aria-label={t("common.close")}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-gray-500 transition hover:bg-red-50 hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-900/30"
            >
              <XIcon className="h-4 w-4" />
            </button>
          </div>

          <div className={`min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-3 py-4 sm:px-6 sm:py-5 ${bodyClassName}`}>{children}</div>

          {!noFooter && (<div data-modal-footer className="grid shrink-0 grid-flow-col auto-cols-fr items-center gap-2 border-t border-gray-200 bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:flex sm:flex-wrap sm:justify-end sm:px-6 [&>button]:inline-flex [&>button]:h-11 [&>button]:min-w-0 [&>button]:items-center [&>button]:justify-center [&>button]:whitespace-nowrap [&>button]:px-5 [&>button]:py-0 [&>button]:text-sm [&>button]:font-semibold sm:[&>button]:min-w-[7.5rem]">
            {footer}
            {!hideDefaultClose && (
              <button
                type="button"
                onClick={requestClose}
                disabled={closeDisabled}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gray-900 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-gray-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-900/30 disabled:opacity-60"
              >
                <XIcon className="h-4 w-4" />
                {t("common.close")}
              </button>
            )}
          </div>)}
        </div>
      </div>
    </>
  );
};
