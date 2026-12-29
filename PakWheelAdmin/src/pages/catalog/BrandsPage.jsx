// src/BrandsPage.jsx
import DateCell from "@/components/common/DateCell";
import { tr } from "@/i18n/tr";
import React, { useEffect, useState } from "react";
import FieldIconWrap from "@/components/common/FieldIconWrap";
import LogoDropzone from "@/components/common/LogoDropzone";
import StatusToggle from "@/components/common/StatusToggle";
import { CarFieldIcon, TextFieldIcon } from "@/components/common/FieldIcons";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ModalShell, SectionCard, FriendlyDate, SkeletonBlock } from "@/components/shops/ui/ModalKit";
import { PlusIcon, TagIcon, CalendarIcon, MapPinIcon, TrashIcon, PulseIcon } from "@/components/shops/ui/ShopPageIcons";
import { getToken, API_BASE_URL, apiGet, apiPost, apiPatch, apiDelete, uploadFile } from "@/services/api";
import Loader from "@/components/common/Loader";
import { CatalogHeader, CatalogToolbar, CatalogFilter, CatalogPagination, CatalogToast, ActiveBadge, Avatar } from "@/components/common/CatalogKit";
import { EmptyBoxIcon } from "@/components/shops/ui/ShopPageIcons";
import { useListSort, applySortParams } from "@/components/common/catalogSort";

/* ===== Helpers ===== */


/**
 * Resolve image URL - handles Cloudinary URLs and relative paths
 */
const resolveImageUrl = (apiBaseUrl, url) => {
  if (!url) return "";
  if (typeof url !== "string") return "";
  
  // Already a full URL (Cloudinary, etc.)
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }
  
  // Relative path - prepend API base
  return `${apiBaseUrl}${url.startsWith("/") ? "" : "/"}${url}`;
};

/**
 * Universal file upload helper
 * Returns Cloudinary URL or throws error
 */

/* ===== Add Brand Modal ===== */

