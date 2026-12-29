// src/components/dashboard/StatCard.jsx

import React from "react";

// Icon mapping for different stat types
const STAT_ICONS = {
  users: (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="9" cy="7" r="4" strokeWidth="1.5" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  shops: (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points="9,22 9,12 15,12 15,22" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  merchants: (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="12" cy="7" r="4" strokeWidth="1.5" />
    </svg>
  ),
  active: (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" strokeWidth="1.5" strokeLinecap="round" />
      <polyline points="22,4 12,14.01 9,11.01" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  inactive: (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <circle cx="12" cy="12" r="10" strokeWidth="1.5" />
      <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  new: (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <line x1="12" y1="5" x2="12" y2="19" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="5" y1="12" x2="19" y2="12" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  pending: (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <circle cx="12" cy="12" r="10" strokeWidth="1.5" />
      <polyline points="12,6 12,12 16,14" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  suspended: (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <circle cx="12" cy="12" r="10" strokeWidth="1.5" />
      <line x1="15" y1="9" x2="9" y2="15" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="9" y1="9" x2="15" y2="15" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
};

// Color schemes for different stat types
const COLOR_SCHEMES = {
  default: {
    bg: "bg-white",
    border: "border-gray-200",
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-600",
    titleColor: "text-emerald-600",
    valueColor: "text-gray-900",
  },
  success: {
    bg: "bg-white",
    border: "border-gray-200",
    iconBg: "bg-green-50",
    iconColor: "text-green-600",
    titleColor: "text-green-600",
    valueColor: "text-gray-900",
  },
  warning: {
    bg: "bg-white",
    border: "border-gray-200",
    iconBg: "bg-amber-50",
    iconColor: "text-amber-600",
    titleColor: "text-amber-600",
    valueColor: "text-gray-900",
  },
  danger: {
    bg: "bg-white",
    border: "border-gray-200",
    iconBg: "bg-red-50",
    iconColor: "text-red-600",
    titleColor: "text-red-600",
    valueColor: "text-gray-900",
  },
  info: {
    bg: "bg-white",
    border: "border-gray-200",
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-600",
    titleColor: "text-emerald-600",
    valueColor: "text-gray-900",
  },
};

const StatCard = ({
  title,
  value,
  note,
  icon = "users",
  colorScheme = "default",
  trend = null, // { value: 12, direction: "up" | "down" }
  loading = false,
}) => {
  const colors = COLOR_SCHEMES[colorScheme] || COLOR_SCHEMES.default;
  const IconComponent = STAT_ICONS[icon] || STAT_ICONS.users;

  // Format large numbers
  const formatValue = (val) => {
    if (typeof val !== "number") return val;
    if (val >= 1000000) return `${(val / 1000000).toFixed(1)}M`;
    if (val >= 1000) return `${(val / 1000).toFixed(1)}K`;
    return val.toLocaleString();
  };

  if (loading) {
    return (
      <div className={`flex flex-col justify-between rounded-3xl border ${colors.border} ${colors.bg} px-6 py-5 shadow-sm animate-pulse`}>
        <div className="flex items-start justify-between">
          <div className="h-4 w-24 rounded bg-gray-200" />
          <div className="h-10 w-10 rounded-xl bg-gray-200" />
        </div>
        <div className="mt-4 h-8 w-20 rounded bg-gray-200" />
      </div>
    );
  }

  return (
    <div
      className={`
        group relative flex flex-col justify-between overflow-hidden rounded-3xl border 
        ${colors.border} ${colors.bg} px-6 py-5 shadow-sm transition-all duration-300
        hover:shadow-md hover:border-emerald-200
      `}
    >
      {/* Background decoration */}
      <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-emerald-50 to-transparent opacity-50" />

      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <span className={`text-xs font-semibold ${colors.titleColor}`}>
            {title}
          </span>
          {note && (
            <span className="text-[10px] font-medium text-gray-400">
              {note}
            </span>
          )}
        </div>

        {/* Icon */}
        <div className={`rounded-xl ${colors.iconBg} p-2.5 ${colors.iconColor}`}>
          {IconComponent}
        </div>
      </div>

      {/* Value */}
      <div className="mt-4 flex items-end justify-between">
        <p className={`text-2xl font-bold tracking-tight ${colors.valueColor}`}>
          {formatValue(value)}
        </p>

        {/* Trend indicator */}
        {trend && (
          <div
            className={`flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium ${
              trend.direction === "up"
                ? "bg-green-50 text-green-600"
                : "bg-red-50 text-red-600"
            }`}
          >
            {trend.direction === "up" ? (
              <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M18 15l-6-6-6 6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : (
              <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M6 9l6 6 6-6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
            {trend.value}%
          </div>
        )}
      </div>
    </div>
  );
};

export default StatCard;