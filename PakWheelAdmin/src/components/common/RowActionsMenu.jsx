import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

export const MENU_WIDTH = 240;
export const MENU_HEIGHT = 260;

export const getMenuPosition = (event, width = MENU_WIDTH, height = MENU_HEIGHT) => {
  const rect = event.currentTarget.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let top = rect.bottom + 8;
  let left = rect.right - width;
  if (left < 8) left = 8;
  if (left + width > vw - 8) left = vw - width - 8;
  if (top + height > vh - 8) {
    top = rect.top - height - 8;
    if (top < 8) top = 8;
  }
  return { top, left };
};

export const RowActionsButton = ({ onClick, label, variant = "default" }) => {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label || t("common.actions")}
      title={label || t("common.actions")}
      className={
        variant === "dark"
          ? "inline-flex h-9 w-9 items-center justify-center rounded-xl bg-black text-white shadow-[0_8px_20px_-8px_rgba(0,0,0,0.5)] transition hover:-translate-y-0.5 hover:bg-gray-900 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#0E7A43]/30"
          : "inline-flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-600 shadow-sm transition hover:border-[#B7E1C8] hover:bg-[#EAF6EF] hover:text-[#0E7A43]"
      }
    >
      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <circle cx="12" cy="5" r="2" />
        <circle cx="12" cy="12" r="2" />
        <circle cx="12" cy="19" r="2" />
      </svg>
    </button>
  );
};

const isDangerAction = (action, danger) => {
  if (danger) return true;
  const value = String(action || "");
  return /delete|suspend|reject/i.test(value);
};

const RowActionsMenu = ({
  open,
  top,
  left,
  items = [],
  onAction,
  onClose,
  row,
}) => {
  const { t } = useTranslation();

  // Escape / resize closes the menu (it is anchored to a fixed position)
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        onClose?.();
      }
    };
    const onResize = () => onClose?.();
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("resize", onResize);
    };
  }, [open, onClose]);

  if (!open) return null;

  const normalized = items.map((item) =>
    typeof item === "string"
      ? { action: item, label: item, danger: isDangerAction(item) }
      : {
          action: item.action,
          label: item.label || item.action,
          icon: item.icon || null,
          danger: isDangerAction(item.action, item.danger),
        }
  );

  // Portal: never clipped by table overflow / transformed ancestors
  return createPortal(
    <>
      <div className="fixed inset-0 z-[90]" onClick={onClose} />
      <div
        role="menu"
        className="fixed z-[91] w-60 max-w-[calc(100vw-16px)] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
        style={{ top, left, maxHeight: "calc(100dvh - 16px)", overflowY: "auto" }}
      >
        <div className="border-b border-gray-100 bg-[#F5F8F6] px-4 py-2.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
            {t("common.actions")}
          </p>
        </div>
        <div className="py-1.5">
          {normalized.map((item) => (
            <button
              key={item.action}
              type="button"
              role="menuitem"
              onClick={() => {
                onAction(item.action, row);
                onClose();
              }}
              className={`flex w-full items-center gap-2.5 px-4 py-3 text-start text-sm sm:py-2.5 font-medium transition ${
                item.danger
                  ? "text-red-600 hover:bg-red-50"
                  : "text-gray-700 hover:bg-[#EAF6EF] hover:text-[#0E7A43]"
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </>,
    document.body
  );
};

export default RowActionsMenu;
