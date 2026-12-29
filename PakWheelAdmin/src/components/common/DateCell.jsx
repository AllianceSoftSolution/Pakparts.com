// Shared table date display: date line + relative secondary line (nowrap,
// tabular). `inline` renders one compact line for mobile cards.
import React from "react";
import { useTranslation } from "react-i18next";
import { formatFriendlyDate, formatRelative } from "@/components/shops/ui/modalUtils";

const toDate = (v) => {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};

const DateCell = ({ value, inline = false, relativeOnly = false, emptyLabel = "-" }) => {
  const { i18n } = useTranslation();
  const d = toDate(value);
  if (!d) return <span className="text-xs text-gray-400">{emptyLabel}</span>;
  const lang = i18n.language;
  let day;
  try { day = new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", year: "numeric" }).format(d); } catch { day = d.toLocaleDateString(); }
  const rel = formatRelative(d, lang);
  const full = formatFriendlyDate(d, lang);
  if (inline) {
    return (
      <time dateTime={d.toISOString()} title={full} className="whitespace-nowrap text-[11px] text-gray-400 tabular-nums">
        {relativeOnly ? rel || day : <>{day}{rel ? ` · ${rel}` : ""}</>}
      </time>
    );
  }
  return (
    <time dateTime={d.toISOString()} title={full} className="block whitespace-nowrap text-start tabular-nums leading-tight">
      <span className="block text-xs font-medium text-gray-700">{day}</span>
      {rel && <span className="mt-0.5 block text-[11px] text-gray-400">{rel}</span>}
    </time>
  );
};

export default DateCell;
