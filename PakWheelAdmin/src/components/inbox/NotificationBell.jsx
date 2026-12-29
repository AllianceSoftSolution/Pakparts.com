// Header bell: unread badge (9+), panel anchored under the bell on >= sm,
// bottom sheet on phones. All / Unread tabs, mark all read, view all.
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import InboxItem from "./InboxItem";
import { InboxTabs, InboxSkeleton, InboxEmpty } from "./InboxPieces";
import useUnreadCount from "./useUnreadCount";
import useInboxActions from "./useInboxActions";
import { fetchInbox } from "./inboxApi";

const PANEL_W = 384;
const isPhone = () => window.innerWidth < 640;

const BellGlyph = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
  </svg>
);

const NotificationBell = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const btnRef = useRef(null);
  const panelRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("all");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [phone, setPhone] = useState(false);
  const [pos, setPos] = useState(null);
  const [count, refreshCount] = useUnreadCount();

  const close = useCallback(() => setOpen(false), []);
  const { open: openItem, markAll } = useInboxActions({ setItems, onDone: close });

  const load = useCallback((which) => {
    setLoading(true);
    setError(false);
    fetchInbox({ limit: 8, unread: which === "unread" })
      .then((d) => setItems(Array.isArray(d?.items) ? d.items : []))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  const toggle = () => {
    if (open) return close();
    setPhone(isPhone());
    setOpen(true);
    load(tab);
    refreshCount();
  };

  const changeTab = (k) => { setTab(k); load(k); };

  useLayoutEffect(() => {
    if (!open || phone || !btnRef.current) return;
    const r = btnRef.current.getBoundingClientRect();
    const rtl = document.documentElement.dir === "rtl";
    const w = Math.min(PANEL_W, window.innerWidth - 16);
    let left = rtl ? r.left : r.right - w;
    left = Math.max(8, Math.min(left, window.innerWidth - w - 8));
    setPos({ top: r.bottom + 8, left, width: w });
  }, [open, phone]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (panelRef.current?.contains(e.target) || btnRef.current?.contains(e.target)) return;
      close();
    };
    const onKey = (e) => { if (e.key === "Escape") { close(); btnRef.current?.focus(); } };
    const onResize = () => close();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    if (phone) document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      document.body.style.overflow = "";
    };
  }, [open, phone, close]);

  const badge = count > 9 ? "9+" : String(count);
  const listMax = phone ? "max-h-[60vh]" : "max-h-[420px]";

  const body = (
    <>
      <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-3">
        <div className="min-w-0">
          <p className="text-sm font-bold text-gray-900">{t("inbox.title")}</p>
          <p className="text-[11px] text-gray-500">{count > 0 ? t("inbox.unread_count", { count }) : t("inbox.all_caught_up")}</p>
        </div>
        <button
          type="button"
          onClick={markAll}
          disabled={count === 0 && !items.some((x) => !x.read)}
          className="shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#0E7A43] transition hover:bg-[#EAF6EF] disabled:cursor-not-allowed disabled:text-gray-300 disabled:hover:bg-transparent"
        >
          {t("inbox.mark_all_read")}
        </button>
      </div>
      <div className="px-4 pt-3"><InboxTabs value={tab} onChange={changeTab} unreadCount={count} /></div>
      <div className={`mt-2 overflow-y-auto overscroll-contain ${listMax}`} aria-busy={loading}>
        {loading && !items.length ? (
          <InboxSkeleton />
        ) : error ? (
          <div className="px-6 py-8 text-center text-sm text-gray-500">
            {t("inbox.load_error")}{" "}
            <button type="button" onClick={() => load(tab)} className="font-semibold text-[#0E7A43] hover:underline">{t("inbox.retry")}</button>
          </div>
        ) : items.length === 0 ? (
          <InboxEmpty unread={tab === "unread"} />
        ) : (
          <ul className="divide-y divide-gray-100">
            {items.map((n) => <li key={n.id}><InboxItem item={n} onOpen={openItem} compact /></li>)}
          </ul>
        )}
      </div>
      <div className="border-t border-gray-100 p-2">
        <button
          type="button"
          onClick={() => { close(); navigate("/dashboard/inbox"); }}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-gray-800 transition hover:bg-gray-50"
        >
          {t("inbox.view_all")}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </button>
      </div>
    </>
  );

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={toggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={count > 0 ? t("inbox.bell_label_unread", { count }) : t("inbox.title")}
        title={t("inbox.title")}
        className={`relative flex h-10 w-10 items-center justify-center rounded-xl border bg-white shadow-sm transition hover:border-[#B7E1C8] hover:bg-[#EAF6EF] hover:text-[#0E7A43] ${open ? "border-[#B7E1C8] text-[#0E7A43]" : "border-gray-200 text-gray-700"}`}
      >
        <BellGlyph />
        {count > 0 && (
          <span data-bell-badge dir="ltr" className="absolute -end-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white tabular-nums">
            {badge}
          </span>
        )}
      </button>
      {open && createPortal(
        phone ? (
          <div className="fixed inset-0 z-[95]">
            <div className="absolute inset-0 bg-black/40" aria-hidden="true" />
            <div ref={panelRef} role="dialog" aria-modal="true" aria-label={t("inbox.title")} data-inbox-panel="sheet"
              className="absolute inset-x-0 bottom-0 overflow-hidden rounded-t-3xl bg-white pb-[env(safe-area-inset-bottom)] shadow-2xl">
              <div className="flex justify-center pt-2.5"><span className="h-1 w-10 rounded-full bg-gray-200" /></div>
              {body}
            </div>
          </div>
        ) : (
          <div ref={panelRef} role="dialog" aria-label={t("inbox.title")} data-inbox-panel="dropdown"
            style={{ position: "fixed", top: pos?.top ?? 0, left: pos?.left ?? 0, width: pos?.width ?? PANEL_W, visibility: pos ? "visible" : "hidden" }}
            className="z-[91] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-[0_16px_40px_-12px_rgba(16,24,40,0.3)]">
            {body}
          </div>
        ),
        document.body
      )}
    </>
  );
};

export default NotificationBell;
