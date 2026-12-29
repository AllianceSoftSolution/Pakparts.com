import React, { useState, useEffect, useRef } from "react";
import { tr } from "@/i18n/tr";
import DateCell from "@/components/common/DateCell";
import FieldIconWrap from "@/components/common/FieldIconWrap";
import { CarFieldIcon, TextFieldIcon } from "@/components/common/FieldIcons";
import { useNavigate } from "react-router-dom";
import { useForm, useFieldArray, useWatch } from "react-hook-form";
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

/* ===== Add Model Modal (multiple models per brand) ===== */

const MAX_MODEL_ROWS = 50;
const emptyModelRow = () => ({ name: "", description: "", status: "active" });
const normalizeName = (v) => (v || "").trim().toLowerCase();

const AddModelModal = ({ open, onClose, onCreated, showMessage, apiBaseUrl }) => {
  const { t } = useTranslation();
  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { brand: "", models: [emptyModelRow()] } });
  const { fields, append, remove } = useFieldArray({ control, name: "models" });
  const selectedBrand = useWatch({ control, name: "brand" });

  const [brands, setBrands] = useState([]);
  const [imageFiles, setImageFiles] = useState({}); // field.id -> File
  const [imageErrors, setImageErrors] = useState({}); // field.id -> message
  const [progress, setProgress] = useState("");
  // field.id -> { file, url } so a retry after an error doesn't re-upload
  const uploadedRef = useRef({});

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

  if (!open) return null;

  const resetAll = () => {
    reset({ brand: "", models: [emptyModelRow()] });
    setImageFiles({}); setImageErrors({}); setProgress("");
    uploadedRef.current = {};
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

  // Map backend per-item errors ({ index, field, message }) onto the rows
  const applyServerErrors = (err) => {
    const list = err?.data?.errors;
    if (!Array.isArray(list) || !list.length) return false;
    let mapped = false;
    list.forEach(({ index, field, message }) => {
      if (typeof index !== "number" || index < 0 || index >= fields.length) return;
      const key = field === "description" ? "description" : "name";
      setError(`models.${index}.${key}`, { type: "server", message });
      mapped = true;
    });
    return mapped;
  };

  const onSubmit = async (values) => {
    if (!getToken()) { window.location.href = "/"; return; }
    const rows = values.models.map((m) => ({
      name: m.name.trim(),
      description: m.description?.trim() || "",
      status: m.status || "active",
    }));

    try {
      // 1) Server-side check first (duplicates, existing names) so we don't upload images for nothing
      setProgress(t("models.bulk_checking"));
      await apiPost("/api/admin/models/bulk", { brand: values.brand, models: rows, dryRun: true });

      // 2) Upload images (one per row, optional)
      const withImages = fields
        .map((field, index) => ({ field, index, file: imageFiles[field.id] }))
        .filter((r) => r.file);
      const imageUrls = {};
      for (let k = 0; k < withImages.length; k += 1) {
        const { field, index, file } = withImages[k];
        const cached = uploadedRef.current[field.id];
        if (cached && cached.file === file) { imageUrls[index] = cached.url; continue; }
        setProgress(t("models.bulk_uploading", { current: k + 1, total: withImages.length }));
        try {
          const url = await uploadFile(file);
          uploadedRef.current[field.id] = { file, url };
          imageUrls[index] = url;
        } catch (uploadErr) {
          setImageErrors((prev) => ({ ...prev, [field.id]: uploadErr.message || t("models.image_upload_failed") }));
          throw uploadErr;
        }
      }

      // 3) Create all models in one request
      setProgress(t("models.bulk_saving"));
      const data = await apiPost("/api/admin/models/bulk", {
        brand: values.brand,
        models: rows.map((row, index) => ({ ...row, image: imageUrls[index] || undefined })),
      });

      const count = data.count ?? rows.length;
      if (Array.isArray(data.errors) && data.errors.length) {
        showMessage(data.message || t("models.bulk_success", { count }), "info");
      } else {
        showMessage(count === 1 ? t("models.success") : t("models.bulk_success", { count }), "success");
      }
      resetAll();
      onCreated();
    } catch (err) {
      console.error(err);
      const mapped = applyServerErrors(err);
      showMessage(
        mapped ? `${err.message || t("models.error")} ${t("models.fix_errors")}` : err.message || t("models.error"),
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

  const canAddRow = fields.length < MAX_MODEL_ROWS;

  return (
    <ModalShell
      open
      onClose={handleClose}
      title={t('models.add_modal_title')}
      icon={<PlusIcon className="h-4 w-4" />}
      maxWidth="max-w-2xl"
      closeDisabled={!!(isSubmitting)}
      overlay={isSubmitting && <Loader overlay text={progress || undefined} />}
      hideDefaultClose
      noFooter
      bodyClassName="bg-white !pb-0"
    >
            <form className="flex min-h-full flex-col gap-5" onSubmit={handleSubmit(onSubmit)} noValidate>
              {/* Brand (shared by all rows) */}
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-900">{t('models.brand')} <span className="text-red-500">*</span></label>
                <SearchableSelect icon={<CarFieldIcon />}
                  options={brands.filter((b) => b.status === "active").map((b) => ({ value: b._id || b.id, label: b.name }))}
                  value={selectedBrand}
                  onChange={(val) => { setValue("brand", val, { shouldValidate: true }); }}
                  placeholder={t('models.select_brand')}
                  searchPlaceholder={t('models.search_brands')}
                  error={!!errors.brand}
                  disabled={isSubmitting}
                />
                <input type="hidden" {...register("brand", { required: t('models.brand_required') })} />
                {errors.brand && <p className="mt-1 text-xs text-red-600">{errors.brand.message}</p>}
                <p className="mt-1 text-xs text-gray-500">{t('models.bulk_hint')}</p>
              </div>

              {/* Model rows */}
              <div className="space-y-3">
                {fields.map((field, index) => {
                  const rowErrors = errors.models?.[index] || {};
                  return (
                    <div key={field.id} className="rounded-2xl border border-gray-200 bg-[#F5F8F6] p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold text-gray-900">{t('models.row_title', { n: index + 1 })}</p>
                        {fields.length > 1 && (
                          <button type="button" onClick={() => handleRemoveRow(index)} disabled={isSubmitting}
                            className="flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-60">
                            <span className="text-sm leading-none">×</span> {t('common.remove')}
                          </button>
                        )}
                      </div>

                      {/* Name */}
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-700">{t('models.model_name')} <span className="text-red-500">*</span></label>
                        <FieldIconWrap icon={<CarFieldIcon />} error={!!(rowErrors.name)}><input type="text" placeholder={t('models.model_name_placeholder')} maxLength={100} disabled={isSubmitting}
                          {...register(`models.${index}.name`, {
                            maxLength: { value: 100, message: t('models.name_max') },
                            validate: (value, formValues) => {
                              const key = normalizeName(value);
                              if (!key) return t('models.name_required');
                              const first = (formValues.models || []).findIndex((m) => normalizeName(m.name) === key);
                              return first === index || t('models.bulk_duplicate_row', { row: first + 1 });
                            },
                          })}
                          className={`w-full rounded-2xl border px-4 ps-10 py-2.5 text-sm bg-white focus:outline-none focus:ring-1 ${rowErrors.name ? "border-red-400 focus:border-red-500 focus:ring-red-500" : "border-gray-200 focus:border-[#0E7A43] focus:ring-[#0E7A43]"}`} /></FieldIconWrap>
                        {rowErrors.name && <p className="mt-1 text-xs text-red-600">{rowErrors.name.message}</p>}
                      </div>

                      {/* Description */}
                      <div>
                        <label className="mb-1 block text-xs font-medium text-gray-700">{t('common.description')}</label>
                        <FieldIconWrap icon={<TextFieldIcon />} error={!!(rowErrors.description)} multiline><textarea rows={2} placeholder={t('models.description_placeholder')} maxLength={500} disabled={isSubmitting}
                          {...register(`models.${index}.description`, { maxLength: { value: 500, message: t('models.description_max') } })}
                          className={`w-full rounded-2xl border px-4 ps-10 py-2 text-sm bg-white resize-none focus:outline-none focus:ring-1 ${rowErrors.description ? "border-red-400 focus:border-red-500 focus:ring-red-500" : "border-gray-200 focus:border-[#0E7A43] focus:ring-[#0E7A43]"}`} /></FieldIconWrap>
                        {rowErrors.description && <p className="mt-1 text-xs text-red-600">{rowErrors.description.message}</p>}
                      </div>

                      {/* Image + Status */}
                      <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-start">
                        <RowImagePicker
                          label={t('models.model_image')}
                          file={imageFiles[field.id] || null}
                          onChange={(file) => setRowImage(field.id, file)}
                          error={imageErrors[field.id]}
                          disabled={isSubmitting}
                        />
                        <StatusToggle
                compact label={t('common.status')}
                name={`models.${index}.status`}
                registerProps={register(`models.${index}.status`)}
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
                <button type="button" onClick={() => append(emptyModelRow())} disabled={isSubmitting || !canAddRow}
                  className="w-full rounded-2xl border border-dashed border-[#0E7A43] px-4 py-2.5 text-sm font-semibold text-[#0E7A43] hover:bg-[#EAF6EF] disabled:cursor-not-allowed disabled:opacity-50">
                  {t('models.add_another')}
                </button>
                {!canAddRow && <p className="mt-1 text-xs text-gray-500">{t('models.max_rows', { max: MAX_MODEL_ROWS })}</p>}
              </div>

              {/* Actions */}
              <div className="sticky bottom-0 z-[2] -mx-3 mt-auto flex flex-wrap items-center justify-end gap-2 border-t border-gray-200 bg-white px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6 [&>button]:flex-1 sm:[&>button]:flex-none sm:justify-between">
                <p className="text-xs text-gray-500">{t('models.rows_count', { count: fields.length })}</p>
                <div className="flex gap-3">
                  <button type="button" onClick={handleClose} disabled={isSubmitting} className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60">{t('common.cancel')}</button>
                  <button type="submit" disabled={isSubmitting} aria-busy={isSubmitting} className={`${BLACK_BTN} disabled:cursor-not-allowed disabled:opacity-80 disabled:hover:translate-y-0`}>
                  {isSubmitting && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />}
                    {isSubmitting ? (progress || t('common.saving')) : fields.length > 1 ? t('models.save_models', { count: fields.length }) : t('models.save_model')}
                  </button>
                </div>
              </div>
            </form>
    </ModalShell>
  );
};

/* ===== Edit Model Modal ===== */

const EditModelModal = ({ open, model, onClose, onUpdated, showMessage, apiBaseUrl }) => {
  const { t } = useTranslation();
  const {
    register, handleSubmit, reset, setValue, watch,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { name: "", brand: "", description: "", status: "active" } });

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [existingImage, setExistingImage] = useState("");
  const [brands, setBrands] = useState([]);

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

  useEffect(() => {
    if (open && model) {
      setValue("name", model.name || "");
      setValue("brand", model.brand?._id || model.brand || "");
      setValue("description", model.description || "");
      setValue("status", model.status || "active");
      setExistingImage(model.image || "");
      setImageFile(null); setImagePreview("");
    }
  }, [open, model, setValue]);

  useEffect(() => {
    if (!imageFile) { setImagePreview(""); return; }
    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  if (!open || !model) return null;

  const onSubmit = async (values) => {
    try {
      let imageUrl = existingImage;
      if (imageFile) {
        showMessage(t('models.uploading_new'), "info");
        imageUrl = await uploadFile(imageFile);
      }
      if (!getToken()) { window.location.href = "/"; return; }

      await apiPatch(`/api/admin/models/${model._id || model.id}`, {
          name: values.name.trim(),
          brand: values.brand,
          description: values.description?.trim() || "",
          image: imageUrl,
          status: values.status,
        });

      showMessage(t('models.update_success'), "success");
      onUpdated();
    } catch (err) {
      console.error(err);
      showMessage(err.message || t('models.update_error'), "error");
    }
  };

  const handleClose = () => { if (isSubmitting) return; onClose(); };
  const displayImage = imagePreview || resolveImageUrl(apiBaseUrl, existingImage);

  return (
    <ModalShell
      open
      onClose={handleClose}
      title={t('models.edit_modal_title')}
      icon={<TagIcon className="h-4 w-4" />}
      maxWidth="max-w-xl"
      closeDisabled={!!(isSubmitting)}
      overlay={isSubmitting && <Loader overlay />}
      hideDefaultClose
      noFooter
      bodyClassName="bg-white !pb-0"
    >
          <form className="flex min-h-full flex-col gap-5" onSubmit={handleSubmit(onSubmit)}>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-900">{t('models.model_name')} <span className="text-red-500">*</span></label>
              <FieldIconWrap icon={<CarFieldIcon />} error={!!(errors.name)}><input type="text" placeholder={t('models.model_name_placeholder')} maxLength={100}
                {...register("name", { required: tr("ui.model_name_required"), maxLength: { value: 100, message: tr("ui.max_100") } })}
                className={`w-full rounded-2xl border px-4 ps-10 py-2.5 text-sm bg-white focus:outline-none focus:ring-1 ${errors.name ? "border-red-400 focus:border-red-500 focus:ring-red-500" : "border-gray-200 focus:border-[#0E7A43] focus:ring-[#0E7A43]"}`} /></FieldIconWrap>
              {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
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
              <label className="mb-1 block text-sm font-medium text-gray-900">{t('common.description')}</label>
              <FieldIconWrap icon={<TextFieldIcon />} error={!!(false)} multiline><textarea rows={3} placeholder={t('models.description_placeholder')} maxLength={500}
                {...register("description", { maxLength: { value: 500, message: tr("ui.max_500") } })}
                className="w-full rounded-2xl border border-gray-200 px-4 ps-10 py-2.5 text-sm bg-white resize-none focus:outline-none focus:ring-1 focus:border-[#0E7A43] focus:ring-[#0E7A43]" /></FieldIconWrap>
            </div>

            <LogoDropzone
              id="edit-model-image"
              label={t('models.model_image')}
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
                {isSubmitting ? t('common.saving') : t('models.save_model')}
              </button>
            </div>
          </form>
    </ModalShell>
  );
};

/* ===== Model Details Modal ===== */

const ModelDetailsModal = ({ open, model, onClose, onEdit, apiBaseUrl }) => {
  const { t } = useTranslation();
  const [countState, setCountState] = useState({ id: null, value: null });
  const modelId = model?._id || model?.id;
  const yearCount = countState.id === modelId ? countState.value : null;

  // Related info: how many years belong to this model (meta.total, limit=1).
  useEffect(() => {
    if (!open || !modelId) return undefined;
    let cancelled = false;
    apiGet(`/api/admin/years?model=${modelId}&limit=1`)
      .then((d) => { if (!cancelled) setCountState({ id: modelId, value: d?.meta?.total ?? (d?.years || d?.data || []).length }); })
      .catch(() => { if (!cancelled) setCountState({ id: modelId, value: "–" }); });
    return () => { cancelled = true; };
  }, [open, modelId]);

  if (!open || !model) return null;
  const imageUrl = resolveImageUrl(apiBaseUrl, model.image);

  return (
    <ModalShell
      open
      onClose={onClose}
      title={t('models.details_modal_title')}
      icon={<TagIcon className="h-4 w-4" />}
      maxWidth="max-w-2xl"
      bodyClassName="bg-[#F5F8F6]"
      footer={onEdit && (
        <button type="button" onClick={() => onEdit(model)} className={BLACK_BTN}>
          <PencilIcon />{t('brands.menu_edit')}
        </button>
      )}
    >
      <div className="space-y-4">
        <DetailHero image={imageUrl} name={model.name} subtitle={model.brand?.name} fallback="M"
          status={model.status || "active"} activeLabel={t('common.active')} inactiveLabel={t('common.inactive')} />
        <StatTiles items={[
          { key: "brand", label: t('models.brand'), value: model.brand?.name || "-", small: true },
          { key: "years", label: t('catalog.years_count'), value: yearCount, loading: yearCount === null },
          { key: "created", label: t('models.created_at'), value: <FriendlyDate value={model.createdAt} />, small: true },
        ]} />
        <SectionCard icon={<TagIcon className="h-4 w-4" />} title={t('common.description')}>
          <p className="whitespace-pre-line break-words text-sm text-gray-700">{model.description || t('catalog.no_description')}</p>
        </SectionCard>
        <SectionCard icon={<CalendarIcon className="h-4 w-4" />} title={t('catalog.details_section')}>
          <InfoGrid rows={[
            { label: t('models.created_at'), value: <FriendlyDate value={model.createdAt} /> },
            { label: t('catalog.updated_at'), value: <FriendlyDate value={model.updatedAt} /> },
            model.createdBy && { label: t('models.created_by'), value: model.createdBy.fullName || model.createdBy.email || "-", wide: true },
          ]} />
        </SectionCard>
      </div>
    </ModalShell>
  );
};

/* ===== Delete Model Modal ===== */

const DeleteModelModal = ({ open, model, loading, onClose, onConfirm, apiBaseUrl }) => {
  const { t } = useTranslation();
  if (!open || !model) return null;
  return (
    <CatalogConfirmModal
      open
      kind="delete"
      title={t('models.delete_modal_title')}
      message={t('models.delete_confirm', { name: model.name })}
      note={t('models.delete_years_warning')}
      confirmLabel={t('common.delete')}
      pendingLabel={t('common.deleting')}
      entity={{ name: model.name, image: resolveImageUrl(apiBaseUrl, model.image), status: model.status || "active", subtitle: model.brand?.name, fallback: "M" }}
      loading={loading}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
};

/* ===== Main Models Page ===== */

const MODELS_PER_PAGE = 10;

const ModelsPage = () => {
  const { t } = useTranslation();
  const apiBaseUrl = API_BASE_URL;
  const navigate = useNavigate();

  const [models, setModels] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadVersion, setReloadVersion] = useState(0);

  const [brandFilter, setBrandFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const sort = useListSort(() => setCurrentPage(1));
  const [allBrands, setAllBrands] = useState([]);

  const [currentPage, setCurrentPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1, hasNextPage: false });

  const [showAddModal, setShowAddModal] = useState(false);
  const [editModel, setEditModel] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [detailModel, setDetailModel] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [deleteModelItem, setDeleteModelItem] = useState(null);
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

  useEffect(() => {
    const timer = setTimeout(() => { setDebouncedSearch(searchInput.trim()); setCurrentPage(1); }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => { setCurrentPage(1); }, [brandFilter, statusFilter]);

  // Fetch models
  useEffect(() => {
    const controller = new AbortController();
    const fetchModels = async () => {
      try {
        setLoading(true); setError("");
        if (!getToken()) { navigate("/"); return; }

        const params = new URLSearchParams({ page: String(currentPage), limit: String(MODELS_PER_PAGE) });
        if (debouncedSearch) params.set("search", debouncedSearch);
        if (brandFilter) params.set("brand", brandFilter);
        if (statusFilter) params.set("status", statusFilter);
        applySortParams(params, { sortBy: sort.sortBy, sortOrder: sort.sortOrder });

        const data = await apiGet(`/api/admin/models?${params}`, { signal: controller.signal });

        const list = data.models || data.data || [];
        setModels(list);
        setMeta(data.meta || { total: list.length, totalPages: 1, hasNextPage: false });
      } catch (err) {
        if (err.name === "AbortError") return;
        console.error(err);
        setError(err.message || tr("ui.err_load_models"));
        setModels([]); setMeta({ total: 0, totalPages: 1, hasNextPage: false });
      } finally { if (!controller.signal.aborted) setLoading(false); }
    };
    fetchModels();
    return () => controller.abort();
  }, [apiBaseUrl, navigate, reloadVersion, currentPage, debouncedSearch, brandFilter, statusFilter, sort.sortBy, sort.sortOrder]);

  // Runs only after the user confirms in the status popup.
  const handleStatusConfirm = async () => {
    if (!statusConfirm) return;
    const { row, status: newStatus } = statusConfirm;
    try {
      setStatusLoading(true);
      if (!getToken()) { navigate("/"); return; }
      await apiPatch(`/api/admin/models/${row._id || row.id}`, { status: newStatus });
      showMessage(newStatus === "active" ? t('catalog.activated_toast', { name: row.name }) : t('catalog.deactivated_toast', { name: row.name }), "success");
      setStatusConfirm(null);
      setReloadVersion((v) => v + 1);
    } catch (err) {
      console.error(err);
      showMessage(err.message || t('catalog.status_error'), "error");
    } finally { setStatusLoading(false); }
  };

  const handleMenuAction = (action, row) => {
    switch (action) {
      case "Details": setDetailModel(row); setShowDetailModal(true); break;
      case "Edit": setEditModel(row); setShowEditModal(true); break;
      case "Set Active": setStatusConfirm({ row, status: "active" }); break;
      case "Set Inactive": setStatusConfirm({ row, status: "inactive" }); break;
      case "Delete": setDeleteModelItem(row); setShowDeleteModal(true); break;
      default: break;
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModelItem) return;
    try {
      setDeleteLoading(true);
      if (!getToken()) { window.location.href = "/"; return; }
      await apiDelete(`/api/admin/models/${deleteModelItem._id || deleteModelItem.id}`);
      showMessage(t('catalog.deleted_toast', { name: deleteModelItem.name }), "success");
      setShowDeleteModal(false); setDeleteModelItem(null);
      setReloadVersion((v) => v + 1);
    } catch (err) {
      console.error(err);
      showMessage(err.message || tr("ui.err_delete_model"), "error");
    } finally { setDeleteLoading(false); }
  };

  const getActions = (model) => {
    const isActive = model.status !== "inactive";
    return [
      { action: "Details", label: t('brands.menu_details') },
      { action: "Edit", label: t('brands.menu_edit') },
      { action: isActive ? "Set Inactive" : "Set Active", label: isActive ? t('brands.menu_set_inactive') : t('brands.menu_set_active') },
      { action: "Delete", label: t('brands.menu_delete') },
    ];
  };

  const statusBadge = (model) => (
    <ActiveBadge active={model.status !== "inactive"} activeLabel={t('common.active')} inactiveLabel={t('common.inactive')} />
  );

  const columns = [
    {
      key: "name",
      label: t('models.model_name'),
      sortField: "name",
      render: (model) => (
        <div className="flex min-w-0 items-center gap-3">
          <Avatar src={resolveImageUrl(apiBaseUrl, model.image)} name={model.name} fallback="M" icon={<CarFieldIcon />} />
          <span className="truncate font-semibold text-gray-900" title={model.name}>{model.name}</span>
        </div>
      ),
    },
    {
      key: "brand",
      label: t('models.brand'),
      width: 160,
      render: (model) => <span className="block truncate text-sm text-gray-700">{model.brand?.name || "-"}</span>,
    },
    {
      key: "description",
      label: t('common.description'),
      width: "28%",
      render: (model) => <span className="line-clamp-2 text-sm text-gray-600" title={model.description || ""}>{model.description || "-"}</span>,
    },
    { key: "status", label: t('common.status'), sortField: "status", width: 120, render: statusBadge },
    {
      key: "createdAt",
      label: t('models.created_at'),
      sortField: "createdAt",
      width: 150,
      render: (model) => <DateCell value={model.createdAt} />,
    },
  ];

  const hasActive = Boolean(brandFilter) || Boolean(statusFilter) || Boolean(searchInput.trim());

  return (
    <div className="pb-8">
      <CatalogHeader
        icon={<CarFieldIcon />}
        title={t('models.heading')}
        subtitle={t('models.subtitle')}
        actionLabel={t('models.add_button')}
        onAction={() => setShowAddModal(true)}
      />

      <CatalogToolbar
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        placeholder={t('models.search_placeholder')}
        loading={loading}
        hasActive={hasActive}
        onClear={() => { setSearchInput(""); setBrandFilter(""); setStatusFilter(""); }}
      >
        <CatalogFilter
          id="models-brand-filter"
          label={t('models.brand')}
          icon={<CarFieldIcon />}
          searchable
          value={brandFilter}
          onChange={setBrandFilter}
          options={[{ value: "", label: t('models.all_brands') }, ...allBrands.map((b) => ({ value: b._id || b.id, label: b.name }))]}
        />
        <CatalogFilter
          id="models-status-filter"
          label={t('common.status')}
          className="sm:w-44"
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
        rows={models}
        loading={loading}
        emptyTitle={t('models.no_models')}
        getActions={getActions}
        onAction={handleMenuAction}
        sortBy={sort.sortBy}
        sortOrder={sort.sortOrder}
        onSort={sort.toggle}
        minWidth={820}
        renderCard={(model) => (
          <div className="flex min-w-0 items-start gap-3">
            <Avatar src={resolveImageUrl(apiBaseUrl, model.image)} name={model.name} fallback="M" icon={<CarFieldIcon />} size="h-11 w-11" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-gray-900">{model.name}</p>
              <p className="mt-0.5 truncate text-xs font-medium text-[#0E7A43]">{model.brand?.name || "-"}</p>
              {model.description && <p className="mt-0.5 line-clamp-2 text-xs text-gray-500">{model.description}</p>}
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {statusBadge(model)}
                <DateCell inline value={model.createdAt} />
              </div>
            </div>
          </div>
        )}
        footer={
          <CatalogPagination page={currentPage} totalPages={meta.totalPages || 1} total={meta.total || 0}
            perPage={MODELS_PER_PAGE} onPageChange={setCurrentPage} loading={loading} />
        }
      />

      <AddModelModal open={showAddModal} onClose={() => setShowAddModal(false)}
        onCreated={() => { setShowAddModal(false); setReloadVersion((v) => v + 1); }}
        showMessage={showMessage} apiBaseUrl={apiBaseUrl} />

      <EditModelModal open={showEditModal} model={editModel}
        onClose={() => { setShowEditModal(false); setEditModel(null); }}
        onUpdated={() => { setShowEditModal(false); setEditModel(null); setReloadVersion((v) => v + 1); }}
        showMessage={showMessage} apiBaseUrl={apiBaseUrl} />

      <ModelDetailsModal open={showDetailModal} model={detailModel}
        onClose={() => { setDetailModel(null); setShowDetailModal(false); }} apiBaseUrl={apiBaseUrl}
        onEdit={(m) => { setDetailModel(null); setShowDetailModal(false); setEditModel(m); setShowEditModal(true); }} />

      <DeleteModelModal open={showDeleteModal} model={deleteModelItem} loading={deleteLoading}
        onClose={() => { if (!deleteLoading) { setShowDeleteModal(false); setDeleteModelItem(null); } }}
        onConfirm={handleDeleteConfirm} apiBaseUrl={apiBaseUrl} />

      <CatalogConfirmModal
        open={!!statusConfirm}
        kind={statusConfirm?.status === "active" ? "activate" : "deactivate"}
        title={statusConfirm?.status === "active" ? t('catalog.confirm_activate_title', { entity: t('catalog.entity_model') }) : t('catalog.confirm_deactivate_title', { entity: t('catalog.entity_model') })}
        message={statusConfirm ? t(statusConfirm.status === "active" ? 'catalog.confirm_activate_text' : 'catalog.confirm_deactivate_text', { name: statusConfirm.row.name }) : ""}
        note={statusConfirm?.status === "active" ? t('catalog.activate_note') : t('catalog.deactivate_note')}
        confirmLabel={statusConfirm?.status === "active" ? t('catalog.activate') : t('catalog.deactivate')}
        pendingLabel={t('common.saving')}
        entity={statusConfirm && { name: statusConfirm.row.name, image: resolveImageUrl(apiBaseUrl, statusConfirm.row.image), status: statusConfirm.row.status || "active", subtitle: statusConfirm.row.brand?.name }}
        loading={statusLoading}
        onClose={() => !statusLoading && setStatusConfirm(null)}
        onConfirm={handleStatusConfirm}
      />

      <CatalogToast toast={toast} onClose={() => setToast((x) => ({ ...x, open: false }))} />
    </div>
  );
};

export default ModelsPage;
