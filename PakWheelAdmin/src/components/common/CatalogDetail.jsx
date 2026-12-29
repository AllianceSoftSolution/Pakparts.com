// Detail-popup building blocks (Brand detail look): hero with blurred
// backdrop + uncropped image, stat tiles, label/value rows.
import React from "react";
import { ActiveBadge } from "@/components/common/CatalogKit";
import { SkeletonBlock } from "@/components/shops/ui/ModalKit";

export const DetailHero = ({ image, name, subtitle, fallback, icon, status, activeLabel, inactiveLabel, badge }) => (
  <section className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
    <div className="relative flex h-40 items-center justify-center overflow-hidden bg-gradient-to-br from-[#18241D] to-[#0D1210] sm:h-52">
      {image ? (
        <>
          <img src={image} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-70 blur-xl brightness-50" />
          <img src={image} alt={name} className="relative h-full w-full object-contain p-4" />
        </>
      ) : (
        <span className="flex h-24 w-24 items-center justify-center rounded-3xl bg-white/10 text-4xl font-bold text-white [&>svg]:h-10 [&>svg]:w-10">
          {icon || fallback || String(name || "?").charAt(0).toUpperCase()}
        </span>
      )}
    </div>
    <div className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="min-w-0">
        <h3 className="break-words text-xl font-bold tracking-tight text-gray-900">{name}</h3>
        {subtitle && <p className="mt-0.5 break-words text-sm text-[#0E7A43]">{subtitle}</p>}
      </div>
      <span className="self-start sm:self-auto">
        {badge || (status !== undefined && <ActiveBadge active={status !== "inactive"} activeLabel={activeLabel} inactiveLabel={inactiveLabel} />)}
      </span>
    </div>
  </section>
);

export const StatTiles = ({ items }) => (
  <div className={`grid gap-3 ${items.length > 2 ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-2"}`}>
    {items.map((c) => (
      <div key={c.key} className="min-w-0 rounded-2xl border border-gray-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">{c.label}</p>
        <div className="mt-1 min-h-8 break-words">
          {c.loading ? <SkeletonBlock className="h-7 w-12" /> : <span className={`${c.small ? "text-sm font-semibold" : "text-2xl font-bold"} text-gray-900 tabular-nums`}>{c.value ?? "–"}</span>}
        </div>
      </div>
    ))}
  </div>
);

export const InfoGrid = ({ rows }) => (
  <dl className="grid gap-4 sm:grid-cols-2">
    {rows.filter(Boolean).map((r) => (
      <div key={r.label} className={`min-w-0 ${r.wide ? "sm:col-span-2" : ""}`}>
        <dt className="text-xs font-medium text-gray-500">{r.label}</dt>
        <dd className="mt-1 break-words text-sm font-semibold text-gray-900">{r.value ?? "-"}</dd>
      </div>
    ))}
  </dl>
);