const AddBrandModal = ({ open, onClose, onCreated, showMessage, apiBaseUrl }) => {
  const { t } = useTranslation();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      name: "",
      description: "",
      status: "active",
    },
  });

  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [logoError, setLogoError] = useState("");

  // Reset form when modal opens
  useEffect(() => {
    if (open) {
      reset();
      setLogoFile(null);
      setLogoPreview("");
      setLogoError("");
    }
  }, [open, reset]);

  // Create preview when file selected
  useEffect(() => {
    if (!logoFile) {
      setLogoPreview("");
      return;
    }
    const objectUrl = URL.createObjectURL(logoFile);
    setLogoPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [logoFile]);

  if (!open) return null;

  const onSubmit = async (values) => {
    try {
      setLogoError("");

      if (!logoFile) {
        setLogoError(t('brands.logo_required'));
        return;
      }

      // 1) Upload logo to Cloudinary
      showMessage(tr("ui.uploading_logo"), "info");
      const imageUrl = await uploadFile(logoFile);

      if (!imageUrl) {
        throw new Error("Failed to get image URL after upload.");
      }

      // 2) Create brand
      if (!getToken()) {
        window.location.href = "/";
        return;
      }

      await apiPost("/api/admin/brands", {
          name: values.name.trim(),
          description: values.description?.trim() || "",
          image: imageUrl,
          status: values.status,
        });

      showMessage(tr("ui.brand_created"), "success");
      onCreated();
    } catch (err) {
      console.error(err);
      showMessage(err.message || tr("ui.err_create_brand"), "error");
    }
  };

  const handleClose = () => {
    if (isSubmitting) return;
    onClose();
  };

  return (
    <ModalShell
      open
      onClose={handleClose}
      title={t('brands.modal_add_title')}
      icon={<PlusIcon className="h-4 w-4" />}
      maxWidth="max-w-xl"
      closeDisabled={!!(isSubmitting)}
      overlay={isSubmitting && <Loader overlay />}
      hideDefaultClose
      noFooter
      bodyClassName="bg-white !pb-0"
    >
          <form className="flex min-h-full flex-col gap-5" onSubmit={handleSubmit(onSubmit)}>
            {/* Name */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-900">
                Brand Name <span className="text-red-500">*</span>
              </label>
              <FieldIconWrap icon={<CarFieldIcon />} error={!!(errors.name)}><input
                type="text"
                placeholder={tr("ui.enter_brand_name")}
                maxLength={100}
                {...register("name", {
                  required: tr("ui.brand_name_required"),
                  maxLength: {
                    value: 100,
                    message: tr("ui.brand_name_max"),
                  },
                })}
                className={`w-full rounded-2xl border px-4 ps-10 py-2.5 text-sm bg-white focus:outline-none focus:ring-1 ${
                  errors.name
                    ? "border-red-400 focus:border-red-500 focus:ring-red-500"
                    : "border-gray-200 focus:border-[#0E7A43] focus:ring-[#0E7A43]"
                }`}
              /></FieldIconWrap>
              {errors.name && (
                <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>
              )}
            </div>

            {/* Description */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-900">
                Description
              </label>
              <FieldIconWrap icon={<TextFieldIcon />} error={!!(false)} multiline><textarea
                rows={3}
                placeholder={t('brands.description_placeholder')}
                maxLength={500}
                {...register("description", {
                  maxLength: {
                    value: 500,
                    message: t('brands.description_max'),
                  },
                })}
                className="w-full rounded-2xl border border-gray-200 px-4 ps-10 py-2.5 text-sm bg-white resize-none focus:outline-none focus:ring-1 focus:border-[#0E7A43] focus:ring-[#0E7A43]"
              /></FieldIconWrap>
              {errors.description && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.description.message}
                </p>
              )}
            </div>

            <LogoDropzone
              id="add-brand-logo"
              label={t('brands.logo_label')}
              required
              file={logoFile}
              previewUrl={logoPreview}
              onSelect={(f) => { setLogoFile(f); setLogoError(""); }}
              onRemove={() => setLogoFile(null)}
              error={logoError}
              uploading={isSubmitting && !!logoFile}
              disabled={isSubmitting}
            />

            <StatusToggle
              label={t('brands.status_label')}
              registerProps={register("status")}
              disabled={isSubmitting}
              options={[
                { value: "active", tone: "success", label: t('brands.status_active'), description: t('brands.status_active_desc') },
                { value: "inactive", tone: "muted", label: t('brands.status_inactive'), description: t('brands.status_inactive_desc') },
              ]}
            />

            {/* Actions */}
            <div className="sticky bottom-0 z-[2] -mx-3 mt-auto flex flex-wrap items-center justify-end gap-2 border-t border-gray-200 bg-white px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6 [&>button]:flex-1 sm:[&>button]:flex-none">
              <button
                type="button"
                onClick={handleClose}
                disabled={isSubmitting}
                className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60"
              >
                {t('brands.cancel')}
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className={`rounded-xl px-5 py-2 text-sm font-semibold text-white shadow-sm ${
                  isSubmitting
                    ? "bg-gray-500 cursor-not-allowed"
                    : "bg-black hover:bg-gray-900"
                }`}
              >
                {isSubmitting ? t('brands.saving') : t('brands.button')}
              </button>
            </div>
          </form>
    </ModalShell>
  );
};

/* ===== Edit Brand Modal ===== */

