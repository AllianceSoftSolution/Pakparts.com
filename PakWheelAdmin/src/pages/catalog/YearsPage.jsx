import React, { useState, useEffect, useRef } from "react";
import { tr } from "@/i18n/tr";
import DateCell from "@/components/common/DateCell";
import FieldIconWrap from "@/components/common/FieldIconWrap";
import { CalendarFieldIcon, CarFieldIcon } from "@/components/common/FieldIcons";
import { useNavigate } from "react-router-dom";
import { useForm, Controller, useFieldArray, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { ModalShell, SectionCard, FriendlyDate } from "@/components/shops/ui/ModalKit";
import CatalogConfirmModal from "@/components/common/CatalogConfirm";
import { DetailHero, StatTiles, InfoGrid } from "@/components/common/CatalogDetail";
import { BLACK_BTN } from "@/components/common/catalogStyles";
import { PencilIcon } from "@/components/common/CatalogIcons";
import { PlusIcon, TagIcon, CalendarIcon, MapPinIcon, TrashIcon, PulseIcon } from "@/components/shops/ui/ShopPageIcons";
import SearchableSelect from "@/components/common/SearchableSelect";
import RowImagePicker from "@/components/common/RowImagePicker";
import StatusToggle from "@/components/common/StatusToggle";
import LogoDropzone from "@/components/common/LogoDropzone";
import Loader from "@/components/common/Loader";
import { CatalogHeader, CatalogToolbar, CatalogFilter, CatalogTable, CatalogPagination, CatalogToast, ActiveBadge, Avatar } from "@/components/common/CatalogKit";
import { useListSort, applySortParams } from "@/components/common/catalogSort";
import { getToken, API_BASE_URL, apiGet, apiPost, apiPatch, apiDelete, uploadFile } from "@/services/api";

/* ───── helpers ───── */


const resolveImageUrl = (apiBaseUrl, url) => {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  return `${apiBaseUrl}/${url.replace(/^\//, "")}`;
};

const YEAR_OPTIONS = Array.from({ length: 2100 - 1900 + 1 }, (_, i) => {
  const year = String(2100 - i);
  return { value: year, label: year };
});

/* ===== Add Year Modal (multiple models + years per brand) ===== */

const MAX_YEAR_ROWS = 50;
const emptyYearRow = () => ({ model: "", years: [], status: "active" });

const AddYearModal = ({ open, onClose, onCreated, showMessage, apiBaseUrl }) => {
  const { t } = useTranslation();
  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { brand: "", entries: [emptyYearRow()] } });
  const { fields, append, remove } = useFieldArray({ control, name: "entries" });
  const selectedBrand = useWatch({ control, name: "brand" });
  const watchedEntries = useWatch({ control, name: "entries" });

  const [brands, setBrands] = useState([]);
  const [models, setModels] = useState([]);
  const [imageFiles, setImageFiles] = useState({}); // field.id -> File
  const [imageErrors, setImageErrors] = useState({}); // field.id -> message
  const [progress, setProgress] = useState("");
  // field.id -> { file, url } so a retry after an error doesn't re-upload
  const uploadedRef = useRef({});

  // Fetch brands
  useEffect(() => {
    if (!open) return;
    const fetchBrands = async () => {
      try {
        const data = await apiGet("/api/admin/brands?limit=500");
        setBrands(data.brands || data.data || []);
      } catch { /* ignore */ }
    };
    fetchBrands();
  }, [open, apiBaseUrl]);

  // Fetch models when brand changes
  useEffect(() => {
    if (!open || !selectedBrand) { setModels([]); return; }
    let cancelled = false;
    const fetchModels = async () => {
      try {
        const params = new URLSearchParams({ limit: "500", brand: selectedBrand });
        const data = await apiGet(`/api/admin/models?${params}`);
        if (!cancelled) setModels(data.models || data.data || []);
      } catch { /* ignore */ }
    };
    fetchModels();
    return () => { cancelled = true; };
  }, [open, selectedBrand, apiBaseUrl]);

  if (!open) return null;

  const activeModelOptions = models
    .filter((m) => m.status === "active")
    .map((m) => ({ value: String(m._id || m.id), label: m.name }));

  const resetAll = () => {
    reset({ brand: "", entries: [emptyYearRow()] });
    setModels([]); setImageFiles({}); setImageErrors({}); setProgress("");
    uploadedRef.current = {};
  };

  const handleBrandChange = (val) => {
    if (val !== selectedBrand) {
      // Models belong to a brand, so clear every row's model when the brand changes
      fields.forEach((_, index) => setValue(`entries.${index}.model`, ""));
    }
    setValue("brand", val, { shouldValidate: true });
  };

  const setRowImage = (fieldId, file) => {
    setImageFiles((prev) => ({ ...prev, [fieldId]: file }));
    setImageErrors((prev) => ({ ...prev, [fieldId]: "" }));
  };

  const handleRemoveRow = (index) => {
    const fieldId = fields[index]?.id;
    remove(index);
    if (fieldId) {
      const without = (prev) => { const next = { ...prev }; delete next[fieldId]; return next; };
      setImageFiles(without);
      setImageErrors(without);
      delete uploadedRef.current[fieldId];
    }
  };

  // Map backend per-entry errors ({ index, field, message }) onto the rows
  const applyServerErrors = (err) => {
    const list = err?.data?.errors;
    if (!Array.isArray(list) || !list.length) return false;
    let mapped = false;
    list.forEach(({ index, field, message }) => {
      if (typeof index !== "number" || index < 0 || index >= fields.length) return;
      const key = field === "years" ? "years" : "model";
      setError(`entries.${index}.${key}`, { type: "server", message });
      mapped = true;
    });
    return mapped;
  };

  const onSubmit = async (values) => {
    if (!getToken()) { window.location.href = "/"; return; }
    const rows = values.entries.map((entry) => ({
      model: entry.model,
      years: (entry.years || []).map((y) => Number(y)),
      status: entry.status || "active",
    }));

    try {
      // 1) Server-side check first (model/brand, existing years) so we don't upload images for nothing
      setProgress(t("years.bulk_checking"));
      await apiPost("/api/admin/years/bulk", { brand: values.brand, entries: rows, dryRun: true });

      // 2) Upload images (one per row, optional; applied to all years in that row)
      const withImages = fields
        .map((field, index) => ({ field, index, file: imageFiles[field.id] }))
        .filter((r) => r.file);
      const imageUrls = {};
      for (let k = 0; k < withImages.length; k += 1) {
        const { field, index, file } = withImages[k];
        const cached = uploadedRef.current[field.id];
        if (cached && cached.file === file) { imageUrls[index] = cached.url; continue; }
        setProgress(t("years.bulk_uploading", { current: k + 1, total: withImages.length }));
        try {
          const url = await uploadFile(file);
          uploadedRef.current[field.id] = { file, url };
          imageUrls[index] = url;
        } catch (uploadErr) {
          setImageErrors((prev) => ({ ...prev, [field.id]: uploadErr.message || t("years.image_upload_failed") }));
          throw uploadErr;
        }
      }

      // 3) Create everything in one request
      setProgress(t("years.bulk_saving"));
      const data = await apiPost("/api/admin/years/bulk", {
        brand: values.brand,
        entries: rows.map((row, index) => ({ ...row, image: imageUrls[index] || undefined })),
      });

      const count = data.count ?? 0;
      const skipped = data.skippedCount ?? 0;
      const modelCount = Array.isArray(data.results)
        ? data.results.filter((r) => r.created?.length).length
        : rows.length;
      showMessage(
        skipped
          ? t("years.bulk_success_skipped", { count, models: modelCount, skipped })
          : t("years.bulk_success", { count, models: modelCount }),
        "success"
      );
      resetAll();
      onCreated();
    } catch (err) {
      console.error(err);
      const mapped = applyServerErrors(err);
      showMessage(
        mapped ? `${err.message || t("years.error")} ${t("years.fix_errors")}` : err.message || t("years.error"),
        "error"
      );
    } finally {
      setProgress("");
    }
  };

  const handleClose = () => {
    if (isSubmitting) return;
    resetAll();
    onClose();
  };

  const canAddRow = fields.length < MAX_YEAR_ROWS;
  const totalYears = (watchedEntries || []).reduce((sum, e) => sum + (e?.years?.length || 0), 0);

  return (
    <ModalShell
      open
      onClose={handleClose}
      title={t('years.add_modal_title')}
      icon={<PlusIcon className="h-4 w-4" />}
      maxWidth="max-w-2xl"
      closeDisabled={!!(isSubmitting)}
      overlay={isSubmitting && <Loader overlay text={progress || undefined} />}
      hideDefaultClose
      noFooter
      bodyClassName="bg-white !pb-0"
    >
            <form className="flex min-h-full flex-col gap-5" onSubmit={handleSubmit(onSubmit)} noValidate>
              {/* Brand (shared by all rows, filters models) */}
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-900">{t('models.brand')} <span className="text-red-500">*</span></label>
                <SearchableSelect icon={<CarFieldIcon />}
                  options={brands.filter((b) => b.status === "active").map((b) => ({ value: b._id || b.id, label: b.name }))}
                  value={selectedBrand}
                  onChange={handleBrandChange}
                  placeholder={t('years.select_brand_first')}
                  searchPlaceholder={t('models.search_brands')}
                  error={!!errors.brand}
                  disabled={isSubmitting}
                />
                <input type="hidden" {...register("brand", { required: t('years.brand_required') })} />
                {errors.brand && <p className="mt-1 text-xs text-red-600">{errors.brand.message}</p>}
                <p className="mt-1 text-xs text-gray-500">{t('years.bulk_hint')}</p>
              </div>

              {/* Model + years rows */}
              <div className="space-y-3">
                {fields.map((field, index) => {
                  const rowErrors = errors.entries?.[index] || {};
                  const takenElsewhere = new Set(
                    (watchedEntries || [])
                      .filter((_, i) => i !== index)
                      .map((e) => e?.model)
                      .filter(Boolean)
                  );
                  const modelOptions = activeModelOptions.filter((o) => !takenElsewhere.has(o.value));
                  return (
                    <div key={field.id} className="rounded-2xl border border-gray-200 bg-[#F5F8F6] p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold text-gray-900">{t('years.row_title', { n: index + 1 })}</p>
                        {fields.length > 1 && (
                          <button type="button" onClick={() => handleRemoveRow(index)} disabled={isSubmitting}
                            className="flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-60">
                            <span className="text-sm leading-none">×</span> {t('common.remove')}
                          </button>
                        )}
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        {/* Model */}
                        <div>
                          <label className="mb-1 block text-xs font-medium text-gray-700">{t('years.model_label')} <span className="text-red-500">*</span></label>
                          <Controller
                            name={`entries.${index}.model`}
                            control={control}
                            rules={{
                              validate: (value, formValues) => {
                                if (!value) return t('years.model_required');
                                const first = (formValues.entries || []).findIndex((e) => e.model === value);
                                return first === index || t('years.model_duplicate_row', { row: first + 1 });
                              },
                            }}
                            render={({ field: f }) => (
                              <SearchableSelect icon={<CarFieldIcon />}
                                options={modelOptions}
                                value={f.value}
                                onChange={f.onChange}
                                placeholder={selectedBrand ? t('years.select_model') : t('years.select_brand_first')}
                                searchPlaceholder={t('years.search_models')}
                                disabled={!selectedBrand || isSubmitting}
                                error={!!rowErrors.model}
                              />
                            )}
                          />
                          {rowErrors.model && <p className="mt-1 text-xs text-red-600">{rowErrors.model.message}</p>}
                        </div>

                        {/* Years (multi-select) */}
                        <div>
                          <label className="mb-1 block text-xs font-medium text-gray-700">{t('years.year_label')} <span className="text-red-500">*</span></label>
                          <Controller
                            name={`entries.${index}.years`}
                            control={control}
                            rules={{
                              validate: (value) => (Array.isArray(value) && value.length > 0) || t('years.year_required'),
                            }}
                            render={({ field: f }) => (
                              <SearchableSelect icon={<CalendarFieldIcon />}
                                multiple
                                options={YEAR_OPTIONS}
                                value={f.value}
                                onChange={f.onChange}
                                placeholder={t('years.select_years')}
                                searchPlaceholder={t('years.search_years')}
                                disabled={isSubmitting}
                                error={!!rowErrors.years}
                              />
                            )}
                          />
                          {rowErrors.years && <p className="mt-1 text-xs text-red-600">{rowErrors.years.message}</p>}
                        </div>
                      </div>

                      {/* Image + Status */}
                      <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-start">
                        <RowImagePicker
                          label={t('years.year_image')}
                          hint={t('years.row_image_hint')}
                          file={imageFiles[field.id] || null}
                          onChange={(file) => setRowImage(field.id, file)}
                          error={imageErrors[field.id]}
                          disabled={isSubmitting}
                        />
                        <StatusToggle
                compact label={t('common.status')}
                name={`entries.${index}.status`}
                registerProps={register(`entries.${index}.status`)}
                disabled={isSubmitting}
                options={[
                            { value: "active", tone: "success", label: t('common.active') },
                            { value: "inactive", tone: "muted", label: t('common.inactive') },
                          ]}
              />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div>
                <button type="button" onClick={() => append(emptyYearRow())} disabled={isSubmitting || !canAddRow}
                  className="w-full rounded-2xl border border-dashed border-[#0E7A43] px-4 py-2.5 text-sm font-semibold text-[#0E7A43] hover:bg-[#EAF6EF] disabled:cursor-not-allowed disabled:opacity-50">
                  {t('years.add_another')}
                </button>
                {!canAddRow && <p className="mt-1 text-xs text-gray-500">{t('years.max_rows', { max: MAX_YEAR_ROWS })}</p>}
              </div>

              {/* Actions */}
              <div className="sticky bottom-0 z-[2] -mx-3 mt-auto flex flex-wrap items-center justify-end gap-2 border-t border-gray-200 bg-white px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6 [&>button]:flex-1 sm:[&>button]:flex-none sm:justify-between">
                <p className="text-xs text-gray-500">{t('years.rows_summary', { models: fields.length, years: totalYears })}</p>
                <div className="flex gap-3">
                  <button type="button" onClick={handleClose} disabled={isSubmitting} className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60">{t('common.cancel')}</button>
                  <button type="submit" disabled={isSubmitting} aria-busy={isSubmitting} className={`${BLACK_BTN} disabled:cursor-not-allowed disabled:opacity-80 disabled:hover:translate-y-0`}>
                  {isSubmitting && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />}
                    {isSubmitting ? (progress || t('common.saving')) : totalYears > 1 ? t('years.save_years') : t('years.save_year')}
                  </button>
                </div>
              </div>
            </form>
    </ModalShell>
  );
};

/* ===== Edit Year Modal ===== */

const EditYearModal = ({ open, yearItem, onClose, onUpdated, showMessage, apiBaseUrl }) => {
  const { t } = useTranslation();
  const {
    register, handleSubmit, reset, setValue, watch,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { year: "", brand: "", model: "", status: "active" } });

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [existingImage, setExistingImage] = useState("");
  const [brands, setBrands] = useState([]);
  const [models, setModels] = useState([]);
  const [initialLoad, setInitialLoad] = useState(true);

  const selectedBrand = watch("brand");

  // Fetch brands
  useEffect(() => {
    if (!open) return;
    const fetchBrands = async () => {
      try {
        const data = await apiGet("/api/admin/brands?limit=500");
        setBrands(data.brands || data.data || []);
      } catch { /* ignore */ }
    };
    fetchBrands();
  }, [open, apiBaseUrl]);

  // Populate form
  useEffect(() => {
    if (open && yearItem) {
      const brandId = yearItem.model?.brand?._id || yearItem.model?.brand || "";
      setValue("year", yearItem.year || "");
      setValue("brand", brandId);
      setValue("status", yearItem.status || "active");
      setExistingImage(yearItem.image || "");
      setImageFile(null); setImagePreview("");
      setInitialLoad(true);
    }
  }, [open, yearItem, setValue]);

  // Fetch models when brand changes
  useEffect(() => {
    if (!open || !selectedBrand) { setModels([]); return; }
    const fetchModels = async () => {
      try {
        const params = new URLSearchParams({ limit: "500", brand: selectedBrand });
        const data = await apiGet(`/api/admin/models?${params}`);
        const list = data.models || data.data || [];
        setModels(list);
        if (initialLoad && yearItem) {
          const modelId = yearItem.model?._id || yearItem.model || "";
          setValue("model", modelId);
          setInitialLoad(false);
        }
      } catch { /* ignore */ }
    };
    fetchModels();
  }, [open, selectedBrand, apiBaseUrl, initialLoad, yearItem, setValue]);

  // Reset model when brand changes (but not on initial load)
  useEffect(() => {
    if (!initialLoad) {
      setValue("model", "");
    }
  }, [selectedBrand]); // eslint-disable-line react-hooks/exhaustive-deps

  // Preview
  useEffect(() => {
    if (!imageFile) { setImagePreview(""); return; }
    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  if (!open || !yearItem) return null;

  const onSubmit = async (values) => {
    try {
      let imageUrl = existingImage;
      if (imageFile) {
        showMessage(t('years.uploading_new'), "info");
        imageUrl = await uploadFile(imageFile);
      }
      if (!getToken()) { window.location.href = "/"; return; }

      await apiPatch(`/api/admin/years/${yearItem._id || yearItem.id}`, {
          year: Number(values.year),
          model: values.model,
          image: imageUrl,
          status: values.status,
        });

      showMessage(t('years.update_success'), "success");
      onUpdated();
    } catch (err) {
      console.error(err);
      showMessage(err.message || t('years.update_error'), "error");
    }
  };

  const handleClose = () => { if (isSubmitting) return; onClose(); };
  const displayImage = imagePreview || resolveImageUrl(apiBaseUrl, existingImage);

  return (
    <ModalShell
      open
      onClose={handleClose}
      title={t('years.edit_modal_title')}
      icon={<CalendarIcon className="h-4 w-4" />}
      maxWidth="max-w-xl"
      closeDisabled={!!(isSubmitting)}
      overlay={isSubmitting && <Loader overlay />}
      hideDefaultClose
      noFooter
      bodyClassName="bg-white !pb-0"
    >
          <form className="flex min-h-full flex-col gap-5" onSubmit={handleSubmit(onSubmit)}>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-900">{t('years.year_label')} <span className="text-red-500">*</span></label>
              <FieldIconWrap icon={<CalendarFieldIcon />} error={!!(errors.year)}><input type="number" placeholder={t('years.year_placeholder')} min={1900} max={2100}
                {...register("year", {
                  required: tr("ui.year_required"),
                  min: { value: 1900, message: tr("ui.year_min") },
                  max: { value: 2100, message: tr("ui.year_max") },
                })}
                className={`w-full rounded-2xl border px-4 ps-10 py-2.5 text-sm bg-white focus:outline-none focus:ring-1 ${errors.year ? "border-red-400 focus:border-red-500 focus:ring-red-500" : "border-gray-200 focus:border-[#0E7A43] focus:ring-[#0E7A43]"}`} /></FieldIconWrap>
              {errors.year && <p className="mt-1 text-xs text-red-600">{errors.year.message}</p>}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-900">{t('models.brand')} <span className="text-red-500">*</span></label>
              <SearchableSelect icon={<CarFieldIcon />}
                options={brands.map((b) => ({ value: b._id || b.id, label: b.name }))}
                value={watch("brand")}
                onChange={(val) => { setValue("brand", val, { shouldValidate: true }); }}
                placeholder={t('models.select_brand')}
                searchPlaceholder={t('models.search_brands')}
                error={!!errors.brand}
              />
              <input type="hidden" {...register("brand", { required: tr("ui.brand_required") })} />
              {errors.brand && <p className="mt-1 text-xs text-red-600">{errors.brand.message}</p>}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-900">{t('years.model_label')} <span className="text-red-500">*</span></label>
              <SearchableSelect icon={<CarFieldIcon />}
                options={models.map((m) => ({ value: m._id || m.id, label: m.name }))}
                value={watch("model")}
                onChange={(val) => { setValue("model", val, { shouldValidate: true }); }}
                placeholder={selectedBrand ? t('years.select_model') : t('years.select_brand_first')}
                searchPlaceholder={t('years.search_models')}
                disabled={!selectedBrand}
                error={!!errors.model}
              />
              <input type="hidden" {...register("model", { required: tr("ui.model_required") })} />
              {errors.model && <p className="mt-1 text-xs text-red-600">{errors.model.message}</p>}
            </div>

            <LogoDropzone
              id="edit-year-image"
              label={t('years.year_image')}
              variant="image"
              file={imageFile}
              previewUrl={displayImage}
              onSelect={(f) => setImageFile(f)}
              onRemove={imageFile ? () => setImageFile(null) : undefined}
              uploading={isSubmitting && !!imageFile}
              disabled={isSubmitting}
            />

            <StatusToggle
                label={t('common.status')}
                name={"status"}
                registerProps={register("status")}
                disabled={isSubmitting}
                options={[
                  { value: "active", tone: "success", label: t('common.active'), description: t('catalog.status_active_desc') },
                  { value: "inactive", tone: "muted", label: t('common.inactive'), description: t('catalog.status_inactive_desc') },
                ]}
              />

            <div className="sticky bottom-0 z-[2] -mx-3 mt-auto flex flex-wrap items-center justify-end gap-2 border-t border-gray-200 bg-white px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6 [&>button]:flex-1 sm:[&>button]:flex-none">
              <button type="button" onClick={handleClose} disabled={isSubmitting} className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60">{t('common.cancel')}</button>
              <button type="submit" disabled={isSubmitting} aria-busy={isSubmitting} className={`${BLACK_BTN} disabled:cursor-not-allowed disabled:opacity-80 disabled:hover:translate-y-0`}>
                  {isSubmitting && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />}
                {isSubmitting ? t('common.saving') : t('years.save_year')}
              </button>
            </div>
          </form>
    </ModalShell>
  );
};

/* ===== Year Details Modal ===== */

const YearDetailsModal = ({ open, yearItem, onClose, onEdit, apiBaseUrl }) => {
  const { t } = useTranslation();
  if (!open || !yearItem) return null;
  const imageUrl = resolveImageUrl(apiBaseUrl, yearItem.image);
  const brandName = yearItem.model?.brand?.name;
  const modelName = yearItem.model?.name;

  return (
    <ModalShell
      open
      onClose={onClose}
      title={t('years.details_modal_title')}
      icon={<CalendarIcon className="h-4 w-4" />}
      maxWidth="max-w-2xl"
      bodyClassName="bg-[#F5F8F6]"
      footer={onEdit && (
        <button type="button" onClick={() => onEdit(yearItem)} className={BLACK_BTN}>
          <PencilIcon />{t('brands.menu_edit')}
        </button>
      )}
    >
      <div className="space-y-4">
        <DetailHero image={imageUrl} name={String(yearItem.year ?? "-")} subtitle={[brandName, modelName].filter(Boolean).join(" · ")}
          fallback={String(yearItem.year ?? "Y")} icon={<CalendarIcon />}
          status={yearItem.status || "active"} activeLabel={t('common.active')} inactiveLabel={t('common.inactive')} />
        <StatTiles items={[
          { key: "brand", label: t('models.brand'), value: brandName || "-", small: true },
          { key: "model", label: t('years.model_label'), value: modelName || "-", small: true },
          { key: "created", label: t('models.created_at'), value: <FriendlyDate value={yearItem.createdAt} />, small: true },
        ]} />
        <SectionCard icon={<CalendarIcon className="h-4 w-4" />} title={t('catalog.details_section')}>
          <InfoGrid rows={[
            { label: t('catalog.year_label'), value: yearItem.year ?? "-" },
            { label: t('common.status'), value: yearItem.status === "inactive" ? t('common.inactive') : t('common.active') },
            { label: t('models.created_at'), value: <FriendlyDate value={yearItem.createdAt} /> },
            { label: t('catalog.updated_at'), value: <FriendlyDate value={yearItem.updatedAt} /> },
            yearItem.createdBy && { label: t('models.created_by'), value: yearItem.createdBy.fullName || yearItem.createdBy.email || "-", wide: true },
          ]} />
        </SectionCard>
      </div>
    </ModalShell>
  );
};

/* ===== Delete Year Modal ===== */

const DeleteYearModal = ({ open, yearItem, loading, onClose, onConfirm, apiBaseUrl }) => {
  const { t } = useTranslation();
  if (!open || !yearItem) return null;
  return (
    <CatalogConfirmModal
      open
      kind="delete"
      title={t('years.delete_modal_title')}
      message={t('years.delete_confirm', { year: yearItem.year })}
      note={t('catalog.delete_note')}
      confirmLabel={t('common.delete')}
      pendingLabel={t('common.deleting')}
      entity={{ name: String(yearItem.year), image: resolveImageUrl(apiBaseUrl, yearItem.image), status: yearItem.status || "active", subtitle: [yearItem.model?.brand?.name, yearItem.model?.name].filter(Boolean).join(" · "), fallback: "Y" }}
      loading={loading}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
};

/* ===== Main Years Page ===== */

const YEARS_PER_PAGE = 10;

const YearsPage = () => {
  const { t } = useTranslation();
  const apiBaseUrl = API_BASE_URL;
  const navigate = useNavigate();

  const [years, setYears] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadVersion, setReloadVersion] = useState(0);

  // Filters
  const [brandFilter, setBrandFilter] = useState("");
  const [modelFilter, setModelFilter] = useState("");
  const [allBrands, setAllBrands] = useState([]);
  const [filterModels, setFilterModels] = useState([]);
  const [modelsReady, setModelsReady] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const sort = useListSort(() => setCurrentPage(1));

  const [currentPage, setCurrentPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1, hasNextPage: false });

  const [showAddModal, setShowAddModal] = useState(false);
  const [editYearItem, setEditYearItem] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [detailYearItem, setDetailYearItem] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [deleteYearItem, setDeleteYearItem] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [statusConfirm, setStatusConfirm] = useState(null); // { row, status }
  const [statusLoading, setStatusLoading] = useState(false);

  const [toast, setToast] = useState({ open: false, type: "success", message: "" });

  const showMessage = (message, type = "success") => {
    setToast({ open: true, type, message });
    setTimeout(() => setToast((t) => ({ ...t, open: false })), 3000);
  };

  // Fetch brands for filter
  useEffect(() => {
    const fetchBrands = async () => {
      try {
        const data = await apiGet("/api/admin/brands?limit=500");
        setAllBrands(data.brands || data.data || []);
      } catch { /* ignore */ }
    };
    fetchBrands();
  }, [apiBaseUrl]);

  // Fetch models for filter when brand changes
  useEffect(() => {
    if (!brandFilter) {
      setFilterModels([]);
      setModelFilter("");
      setModelsReady(true);
      return;
    }
    let cancelled = false;
    setModelsReady(false);
    setModelFilter("");
    const fetchModels = async () => {
      try {
        const params = new URLSearchParams({ limit: "500", brand: String(brandFilter) });
        const data = await apiGet(`/api/admin/models?${params}`);
        if (!cancelled) setFilterModels(data.models || data.data || []);
      } catch {
        if (!cancelled) setFilterModels([]);
      } finally {
        if (!cancelled) setModelsReady(true);
      }
    };
    fetchModels();
    return () => { cancelled = true; };
  }, [brandFilter, apiBaseUrl]);

  useEffect(() => {
    const timer = setTimeout(() => { setDebouncedSearch(searchInput.trim()); setCurrentPage(1); }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => { setCurrentPage(1); }, [brandFilter, modelFilter, statusFilter]);

  // Fetch years
  useEffect(() => {
    const controller = new AbortController();
    const fetchYears = async () => {
      if (brandFilter && !modelsReady) {
        setLoading(true);
        return;
      }
      try {
        setLoading(true); setError("");
        if (!getToken()) { navigate("/"); return; }

        const applyList = (list, meta) => {
          setYears(list);
          setMeta(meta || { total: list.length, totalPages: 1, hasNextPage: false });
        };

        if (brandFilter && !modelFilter) {
          const modelIds = filterModels
            .map((m) => String(m._id || m.id || ""))
            .filter(Boolean);
          if (!modelIds.length) {
            applyList([], { total: 0, totalPages: 1, hasNextPage: false });
            return;
          }
          const results = await Promise.all(
            modelIds.map((id) => {
              const params = new URLSearchParams({ page: "1", limit: "100", model: id });
              if (debouncedSearch) params.set("search", debouncedSearch);
              if (statusFilter) params.set("status", statusFilter);
              return apiGet(`/api/admin/years?${params}`, { signal: controller.signal });
            })
          );
          const seen = new Set();
          const merged = results
            .flatMap((data) => data.years || data.data || [])
            .filter((yr) => {
              const id = String(yr._id || yr.id || "");
              if (!id || seen.has(id)) return false;
              seen.add(id);
              return true;
            })
            .sort((a, b) => {
              // merged client-side, so honour the column sort here too
              if (sort.sortBy) {
                const dir = sort.sortOrder === "desc" ? -1 : 1;
                const va = sort.sortBy === "year" ? a.year || 0 : sort.sortBy === "createdAt" ? new Date(a.createdAt || 0).getTime() : String(a[sort.sortBy] || "");
                const vb = sort.sortBy === "year" ? b.year || 0 : sort.sortBy === "createdAt" ? new Date(b.createdAt || 0).getTime() : String(b[sort.sortBy] || "");
                if (va < vb) return -dir;
                if (va > vb) return dir;
              }
              return (b.year || 0) - (a.year || 0);
            });
          const total = merged.length;
          const start = (currentPage - 1) * YEARS_PER_PAGE;
          applyList(merged.slice(start, start + YEARS_PER_PAGE), {
            total,
            totalPages: Math.max(Math.ceil(total / YEARS_PER_PAGE), 1),
            hasNextPage: start + YEARS_PER_PAGE < total,
          });
          return;
        }

        const params = new URLSearchParams({ page: String(currentPage), limit: String(YEARS_PER_PAGE) });
        if (debouncedSearch) params.set("search", debouncedSearch);
        if (modelFilter) params.set("model", String(modelFilter));
        else if (brandFilter) params.set("brand", String(brandFilter));
        if (statusFilter) params.set("status", statusFilter);
        applySortParams(params, { sortBy: sort.sortBy, sortOrder: sort.sortOrder });

        const data = await apiGet(`/api/admin/years?${params}`, { signal: controller.signal });
        const list = data.years || data.data || [];
        applyList(list, data.meta || { total: list.length, totalPages: 1, hasNextPage: false });
      } catch (err) {
        if (err.name === "AbortError") return;
        console.error(err);
        setError(err.message || tr("ui.err_load_years"));
        setYears([]); setMeta({ total: 0, totalPages: 1, hasNextPage: false });
      } finally { if (!controller.signal.aborted) setLoading(false); }
    };
    fetchYears();
    return () => controller.abort();
  }, [apiBaseUrl, navigate, reloadVersion, currentPage, debouncedSearch, brandFilter, modelFilter, modelsReady, filterModels, statusFilter, sort.sortBy, sort.sortOrder]);

  // Runs only after the user confirms in the status popup.
  const handleStatusConfirm = async () => {
    if (!statusConfirm) return;
    const { row, status: newStatus } = statusConfirm;
    try {
      setStatusLoading(true);
      if (!getToken()) { navigate("/"); return; }
      await apiPatch(`/api/admin/years/${row._id || row.id}`, { status: newStatus });
      showMessage(newStatus === "active" ? t('catalog.activated_toast', { name: String(row.year) }) : t('catalog.deactivated_toast', { name: String(row.year) }), "success");
      setStatusConfirm(null);
      setReloadVersion((v) => v + 1);
    } catch (err) {
      console.error(err);
      showMessage(err.message || t('catalog.status_error'), "error");
    } finally { setStatusLoading(false); }
  };

  const handleMenuAction = (action, row) => {
    switch (action) {
      case "Details": setDetailYearItem(row); setShowDetailModal(true); break;
      case "Edit": setEditYearItem(row); setShowEditModal(true); break;
      case "Set Active": setStatusConfirm({ row, status: "active" }); break;
      case "Set Inactive": setStatusConfirm({ row, status: "inactive" }); break;
      case "Delete": setDeleteYearItem(row); setShowDeleteModal(true); break;
      default: break;
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteYearItem) return;
    try {
      setDeleteLoading(true);
      if (!getToken()) { window.location.href = "/"; return; }
      await apiDelete(`/api/admin/years/${deleteYearItem._id || deleteYearItem.id}`);
      showMessage(t('catalog.deleted_toast', { name: String(deleteYearItem.year) }), "success");
      setShowDeleteModal(false); setDeleteYearItem(null);
      setReloadVersion((v) => v + 1);
    } catch (err) {
      console.error(err);
      showMessage(err.message || tr("ui.err_delete_year"), "error");
    } finally { setDeleteLoading(false); }
  };

  const getActions = (yr) => {
    const isActive = yr.status !== "inactive";
    return [
      { action: "Details", label: t('brands.menu_details') },
      { action: "Edit", label: t('brands.menu_edit') },
      { action: isActive ? "Set Inactive" : "Set Active", label: isActive ? t('brands.menu_set_inactive') : t('brands.menu_set_active') },
      { action: "Delete", label: t('brands.menu_delete') },
    ];
  };

  const statusBadge = (yr) => (
    <ActiveBadge active={yr.status !== "inactive"} activeLabel={t('common.active')} inactiveLabel={t('common.inactive')} />
  );

  const columns = [
    {
      key: "year",
      label: t('years.year_col'),
      sortField: "year",
      width: 170,
      render: (yr) => (
        <div className="flex min-w-0 items-center gap-3">
          <Avatar src={resolveImageUrl(apiBaseUrl, yr.image)} name={String(yr.year || "")} fallback="Y" icon={<CalendarFieldIcon />} />
          <span className="font-semibold text-gray-900 tabular-nums">{yr.year}</span>
        </div>
      ),
    },
    { key: "model", label: t('years.model_label'), render: (yr) => <span className="block truncate text-sm font-medium text-gray-800">{yr.model?.name || "-"}</span> },
    { key: "brand", label: t('models.brand'), render: (yr) => <span className="block truncate text-sm text-gray-600">{yr.model?.brand?.name || "-"}</span> },
    { key: "status", label: t('common.status'), sortField: "status", width: 120, render: statusBadge },
    {
      key: "createdAt",
      label: t('models.created_at'),
      sortField: "createdAt",
      width: 150,
      render: (yr) => <DateCell value={yr.createdAt} />,
    },
  ];

  const hasActive = Boolean(brandFilter) || Boolean(modelFilter) || Boolean(statusFilter) || Boolean(searchInput.trim());

  return (
    <div className="pb-8">
      <CatalogHeader
        icon={<CalendarFieldIcon />}
        title={t('years.heading')}
        subtitle={t('years.subtitle')}
        actionLabel={t('years.add_button')}
        onAction={() => setShowAddModal(true)}
      />

      <CatalogToolbar
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        placeholder={t('years.search_placeholder')}
        loading={loading}
        hasActive={hasActive}
        onClear={() => { setSearchInput(""); setBrandFilter(""); setModelFilter(""); setStatusFilter(""); }}
      >
        <CatalogFilter
          id="years-brand-filter"
          label={t('models.brand')}
          icon={<CarFieldIcon />}
          searchable
          searchPlaceholder={t('models.search_brands')}
          className="sm:w-48"
          value={brandFilter}
          onChange={(val) => setBrandFilter(val ? String(val) : "")}
          options={[{ value: "", label: t('models.all_brands') }, ...allBrands.map((b) => ({ value: String(b._id || b.id), label: b.name }))]}
        />
        <CatalogFilter
          id="years-model-filter"
          label={t('years.model_label')}
          icon={<CarFieldIcon />}
          searchable
          searchPlaceholder={t('years.search_models')}
          className="sm:w-48"
          disabled={!brandFilter}
          value={modelFilter}
          onChange={(val) => setModelFilter(val ? String(val) : "")}
          options={[{ value: "", label: brandFilter ? t('years.all_models') : t('years.select_brand_first') }, ...filterModels.map((m) => ({ value: String(m._id || m.id), label: m.name }))]}
        />
        <CatalogFilter
          id="years-status-filter"
          label={t('common.status')}
          className="sm:w-40"
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: "", label: t('users.filter_all_statuses') },
            { value: "active", label: t('common.active') },
            { value: "inactive", label: t('common.inactive') },
          ]}
        />
      </CatalogToolbar>

      {error && <div className="mt-4 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</div>}

      <CatalogTable
        actionsVariant="dark"
        columns={columns}
        rows={years}
        loading={loading}
        emptyTitle={t('years.no_years')}
        getActions={getActions}
        onAction={handleMenuAction}
        sortBy={sort.sortBy}
        sortOrder={sort.sortOrder}
        onSort={sort.toggle}
        renderCard={(yr) => (
          <div className="flex min-w-0 items-start gap-3">
            <Avatar src={resolveImageUrl(apiBaseUrl, yr.image)} name={String(yr.year || "")} fallback="Y" icon={<CalendarFieldIcon />} size="h-11 w-11" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-gray-900 tabular-nums">{yr.year}</p>
              <p className="mt-0.5 truncate text-xs text-gray-600">
                <span className="font-medium text-[#0E7A43]">{yr.model?.brand?.name || "-"}</span> · {yr.model?.name || "-"}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {statusBadge(yr)}
                <DateCell inline value={yr.createdAt} />
              </div>
            </div>
          </div>
        )}
        footer={
          <CatalogPagination page={currentPage} totalPages={meta.totalPages || 1} total={meta.total || 0}
            perPage={YEARS_PER_PAGE} onPageChange={setCurrentPage} loading={loading} />
        }
      />

      <AddYearModal open={showAddModal} onClose={() => setShowAddModal(false)}
        onCreated={() => { setShowAddModal(false); setReloadVersion((v) => v + 1); }}
        showMessage={showMessage} apiBaseUrl={apiBaseUrl} />

      <EditYearModal open={showEditModal} yearItem={editYearItem}
        onClose={() => { setShowEditModal(false); setEditYearItem(null); }}
        onUpdated={() => { setShowEditModal(false); setEditYearItem(null); setReloadVersion((v) => v + 1); }}
        showMessage={showMessage} apiBaseUrl={apiBaseUrl} />

      <YearDetailsModal open={showDetailModal} yearItem={detailYearItem}
        onClose={() => { setDetailYearItem(null); setShowDetailModal(false); }} apiBaseUrl={apiBaseUrl}
        onEdit={(y) => { setDetailYearItem(null); setShowDetailModal(false); setEditYearItem(y); setShowEditModal(true); }} />

      <DeleteYearModal open={showDeleteModal} yearItem={deleteYearItem} loading={deleteLoading}
        onClose={() => { if (!deleteLoading) { setShowDeleteModal(false); setDeleteYearItem(null); } }}
        onConfirm={handleDeleteConfirm} apiBaseUrl={apiBaseUrl} />

      <CatalogConfirmModal
        open={!!statusConfirm}
        kind={statusConfirm?.status === "active" ? "activate" : "deactivate"}
        title={statusConfirm?.status === "active" ? t('catalog.confirm_activate_title', { entity: t('catalog.entity_year') }) : t('catalog.confirm_deactivate_title', { entity: t('catalog.entity_year') })}
        message={statusConfirm ? t(statusConfirm.status === "active" ? 'catalog.confirm_activate_text' : 'catalog.confirm_deactivate_text', { name: String(statusConfirm.row.year) }) : ""}
        note={statusConfirm?.status === "active" ? t('catalog.activate_note') : t('catalog.deactivate_note')}
        confirmLabel={statusConfirm?.status === "active" ? t('catalog.activate') : t('catalog.deactivate')}
        pendingLabel={t('common.saving')}
        entity={statusConfirm && { name: String(statusConfirm.row.year), image: resolveImageUrl(apiBaseUrl, statusConfirm.row.image), status: statusConfirm.row.status || "active", subtitle: [statusConfirm.row.model?.brand?.name, statusConfirm.row.model?.name].filter(Boolean).join(" · ") }}
        loading={statusLoading}
        onClose={() => !statusLoading && setStatusConfirm(null)}
        onConfirm={handleStatusConfirm}
      />

      <CatalogToast toast={toast} onClose={() => setToast((x) => ({ ...x, open: false }))} />
    </div>
  );
};

export default YearsPage;
