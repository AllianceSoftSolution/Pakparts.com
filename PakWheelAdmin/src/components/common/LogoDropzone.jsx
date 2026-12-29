// Single-image dropzone in the same visual language as the Shop DocumentDropzone:
// drag & drop / click / keyboard, uncropped (contain) preview on a blurred
// backdrop, file name + size, replace / remove, upload spinner, error text.
import React, { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ImageIcon, TrashIcon } from "@/components/shops/ui/ShopPageIcons";
import { MAX_DOC_FILE_BYTES, formatBytes } from "@/components/shops/ui/docUtils";

const UploadCloudIcon = ({ className = "h-6 w-6" }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.9A5 5 0 1115.9 6h.1a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
  </svg>
);

const LogoDropzone = ({
  id = "logo-dropzone",
  label,
  required = false,
  previewUrl = "",
  file = null, // newly picked File (null when showing the existing logo)
  onSelect, // (File) => void
  onRemove, // optional; omitted => no remove button
  error = "",
  uploading = false,
  disabled = false,
  maxBytes = MAX_DOC_FILE_BYTES,
  variant = "logo", // "logo" | "image" (generic wording for models / years)
  compact = false, // smaller preview + dropzone, for multi-row forms
}) => {
  const { t } = useTranslation();
  const w = (k) => t(variant === "image" ? `catalog.image_${k}` : `brands.logo_${k}`);
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const [localError, setLocalError] = useState("");
  const shownError = localError || error;
  const errId = `${id}-error`;

  const pick = (list) => {
    if (disabled) return;
    const f = list?.[0];
    if (!f) return;
    if (!/^image\//.test(f.type)) return setLocalError(t("brands.logo_invalid_type"));
    if (f.size > maxBytes) return setLocalError(t("brands.logo_too_large", { max: formatBytes(maxBytes) }));
    setLocalError("");
    onSelect?.(f);
  };
  const openPicker = () => !disabled && inputRef.current?.click();
  const hasImage = Boolean(previewUrl);

  return (
    <div data-field={id}>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span id={`${id}-label`} className={`${compact ? "text-xs text-gray-700" : "text-sm text-gray-900"} font-medium`}>
          {label} {required && <span className="text-red-500">*</span>}
        </span>
        {hasImage && (
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${file ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-600"}`}>
            {file ? w("new") : w("current")}
          </span>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          pick(e.target.files);
          e.target.value = "";
        }}
      />

      {hasImage ? (
        <div className={`overflow-hidden rounded-2xl border bg-white ${shownError ? "border-red-300" : "border-gray-200"}`}>
          <div className={`relative flex ${compact ? "h-28" : "h-44 sm:h-52"} items-center justify-center overflow-hidden bg-gray-900/90`}>
            <img src={previewUrl} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-xl brightness-75" />
            <img src={previewUrl} alt={label} className="relative h-full w-full object-contain p-3" />
            {uploading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gray-900/50 text-white" role="status">
                <span className="h-7 w-7 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                <span className="text-xs font-semibold">{t("brands.logo_uploading")}</span>
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3 px-3 py-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAF6EF] text-[#0E7A43]">
              <ImageIcon className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-gray-900" title={file?.name}>
                {file ? file.name : w("current")}
              </p>
              <p className="text-[11px] text-gray-500">{file ? formatBytes(file.size) : w("keep_hint")}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={openPicker}
                disabled={disabled}
                className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 transition hover:border-[#B7E1C8] hover:bg-[#EAF6EF] hover:text-[#0E7A43] disabled:opacity-50"
              >
                {t("brands.logo_replace")}
              </button>
              {onRemove && (
                <button
                  type="button"
                  onClick={() => {
                    setLocalError("");
                    onRemove();
                  }}
                  disabled={disabled}
                  aria-label={t("brands.logo_remove")}
                  title={t("brands.logo_remove")}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-labelledby={`${id}-label`}
          aria-describedby={shownError ? errId : `${id}-hint`}
          aria-invalid={!!shownError}
          aria-disabled={disabled}
          onClick={openPicker}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              openPicker();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            pick(e.dataTransfer.files);
          }}
          className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 ${compact ? "py-4" : "py-7"} text-center transition focus:outline-none focus-visible:ring-4 focus-visible:ring-[#0E7A43]/20 ${
            dragOver
              ? "border-[#0E7A43] bg-[#EAF6EF]"
              : shownError
              ? "border-red-300 bg-red-50/40 hover:bg-red-50"
              : "border-gray-200 bg-[#F5F8F6] hover:border-[#B7E1C8] hover:bg-[#EAF6EF]"
          } ${disabled ? "pointer-events-none opacity-60" : ""}`}
        >
          <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${dragOver ? "bg-[#0E7A43] text-white" : "bg-white text-[#0E7A43] shadow-sm"}`}>
            <UploadCloudIcon />
          </span>
          <p className="text-sm font-semibold text-gray-900">
            {w("drop_title")}
          </p>
          <p id={`${id}-hint`} className="text-xs text-gray-500">
            {t("brands.logo_hint", { max: formatBytes(maxBytes) })}
          </p>
        </div>
      )}

      {shownError && (
        <p id={errId} role="alert" className="mt-1 text-xs text-red-600">
          {shownError}
        </p>
      )}
    </div>
  );
};

export default LogoDropzone;