const EditBrandModal = ({ open, brand, onClose, onUpdated, showMessage, apiBaseUrl }) => {
  const { t } = useTranslation();
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      name: "",
      description: "",
      status: "active",
    },
  });

  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [existingImage, setExistingImage] = useState("");

  // Populate form when brand changes
  useEffect(() => {
    if (open && brand) {
      setValue("name", brand.name || "");
      setValue("description", brand.description || "");
      setValue("status", brand.status || "active");
      setExistingImage(brand.image || "");
      setLogoFile(null);
      setLogoPreview("");
    }
  }, [open, brand, setValue]);

  // Create preview when file selected
  useEffect(() => {
    if (!logoFile) {
      setLogoPreview("");
      return;
    }
    const objectUrl = URL.createObjectURL(logoFile);
    setLogoPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [logoFile]);

  if (!open || !brand) return null;

  const onSubmit = async (values) => {
    try {
      let imageUrl = existingImage;

      // Upload new logo if selected
      if (logoFile) {
        showMessage(tr("ui.uploading_new_logo"), "info");
        imageUrl = await uploadFile(logoFile);
      }

      if (!getToken()) {
        window.location.href = "/";
        return;
      }

      await apiPatch(`/api/admin/brands/${brand._id || brand.id}`, {
          name: values.name.trim(),
          description: values.description?.trim() || "",
          image: imageUrl,
          status: values.status,
        });

      showMessage(tr("ui.brand_updated"), "success");
      onUpdated();
    } catch (err) {
      console.error(err);
      showMessage(err.message || tr("ui.err_update_brand"), "error");
    }
  };

  const handleClose = () => {
    if (isSubmitting) return;
    onClose();
  };

  const displayImage = logoPreview || resolveImageUrl(apiBaseUrl, existingImage);

  return (
    <ModalShell
      open
      onClose={handleClose}
      title={t('brands.modal_edit_title')}
      icon={<TagIcon className="h-4 w-4" />}
      maxWidth="max-w-xl"
      closeDisabled={!!(isSubmitting)}
      overlay={isSubmitting && <Loader overlay />}
      hideDefaultClose
      noFooter
      bodyClassName="bg-white !pb-0"
    >
          <form className="flex min-h-full flex-col gap-5" onSubmit={handleSubmit(onSubmit)}>
            {/* Name */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-900">
                Brand Name <span className="text-red-500">*</span>
              </label>
              <FieldIconWrap icon={<CarFieldIcon />} error={!!(errors.name)}><input
                type="text"
                placeholder={t('brands.name_placeholder')}
                maxLength={100}
                {...register("name", {
                  required: t('brands.name_required'),
                  maxLength: {
                    value: 100,
                    message: t('brands.name_max'),
                  },
                })}
                className={`w-full rounded-2xl border px-4 ps-10 py-2.5 text-sm bg-white focus:outline-none focus:ring-1 ${
                  errors.name
                    ? "border-red-400 focus:border-red-500 focus:ring-red-500"
                    : "border-gray-200 focus:border-[#0E7A43] focus:ring-[#0E7A43]"
                }`}
              /></FieldIconWrap>
              {errors.name && (
                <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>
              )}
            </div>

            {/* Description */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-900">
                {t('brands.description_label')}
              </label>
              <FieldIconWrap icon={<TextFieldIcon />} error={!!(false)} multiline><textarea
                rows={3}
                placeholder={t('brands.description_placeholder')}
                maxLength={500}
                {...register("description", {
                  maxLength: {
                    value: 500,
                    message: t('brands.description_max'),
                  },
                })}
                className="w-full rounded-2xl border border-gray-200 px-4 ps-10 py-2.5 text-sm bg-white resize-none focus:outline-none focus:ring-1 focus:border-[#0E7A43] focus:ring-[#0E7A43]"
              /></FieldIconWrap>
            </div>

            <LogoDropzone
              id="edit-brand-logo"
              label={t('brands.logo_label')}
              file={logoFile}
              previewUrl={displayImage}
              onSelect={(f) => setLogoFile(f)}
              onRemove={logoFile ? () => setLogoFile(null) : undefined}
              uploading={isSubmitting && !!logoFile}
              disabled={isSubmitting}
            />

            <StatusToggle
              label={t('brands.status_label')}
              registerProps={register("status")}
              disabled={isSubmitting}
              options={[
                { value: "active", tone: "success", label: t('brands.status_active'), description: t('brands.status_active_desc') },
                { value: "inactive", tone: "muted", label: t('brands.status_inactive'), description: t('brands.status_inactive_desc') },
              ]}
            />

            {/* Actions */}
            <div className="sticky bottom-0 z-[2] -mx-3 mt-auto flex flex-wrap items-center justify-end gap-2 border-t border-gray-200 bg-white px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6 [&>button]:flex-1 sm:[&>button]:flex-none">
              <button
                type="button"
                onClick={handleClose}
                disabled={isSubmitting}
                className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60"
              >
                {t('brands.cancel')}
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className={`rounded-xl px-5 py-2 text-sm font-semibold text-white shadow-sm ${
                  isSubmitting
                    ? "bg-gray-500 cursor-not-allowed"
                    : "bg-black hover:bg-gray-900"
                }`}
              >
                {isSubmitting ? t('brands.saving') : t('brands.update_button')}
              </button>
            </div>
          </form>
    </ModalShell>
  );
};

/* ===== Brand Details Modal (ViewShopModal style) ===== */

const BrandDetailsModal = ({ open, brand, onClose, onEdit, apiBaseUrl }) => {
  const { t } = useTranslation();
  const brandId = brand ? String(brand._id || brand.id || "") : "";
  // Read-only counts from the existing list endpoints (meta.total, limit=1)
  const [counts, setCounts] = useState({ id: "", models: null, years: null });

  useEffect(() => {
    if (!open || !brandId) return undefined;
    const controller = new AbortController();
    const total = (path) =>
      apiGet(`${path}?${new URLSearchParams({ brand: brandId, page: "1", limit: "1" })}`, { signal: controller.signal })
        .then((d) => (typeof d?.meta?.total === "number" ? d.meta.total : null))
        .catch(() => null);
    Promise.all([total("/api/admin/models"), total("/api/admin/years")]).then(([models, years]) => {
      if (!controller.signal.aborted) setCounts({ id: brandId, models, years });
    });
    return () => controller.abort();
  }, [open, brandId]);

  if (!open || !brand) return null;

  const imageUrl = resolveImageUrl(apiBaseUrl, brand.image);
  const isActive = brand.status !== "inactive";
  const loadedCounts = counts.id === brandId;
  const countValue = (v) =>
    !loadedCounts ? <SkeletonBlock className="h-7 w-10" /> : <span className="text-2xl font-bold text-gray-900 tabular-nums">{v ?? "–"}</span>;

  return (
    <ModalShell
      open
      onClose={onClose}
      title={t('brands.modal_details_title')}
      subtitle={brand.name}
      icon={<TagIcon className="h-4 w-4" />}
      maxWidth="max-w-2xl"
      labelId="brand-details-title"
      footer={
        onEdit && (
          <button
            type="button"
            onClick={() => onEdit(brand)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-2 text-sm font-semibold text-gray-800 shadow-sm transition hover:border-[#B7E1C8] hover:bg-[#EAF6EF] hover:text-[#0E7A43]"
          >
            {t('brands.menu_edit')}
          </button>
        )
      }
    >
      <div className="space-y-4">
        {/* Hero */}
        <section className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <div className="relative flex h-44 items-center justify-center overflow-hidden bg-gradient-to-br from-[#18241D] to-[#0D1210] sm:h-56">
            {imageUrl ? (
              <>
                <img src={imageUrl} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-70 blur-xl brightness-50" />
                <img src={imageUrl} alt={brand.name} className="relative h-full w-full object-contain p-4" />
              </>
            ) : (
              <span className="flex h-24 w-24 items-center justify-center rounded-3xl bg-white/10 text-4xl font-bold text-white">
                {brand.name?.charAt(0)?.toUpperCase() || "B"}
              </span>
            )}
          </div>
          <div className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="min-w-0">
              <h3 className="break-words text-xl font-bold tracking-tight text-gray-900">{brand.name}</h3>
              {brand.slug && <p className="mt-0.5 truncate text-xs text-gray-500">/{brand.slug}</p>}
            </div>
            <span className="self-start sm:self-auto">
              <ActiveBadge active={isActive} activeLabel={t('brands.status_active')} inactiveLabel={t('brands.status_inactive')} />
            </span>
          </div>
        </section>

        {/* Counts */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { key: "models", label: t('brands.models_count'), value: counts.models },
            { key: "years", label: t('brands.years_count'), value: counts.years },
          ].map((c) => (
            <div key={c.key} className="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">{c.label}</p>
              <div className="mt-1 h-8">{countValue(c.value)}</div>
            </div>
          ))}
        </div>

        <SectionCard icon={<TagIcon className="h-4 w-4" />} title={t('brands.description_label')}>
          <p className={`whitespace-pre-line break-words text-sm leading-relaxed ${brand.description ? "text-gray-700" : "text-gray-400"}`}>
            {brand.description || t('brands.no_description')}
          </p>
        </SectionCard>

        <SectionCard icon={<CalendarIcon className="h-4 w-4" />} title={t('brands.details_section')}>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-gray-500">{t('brands.created_at')}</dt>
              <dd className="mt-1"><FriendlyDate value={brand.createdAt} /></dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-gray-500">{t('brands.updated_at')}</dt>
              <dd className="mt-1"><FriendlyDate value={brand.updatedAt} /></dd>
            </div>
            {brand.createdBy && (
              <div className="sm:col-span-2">
                <dt className="text-xs font-medium text-gray-500">{t('brands.created_by')}</dt>
                <dd className="mt-1 break-words text-sm font-semibold text-gray-900">
                  {brand.createdBy.fullName || brand.createdBy.email || "-"}
                </dd>
              </div>
            )}
          </dl>
        </SectionCard>
      </div>
    </ModalShell>
  );
};

const BLACK_BTN =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-black px-5 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgba(0,0,0,0.5)] transition hover:-translate-y-0.5 hover:bg-gray-900 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#0E7A43]/30";

const Svg = ({ children }) => (
  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
const EyeIcon = () => <Svg><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></Svg>;
const PencilIcon = () => <Svg><path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /></Svg>;
const PowerIcon = () => <Svg><path d="M12 2v10" /><path d="M18.4 6.6a9 9 0 1 1-12.77.04" /></Svg>;
const ACTION_ICONS = { Details: <EyeIcon />, Edit: <PencilIcon />, "Set Active": <PowerIcon />, "Set Inactive": <PowerIcon />, Delete: <TrashIcon className="h-4 w-4" /> };

/* ===== Brand confirm modal (delete / activate / deactivate) ===== */

const Spinner = () => (
  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
);

const BrandConfirmModal = ({ kind, brand, loading, onClose, onConfirm, apiBaseUrl }) => {
  const { t } = useTranslation();
  if (!kind || !brand) return null;
  const cfg = {
    delete: { title: t('brands.modal_delete_title'), text: t('brands.delete_confirm_text', { name: brand.name }), note: t('brands.delete_logo_note'), confirm: t('brands.delete_button'), pending: t('brands.deleting'), tone: "danger", icon: <TrashIcon className="h-4 w-4" /> },
    activate: { title: t('brands.confirm_activate_title'), text: t('brands.confirm_activate_text', { name: brand.name }), note: t('brands.status_active_desc'), confirm: t('brands.confirm_activate_button'), pending: t('brands.updating'), tone: "success", icon: <PowerIcon /> },
    deactivate: { title: t('brands.confirm_deactivate_title'), text: t('brands.confirm_deactivate_text', { name: brand.name }), note: t('brands.status_inactive_desc'), confirm: t('brands.confirm_deactivate_button'), pending: t('brands.updating'), tone: "warning", icon: <PowerIcon /> },
  }[kind];
  const toneBox = { danger: "border-red-100 bg-red-50 text-red-700", success: "border-emerald-100 bg-emerald-50 text-emerald-700", warning: "border-amber-100 bg-amber-50 text-amber-800" }[cfg.tone];
  const img = resolveImageUrl(apiBaseUrl, brand.image);
  const close = () => !loading && onClose();

  return (
    <ModalShell
      open
      onClose={close}
      title={cfg.title}
      icon={cfg.icon}
      maxWidth="max-w-md"
      labelId="brand-confirm-title"
      closeDisabled={loading}
      hideDefaultClose
      bodyClassName="bg-white"
      footer={
        <>
          <button type="button" onClick={close} disabled={loading}
            className="rounded-xl border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-800 transition hover:bg-gray-50 disabled:opacity-60">
            {t('brands.cancel')}
          </button>
          <button type="button" onClick={onConfirm} disabled={loading} aria-busy={loading}
            className={`${BLACK_BTN} disabled:cursor-not-allowed disabled:opacity-80 disabled:hover:translate-y-0`}>
            {loading ? <Spinner /> : cfg.tone === "danger" ? <TrashIcon className="h-4 w-4" /> : <PowerIcon />}
            {loading ? cfg.pending : cfg.confirm}
          </button>
        </>
      }
    >
      <div className="flex items-center gap-3 rounded-2xl border border-gray-200/80 bg-[#F5F8F6] p-3">
        <Avatar src={img} name={brand.name} fallback="B" size="h-12 w-12" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-gray-900">{brand.name}</p>
          <div className="mt-1"><ActiveBadge active={brand.status !== "inactive"} activeLabel={t('brands.status_active')} inactiveLabel={t('brands.status_inactive')} /></div>
        </div>
      </div>
      <p className="mt-4 text-sm text-gray-700">{cfg.text}</p>
      <p className={`mt-3 rounded-xl border px-3 py-2 text-xs ${toneBox}`}>{cfg.note}</p>
    </ModalShell>
  );
};

/* ===== Expandable brand list (collapsed: logo + name; expanded: details) ===== */

const ChevronDown = ({ open }) => (
  <svg className={`h-4 w-4 shrink-0 text-gray-400 transition-transform duration-200 ${open ? "rotate-180 text-[#0E7A43]" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
  </svg>
);

const BrandExpandList = ({ brands, loading, apiBaseUrl, expandedId, onToggle, getActions, onAction, statusBadge, footer }) => {
  const { t } = useTranslation();
  const initial = loading && brands.length === 0;
  const busy = loading && brands.length > 0;

  return (
    <div className="relative mt-6 overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04),0_12px_32px_-16px_rgba(16,24,40,0.14)]">
      {busy && (
        <div className="absolute inset-x-0 top-0 z-[1] h-0.5 overflow-hidden bg-[#EAF6EF]" role="status" aria-label={t("common.loading")}>
          <div className="h-full w-1/3 animate-pulse bg-gradient-to-r from-[#0E7A43] to-[#0E7A43]" />
        </div>
      )}
      {/* Single header: only what collapsed rows show */}
      <div className="border-b border-gray-200 bg-gradient-to-r from-[#EAF6EF] via-[#F5F8F6] to-[#F5F8F6] px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
        {t('brands.col_brand')}
      </div>

      <ul className={`divide-y divide-gray-100 ${busy ? "pointer-events-none opacity-60" : ""}`} aria-busy={loading}>
        {initial &&
          Array.from({ length: 6 }).map((_, i) => (
            <li key={`sk-${i}`} className="flex animate-pulse items-center gap-3 px-4 py-3.5">
              <div className="h-11 w-11 rounded-xl bg-gray-200" />
              <div className="h-3 w-40 rounded-full bg-gray-200" />
              <div className="ms-auto h-4 w-4 rounded bg-gray-100" />
            </li>
          ))}

        {!initial &&
          brands.map((brand) => {
            const id = String(brand._id || brand.id);
            const open = expandedId === id;
            const panelId = `brand-panel-${id}`;
            const img = resolveImageUrl(apiBaseUrl, brand.image);
            return (
              <li key={id} className={`transition-colors ${open ? "bg-[#EAF6EF]/40" : ""}`}>
                <button
                  type="button"
                  onClick={() => onToggle(id)}
                  aria-expanded={open}
                  aria-controls={panelId}
                  aria-label={open ? t('brands.collapse_row', { name: brand.name }) : t('brands.expand_row', { name: brand.name })}
                  className="flex w-full items-center gap-3 px-4 py-3 text-start transition hover:bg-[#EAF6EF]/60 focus:outline-none focus-visible:bg-[#EAF6EF] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0E7A43]/30"
                >
                  <span className={`rounded-xl transition ${open ? "ring-2 ring-[#0E7A43]/40 ring-offset-1" : ""}`}>
                    <Avatar src={img} name={brand.name} fallback="B" size="h-11 w-11" />
                  </span>
                  <span className={`min-w-0 flex-1 truncate text-sm ${open ? "font-semibold text-gray-900" : "font-medium text-gray-700"}`}>{brand.name}</span>
                  <ChevronDown open={open} />
                </button>

                <div
                  id={panelId}
                  role="region"
                  aria-label={brand.name}
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
                  inert={!open}
                >
                  <div className="min-h-0 overflow-hidden">
                    <dl className="mx-4 mb-4 grid overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm md:grid-cols-[minmax(0,1fr)_150px_220px]">
                      {/* labels row (md+) aligned like a mini table */}
                      {[t('brands.description'), t('brands.status'), t('brands.created_at')].map((l) => (
                        <dt key={l} aria-hidden="true" className="hidden border-b border-gray-100 bg-[#F5F8F6] px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-gray-500 md:block">{l}</dt>
                      ))}
                      <div className="border-b border-gray-100 px-4 py-3 md:border-b-0">
                        <dt className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 md:sr-only">{t('brands.description')}</dt>
                        <dd className={`mt-1 break-words text-sm md:mt-0 ${brand.description ? "text-gray-700" : "text-gray-400"}`}>{brand.description || t('brands.no_description')}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 md:block md:border-b-0">
                        <dt className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 md:sr-only">{t('brands.status')}</dt>
                        <dd>{statusBadge(brand)}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-3 px-4 py-3 md:block">
                        <dt className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 md:sr-only">{t('brands.created_at')}</dt>
                        <dd className="text-end md:text-start"><span className="inline-block text-start"><DateCell value={brand.createdAt} /></span></dd>
                      </div>
                      {/* single actions area */}
                      <div data-row-actions className="grid grid-cols-2 gap-2 border-t border-gray-100 bg-[#F5F8F6]/70 px-4 py-3 lg:flex lg:flex-wrap lg:items-center lg:justify-end md:col-span-3 [&>button]:h-11 [&>button]:min-w-0 [&>button]:whitespace-nowrap max-lg:[&>button]:px-3 [&>button:last-child:nth-child(odd)]:col-span-2">
                        {getActions(brand).map((a) => (
                          <button key={a.action} type="button" onClick={() => onAction(a.action, brand)} className={BLACK_BTN}>
                            {ACTION_ICONS[a.action]}
                            <span className="min-w-0 truncate">{a.label}</span>
                          </button>
                        ))}
                      </div>
                    </dl>
                  </div>
                </div>
              </li>
            );
          })}

        {!initial && brands.length === 0 && (
          <li className="flex flex-col items-center justify-center px-4 py-14 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#EAF6EF] to-[#D5ECDE] text-[#0E7A43]">
              <EmptyBoxIcon className="h-8 w-8" />
            </span>
            <p className="mt-4 text-sm font-semibold text-gray-900">{t('brands.no_brands')}</p>
          </li>
        )}
      </ul>

      {footer}
    </div>
  );
};

/* ===== Main Brands Page ===== */

const BRANDS_PER_PAGE = 10;

const BrandsPage = () => {
  const { t } = useTranslation();
  const apiBaseUrl = API_BASE_URL;
  const navigate = useNavigate();

  const [brands, setBrands] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadVersion, setReloadVersion] = useState(0);

  const [currentPage, setCurrentPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1, hasNextPage: false });

  const [showAddModal, setShowAddModal] = useState(false);
  const [editBrand, setEditBrand] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [detailBrand, setDetailBrand] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [deleteBrandItem, setDeleteBrandItem] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [statusConfirm, setStatusConfirm] = useState(null); // { brand, status }
  const [statusLoading, setStatusLoading] = useState(false);

  const [statusFilter, setStatusFilter] = useState("");
  const [expandedBrandId, setExpandedBrandId] = useState(null);
  const sort = useListSort(() => { setCurrentPage(1); setExpandedBrandId(null); });

  const [toast, setToast] = useState({ open: false, type: "success", message: "" });

  const showMessage = (message, type = "success") => {
    setToast({ open: true, type, message });
    setTimeout(() => setToast((t) => ({ ...t, open: false })), 3000);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();
    const fetchBrands = async () => {
      try {
        setLoading(true);
        setError("");
        if (!getToken()) { navigate("/"); return; }

        const params = new URLSearchParams({ page: String(currentPage), limit: String(BRANDS_PER_PAGE) });
        if (debouncedSearch) params.set("search", debouncedSearch);
        if (statusFilter) params.set("status", statusFilter);
        applySortParams(params, { sortBy: sort.sortBy, sortOrder: sort.sortOrder });

        const data = await apiGet(`/api/admin/brands?${params}`, { signal: controller.signal });
        const list = data.brands || data.data || [];
        setBrands(list);
        setMeta(data.meta || { total: list.length, totalPages: 1, hasNextPage: false });
      } catch (err) {
        if (err.name === "AbortError") return;
        console.error(err);
        setError(err.message || tr("ui.err_load_brands"));
        setBrands([]);
        setMeta({ total: 0, totalPages: 1, hasNextPage: false });
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    fetchBrands();
    return () => controller.abort();
  }, [apiBaseUrl, navigate, reloadVersion, currentPage, debouncedSearch, statusFilter, sort.sortBy, sort.sortOrder]);

  // Called only after the user confirms in BrandConfirmModal
  const handleStatusChange = async (row, newStatus) => {
    try {
      setStatusLoading(true);
      if (!getToken()) { navigate("/"); return; }
      await apiPatch(`/api/admin/brands/${row._id || row.id}/status`, { status: newStatus });
      showMessage(newStatus === "active" ? t('brands.activated_success', { name: row.name }) : t('brands.deactivated_success', { name: row.name }), "success");
      setStatusConfirm(null);
      setReloadVersion((v) => v + 1);
    } catch (err) {
      console.error(err);
      showMessage(err.message || t('brands.status_update_error'), "error");
    } finally {
      setStatusLoading(false);
    }
  };

  const handleMenuAction = (action, row) => {
    switch (action) {
      case "Details": setDetailBrand(row); setShowDetailModal(true); break;
      case "Edit": setEditBrand(row); setShowEditModal(true); break;
      case "Set Active": setStatusConfirm({ brand: row, status: "active" }); break;
      case "Set Inactive": setStatusConfirm({ brand: row, status: "inactive" }); break;
      case "Delete": setDeleteBrandItem(row); setShowDeleteModal(true); break;
      default: break;
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteBrandItem) return;
    try {
      setDeleteLoading(true);
      if (!getToken()) { navigate("/"); return; }
      await apiDelete(`/api/admin/brands/${deleteBrandItem._id || deleteBrandItem.id}`);
      showMessage(t("brands.delete_success_toast", { name: deleteBrandItem.name }), "success");
      setShowDeleteModal(false);
      setDeleteBrandItem(null);
      setExpandedBrandId(null);
      setReloadVersion((v) => v + 1);
    } catch (err) {
      console.error(err);
      showMessage(err.message || t("brands.delete_error_toast"), "error");
    } finally {
      setDeleteLoading(false);
    }
  };

  const getActions = (brand) => {
    const isActive = brand.status !== "inactive";
    return [
      { action: "Details", label: t('brands.view_details') },
      { action: "Edit", label: t('brands.menu_edit') },
      { action: isActive ? "Set Inactive" : "Set Active", label: isActive ? t('brands.menu_set_inactive') : t('brands.menu_set_active') },
      { action: "Delete", label: t('brands.menu_delete') },
    ];
  };

  const statusBadge = (brand) => (
    <ActiveBadge active={brand.status !== "inactive"} activeLabel={t('brands.status_active')} inactiveLabel={t('brands.status_inactive')} />
  );


  const hasActive = Boolean(statusFilter) || Boolean(searchInput.trim());

  return (
    <div className="pb-8">
      <CatalogHeader
        icon={<CarFieldIcon />}
        title={t('brands.heading')}
        subtitle={t('brands.subtitle')}
        actionLabel={t('brands.add_brand')}
        onAction={() => setShowAddModal(true)}
      />

      <CatalogToolbar
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        placeholder={t('brands.search_placeholder')}
        loading={loading}
        hasActive={hasActive}
        onClear={() => { setSearchInput(""); setStatusFilter(""); setCurrentPage(1); }}
      >
        <CatalogFilter
          id="brands-status-filter"
          label={t('brands.status')}
          value={statusFilter}
          onChange={(v) => { setStatusFilter(v); setCurrentPage(1); }}
          options={[
            { value: "", label: t('users.filter_all_statuses') },
            { value: "active", label: t('brands.status_active') },
            { value: "inactive", label: t('brands.status_inactive') },
          ]}
        />
        <CatalogFilter
          id="brands-sort"
          label={t('brands.sort_label')}
          value={sort.sortBy ? `${sort.sortBy}:${sort.sortOrder}` : ""}
          onChange={(v) => { const [f, o] = String(v || "").split(":"); sort.set(f, o); }}
          options={[
            { value: "", label: t('brands.sort_newest') },
            { value: "createdAt:asc", label: t('brands.sort_oldest') },
            { value: "name:asc", label: t('brands.sort_name_asc') },
            { value: "name:desc", label: t('brands.sort_name_desc') },
            { value: "status:asc", label: t('brands.sort_status_active') },
            { value: "status:desc", label: t('brands.sort_status_inactive') },
          ]}
        />
      </CatalogToolbar>

      {error && <div className="mt-4 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</div>}

      <BrandExpandList
        brands={brands}
        loading={loading}
        apiBaseUrl={apiBaseUrl}
        expandedId={expandedBrandId}
        onToggle={(id) => setExpandedBrandId((cur) => (cur === id ? null : id))}
        getActions={getActions}
        onAction={handleMenuAction}
        statusBadge={statusBadge}
        footer={
          <CatalogPagination
            page={currentPage}
            totalPages={meta.totalPages || 1}
            total={meta.total || 0}
            perPage={BRANDS_PER_PAGE}
            onPageChange={(p) => { setExpandedBrandId(null); setCurrentPage(p); }}
            loading={loading}
          />
        }
      />

      <AddBrandModal open={showAddModal} onClose={() => setShowAddModal(false)}
        onCreated={() => { setShowAddModal(false); setReloadVersion((v) => v + 1); }}
        showMessage={showMessage} apiBaseUrl={apiBaseUrl} />

      <EditBrandModal open={showEditModal} brand={editBrand}
        onClose={() => { setShowEditModal(false); setEditBrand(null); }}
        onUpdated={() => { setShowEditModal(false); setEditBrand(null); setReloadVersion((v) => v + 1); }}
        showMessage={showMessage} apiBaseUrl={apiBaseUrl} />

      <BrandDetailsModal open={showDetailModal} brand={detailBrand}
        onClose={() => { setDetailBrand(null); setShowDetailModal(false); }}
        onEdit={(b) => { setDetailBrand(null); setShowDetailModal(false); setEditBrand(b); setShowEditModal(true); }}
        apiBaseUrl={apiBaseUrl} />

      <BrandConfirmModal kind={showDeleteModal ? "delete" : null} brand={deleteBrandItem} loading={deleteLoading} apiBaseUrl={apiBaseUrl}
        onClose={() => { if (!deleteLoading) { setShowDeleteModal(false); setDeleteBrandItem(null); } }}
        onConfirm={handleDeleteConfirm} />

      <BrandConfirmModal
        kind={statusConfirm ? (statusConfirm.status === "active" ? "activate" : "deactivate") : null}
        brand={statusConfirm?.brand}
        loading={statusLoading}
        apiBaseUrl={apiBaseUrl}
        onClose={() => { if (!statusLoading) setStatusConfirm(null); }}
        onConfirm={() => statusConfirm && handleStatusChange(statusConfirm.brand, statusConfirm.status)} />

      <CatalogToast toast={toast} onClose={() => setToast((x) => ({ ...x, open: false }))} />
    </div>
  );
};

export default BrandsPage;