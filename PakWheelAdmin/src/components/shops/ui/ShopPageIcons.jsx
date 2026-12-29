// Inline SVG icons used by the Shops page (no icon library in the project).
import React from "react";

const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
};

export const StoreIcon = ({ className = "h-5 w-5" }) => (
  <svg {...base} className={className}>
    <path d="M3 9l1.5-5h15L21 9" />
    <path d="M3 9a3 3 0 006 0 3 3 0 006 0 3 3 0 006 0" />
    <path d="M5 12v8h14v-8" />
    <path d="M10 20v-5h4v5" />
  </svg>
);

export const CheckCircleIcon = ({ className = "h-5 w-5" }) => (
  <svg {...base} className={className}>
    <circle cx="12" cy="12" r="9" />
    <path d="M8.5 12.5l2.5 2.5 4.5-5" />
  </svg>
);

export const BanIcon = ({ className = "h-5 w-5" }) => (
  <svg {...base} className={className}>
    <circle cx="12" cy="12" r="9" />
    <path d="M5.7 5.7l12.6 12.6" />
  </svg>
);

export const ClockIcon = ({ className = "h-5 w-5" }) => (
  <svg {...base} className={className}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);

export const PlusIcon = ({ className = "h-4 w-4" }) => (
  <svg {...base} strokeWidth={2.2} className={className}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const StarIcon = ({ className = "h-4 w-4" }) => (
  <svg {...base} className={className}>
    <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />
  </svg>
);

export const ChartIcon = ({ className = "h-4 w-4" }) => (
  <svg {...base} className={className}>
    <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
  </svg>
);

export const ChevronIcon = ({ className = "h-4 w-4", direction = "left" }) => (
  <svg {...base} strokeWidth={2} className={`${className} ${direction === "right" ? "-scale-x-100 rtl:scale-x-100" : "rtl:-scale-x-100"}`}>
    <path d="M15 6l-6 6 6 6" />
  </svg>
);

export const EmptyBoxIcon = ({ className = "h-8 w-8" }) => (
  <svg {...base} strokeWidth={1.5} className={className}>
    <path d="M3 8l9-5 9 5-9 5-9-5z" />
    <path d="M3 8v8l9 5 9-5V8" />
    <path d="M12 13v8" />
  </svg>
);

export const ChevronDownIcon = ({ className = "h-4 w-4" }) => (
  <svg {...base} strokeWidth={2} className={className}>
    <path d="M6 9l6 6 6-6" />
  </svg>
);

// Sort indicator: direction "asc" | "desc" | "" (none)
export const SortIcon = ({ className = "h-3.5 w-3.5", direction = "" }) => (
  <svg viewBox="0 0 12 16" fill="currentColor" aria-hidden="true" className={className}>
    <path
      d="M6 1.5l4 5H2z"
      className={direction === "asc" ? "opacity-100" : "opacity-30"}
    />
    <path
      d="M6 14.5l-4-5h8z"
      className={direction === "desc" ? "opacity-100" : "opacity-30"}
    />
  </svg>
);

export const XIcon = ({ className = "h-3.5 w-3.5" }) => (
  <svg {...base} strokeWidth={2.2} className={className}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export const DocumentIcon = ({ className = "h-4 w-4" }) => (
  <svg {...base} className={className}>
    <path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z" />
    <path d="M14 3v5h5M9 13l2 2 4-4" />
  </svg>
);

export const PulseIcon = ({ className = "h-4 w-4" }) => (
  <svg {...base} className={className}>
    <path d="M3 12h4l2-5 4 10 2-5h6" />
  </svg>
);

export const UserIcon = ({ className = "h-4 w-4" }) => (
  <svg {...base} className={className}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21a8 8 0 0116 0" />
  </svg>
);

export const MapPinIcon = ({ className = "h-4 w-4" }) => (
  <svg {...base} className={className}>
    <path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21z" />
    <circle cx="12" cy="9.5" r="2.5" />
  </svg>
);

export const TagIcon = ({ className = "h-4 w-4" }) => (
  <svg {...base} className={className}>
    <path d="M3 12V4a1 1 0 011-1h8l9 9-9 9z" />
    <circle cx="7.5" cy="7.5" r="1.5" />
  </svg>
);

export const CalendarIcon = ({ className = "h-4 w-4" }) => (
  <svg {...base} className={className}>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M3 10h18M8 3v4M16 3v4" />
  </svg>
);

export const CopyIcon = ({ className = "h-3.5 w-3.5" }) => (
  <svg {...base} className={className}>
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15V5a1 1 0 011-1h10" />
  </svg>
);

export const ExternalLinkIcon = ({ className = "h-3.5 w-3.5" }) => (
  <svg {...base} className={`${className} rtl:-scale-x-100`}>
    <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" />
  </svg>
);

export const ImageIcon = ({ className = "h-5 w-5" }) => (
  <svg {...base} className={className}>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <circle cx="9" cy="10" r="2" />
    <path d="M21 16l-5-5-9 9" />
  </svg>
);

export const KeyIcon = ({ className = "h-4 w-4" }) => (
  <svg {...base} className={className}>
    <circle cx="8" cy="15" r="4" />
    <path d="M11 12l9-9M17 6l3 3M15 8l2 2" />
  </svg>
);

export const TrashIcon = ({ className = "h-4 w-4" }) => (
  <svg {...base} className={className}>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
  </svg>
);

export const AlertIcon = ({ className = "h-5 w-5" }) => (
  <svg {...base} className={className}>
    <path d="M12 3l9.5 17h-19z" />
    <path d="M12 10v4M12 17.5v.01" />
  </svg>
);
