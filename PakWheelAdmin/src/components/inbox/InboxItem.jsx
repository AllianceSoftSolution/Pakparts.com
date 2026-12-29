// One admin-inbox row: type icon, localised title + message, relative time,
// unread dot. Used by the bell dropdown and the inbox page.
import React from "react";
import { useTranslation } from "react-i18next";
import DateCell from "@/components/common/DateCell";

const P = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", viewBox: "0 0 24 24", className: "h-4 w-4", "aria-hidden": true };
const ICONS = {
  merchant_registered: { tone: "bg-emerald-50 text-emerald-600", svg: <svg {...P}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M19 8v6M22 11h-6" /></svg> },
  shop_created: { tone: "bg-emerald-50 text-emerald-600", svg: <svg {...P}><path d="M3 9l1.5-5h15L21 9" /><path d="M4 9v11h16V9" /><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" /></svg> },
  documents_uploaded: { tone: "bg-amber-50 text-amber-600", svg: <svg {...P}><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><path d="M14 3v6h6M12 18v-6M9 15l3-3 3 3" /></svg> },
  review_created: { tone: "bg-rose-50 text-rose-600", svg: <svg {...P}><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" /></svg> },
  customer_registered: { tone: "bg-sky-50 text-sky-600", svg: <svg {...P}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg> },
};

const useInboxText = () => {
  const { t } = useTranslation();
  return (n) => {
    const d = n.data || {};
    const vars = {
      name: d.name || t("inbox.someone"),
      shop: d.shopName || t("inbox.a_shop"),
      sentiment: t(d.sentiment === "down" ? "inbox.negative" : "inbox.positive"),
    };
    const base = `inbox.types.${n.type}`;
    return {
      title: t(`${base}.title`, { defaultValue: n.title || "" }),
      message: t(d.shopName || n.type === "customer_registered" ? `${base}.message` : `${base}.message_noshop`, { ...vars, defaultValue: n.message || "" }),
    };
  };
};

const InboxItem = ({ item, onOpen, compact = false }) => {
  const { t } = useTranslation();
  const text = useInboxText()(item);
  const icon = ICONS[item.type] || ICONS.customer_registered;
  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      className={`group flex w-full items-start gap-3 text-start transition focus:outline-none focus-visible:bg-[#EAF6EF] ${compact ? "px-4 py-3" : "px-4 py-4 sm:px-5"} ${item.read ? "bg-white hover:bg-gray-50" : "bg-[#F4FAF6] hover:bg-[#EAF6EF]"}`}
      aria-label={`${text.title}. ${text.message}${item.read ? "" : ` (${t("inbox.unread")})`}`}
    >
      <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${icon.tone}`}>{icon.svg}</span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start gap-2">
          <span className={`min-w-0 flex-1 truncate text-sm ${item.read ? "font-medium text-gray-700" : "font-semibold text-gray-900"}`}>{text.title}</span>
          <span className="shrink-0"><DateCell value={item.createdAt} inline relativeOnly /></span>
        </span>
        <span className={`mt-0.5 block text-xs leading-5 text-gray-500 ${compact ? "line-clamp-2" : ""}`}>{text.message}</span>
      </span>
      <span className="mt-2 flex h-2 w-2 shrink-0 items-center justify-center" aria-hidden="true">
        {!item.read && <span className="h-2 w-2 rounded-full bg-[#0E7A43]" data-unread-dot />}
      </span>
    </button>
  );
};

export default InboxItem;
