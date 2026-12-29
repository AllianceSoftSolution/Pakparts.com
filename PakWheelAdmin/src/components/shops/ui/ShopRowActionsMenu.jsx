// Row actions dropdown for the Shops table.
// Rendered in a portal with position: fixed, anchored to its trigger button
// (end-aligned, RTL aware), flips upward when needed, clamps to the viewport,
// follows scroll/resize, closes on outside click / Escape, arrow-key navigation.
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

const GAP = 6;
const MARGIN = 8;
const MENU_WIDTH = 248;

const ShopRowActionsMenu = ({ open, anchorEl, items = [], row, onAction, onClose }) => {
  const { t } = useTranslation();
  const menuRef = useRef(null);
  const itemRefs = useRef([]);
  const [pos, setPos] = useState({ top: -9999, left: -9999, placement: "bottom", ready: false });

  const computePosition = useCallback(() => {
    const menu = menuRef.current;
    if (!anchorEl || !menu || !anchorEl.isConnected) return;
    const rect = anchorEl.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(MENU_WIDTH, vw - MARGIN * 2);
    const height = menu.offsetHeight;
    const isRtl = getComputedStyle(anchorEl).direction === "rtl";

    // End-align with the trigger (right edge in LTR, left edge in RTL)
    let left = isRtl ? rect.left : rect.right - width;
    left = Math.min(Math.max(left, MARGIN), vw - width - MARGIN);

    const spaceBelow = vh - rect.bottom - GAP - MARGIN;
    const spaceAbove = rect.top - GAP - MARGIN;
    let placement = "bottom";
    let top = rect.bottom + GAP;
    if (height > spaceBelow && spaceAbove > spaceBelow) {
      placement = "top";
      top = rect.top - GAP - height;
    }
    top = Math.min(Math.max(top, MARGIN), Math.max(vh - height - MARGIN, MARGIN));

    setPos({ top, left, width, placement, ready: true });
  }, [anchorEl]);

  // Position before paint, and whenever the item list changes
  useLayoutEffect(() => {
    // runs before paint, so a stale position from a previous row never shows
    if (open) computePosition();
  }, [open, computePosition, items.length]);

  // Follow scroll (any scroll container) and resize
  useEffect(() => {
    if (!open) return undefined;
    const update = () => {
      if (!anchorEl?.isConnected) {
        onClose?.();
        return;
      }
      const rect = anchorEl.getBoundingClientRect();
      // close if the trigger scrolled out of view
      if (rect.bottom < 0 || rect.top > window.innerHeight) {
        onClose?.();
        return;
      }
      computePosition();
    };
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [open, anchorEl, computePosition, onClose]);

  // Outside click / Escape / Tab
  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (menuRef.current?.contains(e.target)) return;
      if (anchorEl?.contains(e.target)) return;
      onClose?.();
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose?.();
        anchorEl?.focus?.();
      } else if (e.key === "Tab") {
        onClose?.();
      }
    };
    document.addEventListener("mousedown", onPointerDown, true);
    document.addEventListener("touchstart", onPointerDown, true);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("mousedown", onPointerDown, true);
      document.removeEventListener("touchstart", onPointerDown, true);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [open, anchorEl, onClose]);

  // Focus first enabled item when opened
  useEffect(() => {
    if (!open || !pos.ready) return;
    const first = itemRefs.current.find((el) => el && !el.disabled);
    first?.focus({ preventScroll: true });
  }, [open, pos.ready]);

  if (!open || !anchorEl) return null;

  const enabledIndexes = items.map((it, i) => (it.disabled ? null : i)).filter((i) => i !== null);

  const moveFocus = (currentIndex, dir) => {
    if (!enabledIndexes.length) return;
    const pos2 = enabledIndexes.indexOf(currentIndex);
    let next;
    if (dir === "first") next = enabledIndexes[0];
    else if (dir === "last") next = enabledIndexes[enabledIndexes.length - 1];
    else next = enabledIndexes[(pos2 + dir + enabledIndexes.length) % enabledIndexes.length];
    itemRefs.current[next]?.focus();
  };

  const handleItemKeyDown = (e, index) => {
    if (e.key === "ArrowDown") { e.preventDefault(); moveFocus(index, 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); moveFocus(index, -1); }
    else if (e.key === "Home") { e.preventDefault(); moveFocus(index, "first"); }
    else if (e.key === "End") { e.preventDefault(); moveFocus(index, "last"); }
  };

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      aria-label={t("common.actions")}
      style={{
        position: "fixed",
        top: pos.top,
        left: pos.left,
        width: pos.width || MENU_WIDTH,
        visibility: pos.ready ? "visible" : "hidden",
      }}
      className={`z-[55] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-[0_16px_40px_-12px_rgba(16,24,40,0.3)] ${
        pos.placement === "top" ? "origin-bottom" : "origin-top"
      }`}
    >
      <div className="border-b border-gray-100 bg-[#F5F8F6] px-4 py-2.5">
        <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-gray-500">
          {t("common.actions")}
          {row?.ownerName || row?.email ? <span className="normal-case tracking-normal text-gray-400"> · {row.ownerName || row.email}</span> : null}
        </p>
      </div>
      <div className="max-h-[min(70vh,420px)] overflow-y-auto py-1.5">
        {items.map((item, index) =>
          item.divider ? (
            <div key={`div-${index}`} role="separator" className="my-1.5 border-t border-gray-100" />
          ) : (
            <button
              key={item.action}
              ref={(el) => {
                itemRefs.current[index] = el;
              }}
              type="button"
              role="menuitem"
              tabIndex={-1}
              disabled={item.disabled}
              aria-disabled={item.disabled || undefined}
              title={item.disabled ? item.disabledReason : undefined}
              onKeyDown={(e) => handleItemKeyDown(e, index)}
              onClick={() => {
                if (item.disabled) return;
                onClose?.();
                onAction?.(item.action, row);
              }}
              className={`flex w-full items-start gap-2 px-4 py-2.5 text-start text-sm font-medium transition focus:outline-none ${
                item.disabled
                  ? "cursor-not-allowed text-gray-300"
                  : item.danger
                    ? "text-red-600 hover:bg-red-50 focus:bg-red-50"
                    : item.success
                      ? "text-emerald-700 hover:bg-emerald-50 focus:bg-emerald-50"
                      : "text-gray-700 hover:bg-[#EAF6EF] hover:text-[#0E7A43] focus:bg-[#EAF6EF] focus:text-[#0E7A43]"
              }`}
            >
              {item.icon && <span className="mt-0.5 shrink-0">{item.icon}</span>}
              <span className="min-w-0 flex-1">
                <span className="block">{item.label}</span>
                {item.disabled && item.disabledReason && (
                  <span className="mt-0.5 block text-[11px] font-normal leading-snug text-gray-400">
                    {item.disabledReason}
                  </span>
                )}
              </span>
            </button>
          )
        )}
      </div>
    </div>,
    document.body
  );
};

export default ShopRowActionsMenu;
