// Admin inbox: everything the bell shows, paginated, with All / Unread.
// (The broadcast "Notifications" send page is separate and unchanged.)
import React, { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import InboxItem from "@/components/inbox/InboxItem";
import { InboxTabs, InboxSkeleton, InboxEmpty } from "@/components/inbox/InboxPieces";
import useInboxActions from "@/components/inbox/useInboxActions";
import useUnreadCount from "@/components/inbox/useUnreadCount";
import { fetchInbox } from "@/components/inbox/inboxApi";

const LIMIT = 20;

const AdminInboxPage = () => {
  const { t } = useTranslation();
  const [tab, setTab] = useState("all");
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ items: [], pages: 1, total: 0, loading: true, error: false });
  const [count] = useUnreadCount();
  const setItems = useCallback((fn) => setState((s) => ({ ...s, items: fn(s.items) })), []);
  const { open, markAll } = useInboxActions({ setItems });

  const load = useCallback((which, p) => {
    setState((s) => ({ ...s, loading: true, error: false }));
    fetchInbox({ page: p, limit: LIMIT, unread: which === "unread" })
      .then((d) => setState({ items: d?.items || [], pages: d?.pagination?.pages || 1, total: d?.pagination?.total || 0, loading: false, error: false }))
      .catch(() => setState((s) => ({ ...s, loading: false, error: true })));
  }, []);

  useEffect(() => {
    const id = setTimeout(() => load(tab, page), 0);
    return () => clearTimeout(id);
  }, [tab, page, load]);

  const { items, pages, total, loading, error } = state;

  return (
    <div className="mx-auto w-full max-w-4xl">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t("inbox.title")}</h1>
          <p className="mt-1 text-sm text-gray-500">{t("inbox.page_subtitle")}</p>
        </div>
        <button
          type="button"
          onClick={markAll}
          disabled={count === 0 && !items.some((x) => !x.read)}
          className="inline-flex items-center gap-2 rounded-xl bg-black px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" aria-hidden="true"><path d="M2 12l5 5L18 6M12 17l1 1L22 9" /></svg>
          {t("inbox.mark_all_read")}
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 sm:px-5">
          <InboxTabs value={tab} onChange={(k) => { setTab(k); setPage(1); }} unreadCount={count} />
          <span className="text-xs text-gray-500 tabular-nums">{t("inbox.total", { count: total })}</span>
        </div>
        {loading ? (
          <InboxSkeleton rows={6} />
        ) : error ? (
          <div className="px-6 py-10 text-center text-sm text-gray-500">
            {t("inbox.load_error")}{" "}
            <button type="button" onClick={() => load(tab, page)} className="font-semibold text-[#0E7A43] hover:underline">{t("inbox.retry")}</button>
          </div>
        ) : items.length === 0 ? (
          <InboxEmpty unread={tab === "unread"} />
        ) : (
          <ul className="divide-y divide-gray-100">
            {items.map((n) => <li key={n.id}><InboxItem item={n} onOpen={open} /></li>)}
          </ul>
        )}
        {pages > 1 && (
          <div className="flex items-center justify-between gap-3 border-t border-gray-100 px-4 py-3 sm:px-5">
            <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)} className="rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 disabled:opacity-40">{t("common.previous")}</button>
            <span className="text-xs text-gray-500 tabular-nums">{t("inbox.page_of", { page, pages })}</span>
            <button type="button" disabled={page >= pages || loading} onClick={() => setPage((p) => p + 1)} className="rounded-xl border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 disabled:opacity-40">{t("common.next")}</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminInboxPage;
