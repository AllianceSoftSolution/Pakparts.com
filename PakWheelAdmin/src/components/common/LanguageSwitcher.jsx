import React, { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { changeAdminLanguage } from "@/i18n";
import AnchoredMenu, { MenuItem } from "@/components/common/AnchoredMenu";

const GlobeIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.7" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 3a15.3 15.3 0 0 1 4 9 15.3 15.3 0 0 1-4 9 15.3 15.3 0 0 1-4-9 15.3 15.3 0 0 1 4-9z" />
    <path d="M3 12h18" />
  </svg>
);
const Check = () => (
  <svg className="h-4 w-4 shrink-0 text-[#0E7A43]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true"><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const Chevron = () => (
  <svg className="h-3.5 w-3.5 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

const LANGS = [
  { code: "en", label: "English", short: "EN", badge: "EN" },
  { code: "ar", label: "العربية", short: "ع", badge: "ع" },
];

/** Language dropdown (portal), switches i18n + document dir via changeAdminLanguage. */
export default function LanguageSwitcher({ className = "", compact = false }) {
  const { i18n, t } = useTranslation();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  const current = LANGS.find((l) => i18n.language?.startsWith(l.code)) || LANGS[0];

  return (
    <>
      <button
        ref={ref}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t("header.language")}
        className={`inline-flex h-10 items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-sm font-semibold text-gray-700 shadow-sm transition hover:border-[#B7E1C8] hover:bg-[#EAF6EF] hover:text-[#0E7A43] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#0E7A43]/20 ${className}`}
      >
        <GlobeIcon />
        <span className={compact ? "sr-only sm:not-sr-only" : ""}>{current.short}</span>
        <Chevron />
      </button>
      <AnchoredMenu open={open} anchorRef={ref} onClose={close} width={210} label={t("header.language")}>
        <div className="border-b border-gray-100 bg-[#F5F8F6] px-4 py-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">{t("header.language")}</p>
        </div>
        <div className="py-1.5">
          {LANGS.map((l) => (
            <MenuItem
              key={l.code}
              active={l.code === current.code}
              icon={<span className="flex h-6 w-6 items-center justify-center rounded-lg bg-gray-100 text-[11px] font-bold text-gray-700">{l.badge}</span>}
              trailing={l.code === current.code ? <Check /> : null}
              onClick={() => { close(); if (l.code !== current.code) changeAdminLanguage(l.code); }}
            >
              <span lang={l.code}>{l.label}</span>
            </MenuItem>
          ))}
        </div>
      </AnchoredMenu>
    </>
  );
}
