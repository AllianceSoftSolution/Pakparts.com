import React, { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { DocumentIcon, ImageIcon, TrashIcon, ExternalLinkIcon } from "./ShopPageIcons";
import { MAX_FILES_PER_DOC, MAX_DOC_FILE_BYTES, formatBytes, makeNewItem, validateDocFile } from "./docUtils";

const UploadCloudIcon = ({ className = "h-6 w-6" }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.9A5 5 0 1115.9 6h.1a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
  </svg>
);

/**
 * Drag-and-drop upload zone for one document category with multiple files.
 * items: [{ key, kind: "existing" | "new", url?, file?, name, size?, isPdf, previewUrl }]
 */
const DocumentDropzone = ({
  category,
  items = [],
  onChange,
  required = false,
  error = "",
  disabled = false,
  uploadingKeys = [],
  showMessage,
}) => {
  const { t } = useTranslation();
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const remaining = MAX_FILES_PER_DOC - items.length;
  const label = t(category.labelKey);

  const addFiles = (fileList) => {
    if (disabled) return;
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const accepted = [];
    const rejected = [];
    for (const file of files) {
      const errKey = validateDocFile(file, category);
      if (errKey) rejected.push(`${file.name}: ${t(errKey, { max: formatBytes(MAX_DOC_FILE_BYTES) })}`);
      else accepted.push(file);
    }
    if (accepted.length > remaining) {
      rejected.push(t("users.doc_error_max", { max: MAX_FILES_PER_DOC }));
      accepted.splice(Math.max(remaining, 0));
    }
    if (rejected.length) showMessage?.(rejected.join(" • "), "error");
    if (accepted.length) onChange([...items, ...accepted.map(makeNewItem)]);
  };

  const removeItem = (key) => {
    const item = items.find((it) => it.key === key);
    if (item?.kind === "new" && item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    onChange(items.filter((it) => it.key !== key));
  };

  const openPicker = () => !disabled && remaining > 0 && inputRef.current?.click();

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-gray-900">
          {label} {required && <span className="text-red-500">*</span>}
        </span>
        <span className="text-[11px] font-medium text-gray-400">
          {items.length}/{MAX_FILES_PER_DOC}
        </span>
      </div>

      {/* Drop zone */}
      <div
        role="button"
        tabIndex={disabled || remaining <= 0 ? -1 : 0}
        aria-disabled={disabled || remaining <= 0}
        onClick={openPicker}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openPicker();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled && remaining > 0) setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          addFiles(e.dataTransfer?.files);
        }}
        className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed px-4 py-5 text-center transition focus:outline-none focus-visible:ring-4 focus-visible:ring-[#0E7A43]/20 ${
          disabled || remaining <= 0
            ? "cursor-not-allowed border-gray-200 bg-gray-50/60 opacity-70"
            : dragOver
              ? "cursor-copy border-[#0E7A43] bg-[#EAF6EF]"
              : error
                ? "cursor-pointer border-red-300 bg-red-50/40 hover:border-red-400"
                : "cursor-pointer border-gray-200 bg-white hover:border-[#86EFAC] hover:bg-[#EAF6EF]/60"
        }`}
      >
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${dragOver ? "bg-white text-[#0E7A43]" : "bg-[#EAF6EF] text-[#0E7A43]"}`}>
          {category.acceptsPdf ? <UploadCloudIcon className="h-5 w-5" /> : <ImageIcon className="h-5 w-5" />}
        </span>
        <p className="text-sm text-gray-700">
          {remaining > 0 ? (
            <>
              <span className="font-semibold text-[#0E7A43]">{t("users.doc_click_to_upload")}</span>{" "}
              {t("users.doc_or_drag")}
            </>
          ) : (
            t("users.doc_limit_reached", { max: MAX_FILES_PER_DOC })
          )}
        </p>
        <p className="text-[11px] text-gray-400">
          {t(category.acceptsPdf ? "users.doc_hint_pdf_images" : "users.doc_hint_images", {
            size: formatBytes(MAX_DOC_FILE_BYTES),
            max: MAX_FILES_PER_DOC,
          })}
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={category.accept}
          className="hidden"
          disabled={disabled}
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}

      {/* Files */}
      {items.length > 0 && (
        <ul className="mt-2 space-y-2">
          {items.map((item) => {
            const uploading = uploadingKeys.includes(item.key);
            return (
              <li
                key={item.key}
                className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-2 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
              >
                <span className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-100 bg-[#F5F8F6]">
                  {item.previewUrl ? (
                    <img src={item.previewUrl} alt="" className="h-full w-full object-cover" />
                  ) : item.isPdf ? (
                    <span className="flex flex-col items-center text-red-500">
                      <DocumentIcon className="h-5 w-5" />
                      <span className="text-[8px] font-bold leading-none">PDF</span>
                    </span>
                  ) : (
                    <DocumentIcon className="h-5 w-5 text-gray-400" />
                  )}
                  {uploading && (
                    <span className="absolute inset-0 flex items-center justify-center bg-white/70">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#B7E1C8] border-t-[#0E7A43]" />
                    </span>
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-gray-900" title={item.name}>
                    {item.name}
                  </p>
                  <p className="text-[11px] text-gray-500">
                    {uploading
                      ? t("users.doc_uploading")
                      : item.kind === "existing"
                        ? t("users.doc_saved")
                        : [formatBytes(item.size), t("users.doc_ready")].filter(Boolean).join(" · ")}
                  </p>
                </div>
                {item.kind === "existing" && item.url && (
                  <a
                    href={item.href || item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-[#EAF6EF] hover:text-[#0E7A43]"
                    aria-label={t("users.doc_open")}
                    title={t("users.doc_open")}
                  >
                    <ExternalLinkIcon className="h-4 w-4" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => removeItem(item.key)}
                  disabled={disabled || uploading}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label={t("users.doc_remove", { name: item.name })}
                  title={t("users.doc_remove", { name: item.name })}
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default DocumentDropzone;
