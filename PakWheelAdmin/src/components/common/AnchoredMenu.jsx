// Portal dropdown anchored to a trigger (same look as the row-actions menu):
// fixed position, aligned to the trigger's inline-end edge (RTL aware),
// flips above when there is no room, closes on outside click / Escape /
// resize / scroll. Focus returns to the trigger on Escape.
import React, { useLayoutEffect, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const AnchoredMenu = ({ open, anchorRef, onClose, width = 260, label, children, className = "" }) => {
  const menuRef = useRef(null);
  const [pos, setPos] = useState({ top: 0, left: 0, ready: false });

  useLayoutEffect(() => {
    if (!open || !anchorRef.current) return;
    const place = () => {
      const r = anchorRef.current.getBoundingClientRect();
      const rtl = document.documentElement.dir === "rtl";
      const w = Math.min(width, window.innerWidth - 16);
      let left = rtl ? r.left : r.right - w;
      left = Math.max(8, Math.min(left, window.innerWidth - w - 8));
      const h = menuRef.current?.offsetHeight || 0;
      let top = r.bottom + 8;
      if (h && top + h > window.innerHeight - 8 && r.top - h - 8 > 8) top = r.top - h - 8;
      setPos({ top, left, width: w, ready: true });
    };
    place();
    const raf = requestAnimationFrame(place);
    return () => cancelAnimationFrame(raf);
  }, [open, anchorRef, width]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (menuRef.current?.contains(e.target) || anchorRef.current?.contains(e.target)) return;
      onClose();
    };
    const onKey = (e) => { if (e.key === "Escape") { onClose(); anchorRef.current?.focus(); } };
    const onWin = () => onClose();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown, { passive: true });
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onWin);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onWin);
    };
  }, [open, onClose, anchorRef]);

  if (!open) return null;
  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      aria-label={label}
      style={{ position: "fixed", top: pos.top, left: pos.left, width: pos.width || width, visibility: pos.ready ? "visible" : "hidden" }}
      className={`z-[91] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-[0_16px_40px_-12px_rgba(16,24,40,0.3)] ${className}`}
    >
      {children}
    </div>,
    document.body
  );
};

export const MenuItem = ({ icon, children, onClick, danger = false, active = false, trailing }) => (
  <button
    type="button"
    role="menuitem"
    onClick={onClick}
    className={`flex w-full items-center gap-2.5 px-4 py-2.5 text-start text-sm font-medium transition focus:outline-none ${
      danger
        ? "text-red-600 hover:bg-red-50 focus:bg-red-50"
        : active
        ? "bg-[#EAF6EF] text-[#0E7A43]"
        : "text-gray-700 hover:bg-[#EAF6EF] hover:text-[#0E7A43] focus:bg-[#EAF6EF] focus:text-[#0E7A43]"
    }`}
  >
    {icon && <span className="shrink-0 [&>svg]:h-4 [&>svg]:w-4">{icon}</span>}
    <span className="min-w-0 flex-1 truncate">{children}</span>
    {trailing}
  </button>
);

export default AnchoredMenu;
