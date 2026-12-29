import React from "react";

// Accent styles per card (theme indigo + existing status colors)
const TONES = {
  primary: {
    icon: "bg-gradient-to-br from-[#0E7A43] to-[#0E7A43] text-white shadow-[0_8px_20px_-6px_rgba(79,70,229,0.55)]",
    bar: "from-[#0E7A43] to-[#0E7A43]",
    ring: "border-[#0E7A43] ring-4 ring-[#0E7A43]/15",
    label: "text-[#0E7A43]",
  },
  success: {
    icon: "bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-600/15",
    bar: "from-emerald-400 to-emerald-600",
    ring: "border-emerald-500 ring-4 ring-emerald-500/15",
    label: "text-emerald-700",
  },
  danger: {
    icon: "bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/15",
    bar: "from-red-400 to-red-600",
    ring: "border-red-500 ring-4 ring-red-500/15",
    label: "text-red-700",
  },
  warning: {
    icon: "bg-amber-50 text-amber-600 ring-1 ring-inset ring-amber-600/15",
    bar: "from-amber-400 to-amber-500",
    ring: "border-amber-500 ring-4 ring-amber-500/15",
    label: "text-amber-700",
  },
};

const ShopStatCard = ({
  label,
  value,
  highlight = false,
  active = false,
  onClick,
  ariaLabel,
  icon,
  tone = "primary",
  hint,
}) => {
  const isClickable = typeof onClick === "function";
  const Component = isClickable ? "button" : "div";
  const styles = TONES[tone] || TONES.primary;

  return (
    <Component
      {...(isClickable
        ? {
            type: "button",
            onClick,
            "aria-pressed": active,
            "aria-label": ariaLabel,
          }
        : {})}
      className={`group relative w-full overflow-hidden rounded-2xl border bg-white p-3.5 text-start sm:p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-12px_rgba(16,24,40,0.12)] transition-all duration-200 ${
        active ? styles.ring : "border-gray-200/80"
      } ${
        isClickable
          ? "cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_12px_32px_-12px_rgba(79,70,229,0.25)] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#0E7A43]/30"
          : ""
      }`}
    >
      {/* top accent bar */}
      <span
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${styles.bar} transition-opacity duration-200 ${
          active ? "opacity-100" : "opacity-0 group-hover:opacity-100"
        }`}
      />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            className={`truncate text-[11px] font-semibold uppercase tracking-wide sm:text-xs ${
              highlight || active ? styles.label : "text-gray-500"
            }`}
          >
            {label}
          </p>
          <p className="mt-1.5 text-2xl font-bold sm:mt-2 sm:text-3xl tracking-tight text-gray-900 tabular-nums">
            {value}
          </p>
        </div>
        {icon && (
          <span
            className={`hidden h-11 w-11 shrink-0 min-[400px]:flex items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${styles.icon}`}
          >
            {icon}
          </span>
        )}
      </div>
      {hint && (
        <p className="mt-3 hidden text-xs font-medium text-gray-400 sm:block">
          {hint}
        </p>
      )}
    </Component>
  );
};

export default ShopStatCard;
