import { useTranslation } from "react-i18next";

export const useFmt = () => {
  const { i18n } = useTranslation();
  const lang = i18n.language?.startsWith("ar") ? "ar" : "en";
  const nf = new Intl.NumberFormat(lang === "ar" ? "ar-EG" : "en-US");
  return {
    lang,
    rtl: lang === "ar",
    num: (v) => (v === null || v === undefined ? "–" : nf.format(v)),
    dec: (v) => new Intl.NumberFormat(lang === "ar" ? "ar-EG" : "en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(v || 0),
    pct: (v) => new Intl.NumberFormat(lang === "ar" ? "ar-EG" : "en-US", { maximumFractionDigits: 1, signDisplay: "always" }).format(v) + "%",
  };
};

