import React from "react";
const Svg = ({ children, className = "h-4 w-4" }) => (
  <svg className={`${className} shrink-0`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
export const EyeIcon = (p) => <Svg {...p}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></Svg>;
export const PencilIcon = (p) => <Svg {...p}><path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /></Svg>;
export const PowerIcon = (p) => <Svg {...p}><path d="M12 2v10" /><path d="M18.4 6.6a9 9 0 1 1-12.77.04" /></Svg>;
export const BinIcon = (p) => <Svg {...p}><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" /></Svg>;
export const ExternalIcon = (p) => <Svg {...p}><path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /></Svg>;
export const DownloadIcon = (p) => <Svg {...p}><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></Svg>;
export const KeyIcon = (p) => <Svg {...p}><circle cx="7.5" cy="15.5" r="4.5" /><path d="m10.7 12.3 9.8-9.8M17 6l3 3M14.5 8.5l2 2" /></Svg>;
export const BanIcon = (p) => <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="m5.6 5.6 12.8 12.8" /></Svg>;
export const CheckCircleIcon = (p) => <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></Svg>;
/** Icon for a row-action key used across catalog pages. */
export const ActionIcon = ({ action }) => {
  if (action === "Details" || action === "View Details") return <EyeIcon />;
  if (action === "Edit") return <PencilIcon />;
  if (action === "Download All Document") return <DownloadIcon />;
  if (action === "Reset Password") return <KeyIcon />;
  if (action === "Suspend User") return <BanIcon />;
  if (action === "Activate User") return <CheckCircleIcon />;
  if (action === "Delete Shop") return <BinIcon />;
  if (action === "Set Active" || action === "Set Inactive") return <PowerIcon />;
  if (action === "Delete") return <BinIcon />;
  if (action === "Open") return <ExternalIcon />;
  return null;
};
