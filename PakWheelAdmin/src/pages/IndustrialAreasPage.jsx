import React, { useEffect, useState } from "react";
import { tr } from "@/i18n/tr";
import DateCell from "@/components/common/DateCell";
import FieldIconWrap from "@/components/common/FieldIconWrap";
import { BuildingFieldIcon, MapPinFieldIcon } from "@/components/common/FieldIcons";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { useTranslation } from 'react-i18next';
import { ModalShell, SectionCard, FriendlyDate } from "@/components/shops/ui/ModalKit";
import CatalogConfirmModal from "@/components/common/CatalogConfirm";
import { DetailHero, StatTiles, InfoGrid } from "@/components/common/CatalogDetail";
import { BLACK_BTN } from "@/components/common/catalogStyles";
import { PencilIcon } from "@/components/common/CatalogIcons";
import { PlusIcon, MapPinIcon, TrashIcon } from "@/components/shops/ui/ShopPageIcons";
import { getToken, apiGet, apiPost, apiPatch, apiDelete } from "@/services/api";
import Loader from "@/components/common/Loader";
import { CatalogHeader, CatalogToolbar, CatalogTable, CatalogPagination, CatalogToast } from "@/components/common/CatalogKit";
import { useListSort, applySortParams } from "@/components/common/catalogSort";

/* helpers */

/* ===== Add Industrial Area Modal ===== */
const AddIndustrialAreaModal = ({ open, onClose, onCreated, showMessage }) => {
  const { t } = useTranslation();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { name: "", city: "", country: "" },
  });

  if (!open) return null;

  const onSubmit = async (values) => {
    try {
      if (!getToken()) {
        window.location.href = "/";
        return;
      }

      await apiPost("/api/admin/industrial-areas", {
          name: values.name.trim(),
          city: values.city?.trim() || "",
          country: values.country?.trim() || "",
        });

      showMessage(t('industrial_areas.success'), "success");
      onCreated();
      reset();
    } catch (err) {
      console.error(err);
      showMessage(err.message || t('industrial_areas.error'), "error");
      throw err;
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
      title={t('industrial_areas.add_area')}
      icon={<PlusIcon className="h-4 w-4" />}
      maxWidth="max-w-xl"
      closeDisabled={!!(isSubmitting)}
      overlay={isSubmitting && <Loader overlay />}
      hideDefaultClose
      noFooter
      bodyClassName="bg-white !pb-0"
    >
          <form
            className="flex min-h-full flex-col gap-5"
            onSubmit={handleSubmit(onSubmit)}
          >
            {/* Name */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-900">
                {t('industrial_areas.name_label')}
              </label>
              <FieldIconWrap icon={<BuildingFieldIcon />} error={!!(errors.name)}><input
                type="text"
                placeholder={t('industrial_areas.name_placeholder')}
                maxLength={150}
                {...register("name", {
                  required: tr("ui.name_required"),
                  maxLength: {
                    value: 150,
                    message: tr("ui.name_max_150"),
                  },
                })}
                className={`w-full rounded-2xl border px-4 ps-10 py-2.5 text-sm bg-white focus:outline-none focus:ring-1 ${
                  errors.name
                    ? "border-red-400 focus:border-red-500 focus:ring-red-500"
                    : "border-gray-200 focus:border-[#0E7A43] focus:ring-[#0E7A43]"
                }`}
              /></FieldIconWrap>
              {errors.name && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.name.message}
                </p>
              )}
            </div>

            {/* City */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-900">
                {t('industrial_areas.city_label')}
              </label>
              <FieldIconWrap icon={<MapPinFieldIcon />} error={!!(errors.city)}><input
                type="text"
                placeholder={t('industrial_areas.city_placeholder')}
                maxLength={100}
                {...register("city", {
                  maxLength: {
                    value: 100,
                    message: tr("ui.city_max_100"),
                  },
                })}
                className={`w-full rounded-2xl border px-4 ps-10 py-2.5 text-sm bg-white focus:outline-none focus:ring-1 ${
                  errors.city
                    ? "border-red-400 focus:border-red-500 focus:ring-red-500"
                    : "border-gray-200 focus:border-[#0E7A43] focus:ring-[#0E7A43]"
                }`}
              /></FieldIconWrap>
              {errors.city && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.city.message}
                </p>
              )}
            </div>

            {/* Country */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-900">
                {t('industrial_areas.country_label')}
              </label>
              <FieldIconWrap icon={<MapPinFieldIcon />} error={!!(errors.country)}><input
                type="text"
                placeholder={t('industrial_areas.country_placeholder')}
                maxLength={100}
                {...register("country", {
                  maxLength: {
                    value: 100,
                    message: tr("ui.country_max_100"),
                  },
                })}
                className={`w-full rounded-2xl border px-4 ps-10 py-2.5 text-sm bg-white focus:outline-none focus:ring-1 ${
                  errors.country
                    ? "border-red-400 focus:border-red-500 focus:ring-red-500"
                    : "border-gray-200 focus:border-[#0E7A43] focus:ring-[#0E7A43]"
                }`}
              /></FieldIconWrap>
              {errors.country && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.country.message}
                </p>
              )}
            </div>

            {/* Actions */}
            <div className="sticky bottom-0 z-[2] -mx-3 mt-auto flex flex-wrap items-center justify-end gap-2 border-t border-gray-200 bg-white px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6 [&>button]:flex-1 sm:[&>button]:flex-none">
              <button
                type="button"
                onClick={handleClose}
                disabled={isSubmitting}
                className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60"
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                aria-busy={isSubmitting}
                className={`${BLACK_BTN} disabled:cursor-not-allowed disabled:opacity-80 disabled:hover:translate-y-0`}
              >
                {isSubmitting && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />}
                {isSubmitting ? t('common.saving') : t('industrial_areas.button')}
              </button>
            </div>
          </form>
    </ModalShell>
  );
};

/* ===== Edit Industrial Area Modal ===== */
const EditIndustrialAreaModal = ({
  open,
  area,
  onClose,
  onUpdated,
  showMessage,
}) => {
  const { t } = useTranslation();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { name: "", city: "", country: "" },
  });

  useEffect(() => {
    if (!open || !area) return;
    setValue("name", area.name || "");
    setValue("city", area.city || "");
    setValue("country", area.country || "");
  }, [open, area, setValue]);

  if (!open || !area) return null;

  const onSubmit = async (values) => {
    try {
      if (!getToken()) {
        window.location.href = "/";
        return;
      }

      const id = area._id || area.id;

      await apiPatch(`/api/admin/industrial-areas/${id}`, {
          name: values.name.trim(),
          city: values.city?.trim() || "",
          country: values.country?.trim() || "",
        });

      showMessage(t('industrial_areas.update_success'), "success");
      onUpdated();
      reset();
    } catch (err) {
      console.error(err);
      showMessage(err.message || t('industrial_areas.update_error'), "error");
      throw err;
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
      title={"Edit Industrial Area"}
      icon={<MapPinIcon className="h-4 w-4" />}
      maxWidth="max-w-xl"
      closeDisabled={!!(isSubmitting)}
      overlay={isSubmitting && <Loader overlay />}
      hideDefaultClose
      noFooter
      bodyClassName="bg-white !pb-0"
    >
          <form
            className="flex min-h-full flex-col gap-5"
            onSubmit={handleSubmit(onSubmit)}
          >
            {/* Name */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-900">
                {t('industrial_areas.name_label')}
              </label>
              <FieldIconWrap icon={<BuildingFieldIcon />} error={!!(errors.name)}><input
                type="text"
                placeholder={t('industrial_areas.name_placeholder')}
                maxLength={150}
                {...register("name", {
                  required: tr("ui.name_required"),
                  maxLength: {
                    value: 150,
                    message: tr("ui.name_max_150"),
                  },
                })}
                className={`w-full rounded-2xl border px-4 ps-10 py-2.5 text-sm bg-white focus:outline-none focus:ring-1 ${
                  errors.name
                    ? "border-red-400 focus:border-red-500 focus:ring-red-500"
                    : "border-gray-200 focus:border-[#0E7A43] focus:ring-[#0E7A43]"
                }`}
              /></FieldIconWrap>
              {errors.name && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.name.message}
                </p>
              )}
            </div>

            {/* City */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-900">
                {t('industrial_areas.city_label')}
              </label>
              <FieldIconWrap icon={<MapPinFieldIcon />} error={!!(errors.city)}><input
                type="text"
                placeholder={t('industrial_areas.city_placeholder')}
                maxLength={100}
                {...register("city", {
                  maxLength: {
                    value: 100,
                    message: tr("ui.city_max_100"),
                  },
                })}
                className={`w-full rounded-2xl border px-4 ps-10 py-2.5 text-sm bg-white focus:outline-none focus:ring-1 ${
                  errors.city
                    ? "border-red-400 focus:border-red-500 focus:ring-red-500"
                    : "border-gray-200 focus:border-[#0E7A43] focus:ring-[#0E7A43]"
                }`}
              /></FieldIconWrap>
              {errors.city && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.city.message}
                </p>
              )}
            </div>

            {/* Country */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-900">
                {t('industrial_areas.country_label')}
              </label>
              <FieldIconWrap icon={<MapPinFieldIcon />} error={!!(errors.country)}><input
                type="text"
                placeholder={t('industrial_areas.country_placeholder')}
                maxLength={100}
                {...register("country", {
                  maxLength: {
                    value: 100,
                    message: tr("ui.country_max_100"),
                  },
                })}
                className={`w-full rounded-2xl border px-4 ps-10 py-2.5 text-sm bg-white focus:outline-none focus:ring-1 ${
                  errors.country
                    ? "border-red-400 focus:border-red-500 focus:ring-red-500"
                    : "border-gray-200 focus:border-[#0E7A43] focus:ring-[#0E7A43]"
                }`}
              /></FieldIconWrap>
              {errors.country && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.country.message}
                </p>
              )}
            </div>

            {/* Actions */}
            <div className="sticky bottom-0 z-[2] -mx-3 mt-auto flex flex-wrap items-center justify-end gap-2 border-t border-gray-200 bg-white px-3 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6 [&>button]:flex-1 sm:[&>button]:flex-none">
              <button
                type="button"
                onClick={handleClose}
                disabled={isSubmitting}
                className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60"
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                aria-busy={isSubmitting}
                className={`${BLACK_BTN} disabled:cursor-not-allowed disabled:opacity-80 disabled:hover:translate-y-0`}
              >
                {isSubmitting && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />}
                {isSubmitting ? t('common.saving') : t('common.save_changes')}
              </button>
            </div>
          </form>
    </ModalShell>
  );
};

// Helper: determine if current user can manage areas
const canManageAreas = () => {
  try {
    const userStr = window.localStorage.getItem("authUser") || window.sessionStorage.getItem("authUser");
    const user = userStr ? JSON.parse(userStr) : null;
    if (!user) return false;
    return user.role === "admin"; // only admin can add/edit/delete
  } catch {
    return false;
  }
};

/* ===== Details Modal ===== */
const IndustrialAreaDetailsModal = ({ open, area, onClose, onEdit }) => {
  const { t } = useTranslation();
  if (!open || !area) return null;
  const location = [area.city, area.country].filter(Boolean).join(", ");

  return (
    <ModalShell
      open
      onClose={onClose}
      title={t('catalog.area_details_title')}
      icon={<MapPinIcon className="h-4 w-4" />}
      maxWidth="max-w-2xl"
      bodyClassName="bg-[#F5F8F6]"
      footer={onEdit && (
        <button type="button" onClick={() => onEdit(area)} className={BLACK_BTN}>
          <PencilIcon />{t('brands.menu_edit')}
        </button>
      )}
    >
      <div className="space-y-4">
        <DetailHero name={area.name || "-"} subtitle={location} icon={<MapPinIcon />} />
        <StatTiles items={[
          { key: "city", label: t('catalog.city'), value: area.city || "-", small: true },
          { key: "country", label: t('catalog.country'), value: area.country || "-", small: true },
          { key: "created", label: t('models.created_at'), value: <FriendlyDate value={area.createdAt} />, small: true },
        ]} />
        <SectionCard icon={<MapPinIcon className="h-4 w-4" />} title={t('catalog.details_section')}>
          <InfoGrid rows={[
            { label: t('catalog.area_name'), value: area.name || "-", wide: true },
            { label: t('catalog.location'), value: location || "-", wide: true },
            { label: t('models.created_at'), value: <FriendlyDate value={area.createdAt} /> },
            { label: t('catalog.updated_at'), value: <FriendlyDate value={area.updatedAt} /> },
          ]} />
        </SectionCard>
      </div>
    </ModalShell>
  );
};

/* ===== Delete Modal ===== */
const DeleteIndustrialAreaModal = ({ open, area, loading, onClose, onConfirm }) => {
  const { t } = useTranslation();
  if (!open || !area) return null;
  return (
    <CatalogConfirmModal
      open
      kind="delete"
      title={t('catalog.area_delete_title')}
      message={t('catalog.area_delete_text', { name: area.name })}
      note={t('catalog.delete_note')}
      confirmLabel={t('common.delete')}
      pendingLabel={t('common.deleting')}
      entity={{ name: area.name, subtitle: [area.city, area.country].filter(Boolean).join(", "), fallback: "A" }}
      loading={loading}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
};

/* ===== Main Industrial Areas Page ===== */
const AREAS_PER_PAGE = 10;

const IndustrialAreasPage = () => {
  const [areas, setAreas] = useState([]);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadVersion, setReloadVersion] = useState(0);

  const [currentPage, setCurrentPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1, hasNextPage: false });

  const [showAddModal, setShowAddModal] = useState(false);
  const [detailArea, setDetailArea] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  const [editArea, setEditArea] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);

  const [deleteArea, setDeleteArea] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [toast, setToast] = useState({
    open: false,
    type: "success",
    message: "",
  });

  const sort = useListSort(() => setCurrentPage(1));

  const navigate = useNavigate();
  const { t } = useTranslation();

  const showMessage = (message, type = "success") => {
    setToast({ open: true, type, message });
    setTimeout(() => setToast((t) => ({ ...t, open: false })), 3000);
  };

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => { setDebouncedSearch(searchInput.trim()); setCurrentPage(1); }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // fetch industrial areas from API (server-side pagination + search)
  useEffect(() => {
    const controller = new AbortController();

    const fetchAreas = async () => {
      try {
        setLoading(true);
        setError("");

        if (!getToken()) {
          navigate("/");
          return;
        }

        const params = new URLSearchParams({ page: String(currentPage), limit: String(AREAS_PER_PAGE) });
        if (debouncedSearch) params.set("search", debouncedSearch);
        applySortParams(params, { sortBy: sort.sortBy, sortOrder: sort.sortOrder });

        const data = await apiGet(`/api/admin/industrial-areas?${params}`, {
          signal: controller.signal,
        });

        const list = data.data || data.areas || [];
        setAreas(list);
        const m = data.meta || {};
        setMeta({
          total: m.total || list.length,
          totalPages: m.totalPages || 1,
          hasNextPage: currentPage < (m.totalPages || 1),
        });
      } catch (err) {
        if (err.name === "AbortError") return;
        console.error(err);
        setError(err.message || t('industrial_areas.load_error'));
        setAreas([]);
        setMeta({ total: 0, totalPages: 1, hasNextPage: false });
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchAreas();
    return () => controller.abort();
  }, [navigate, reloadVersion, currentPage, debouncedSearch, sort.sortBy, sort.sortOrder]);

  const handleMenuAction = (action, row) => {
    if (action === "Details") {
      setDetailArea(row);
      setShowDetailModal(true);
      return;
    }
    if (action === "Edit") {
      setEditArea(row);
      setShowEditModal(true);
      return;
    }
    if (action === "Delete") {
      setDeleteArea(row);
      setShowDeleteModal(true);
      return;
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteArea) return;
    try {
      setDeleteLoading(true);
      const token = getToken();
      if (!token) {
        navigate("/");
        return;
      }

      const id = deleteArea._id || deleteArea.id;

      await apiDelete(`/api/admin/industrial-areas/${id}`);

      showMessage(t('catalog.deleted_toast', { name: deleteArea?.name || "" }), "success");
      setShowDeleteModal(false);
      setDeleteArea(null);
      setReloadVersion((v) => v + 1);
    } catch (err) {
      console.error(err);
      showMessage(err.message || tr("ui.err_delete_area"), "error");
    } finally {
      setDeleteLoading(false);
    }
  };

  const getActions = () =>
    canManageAreas()
      ? [
          { action: "Details", label: t("brands.menu_details") },
          { action: "Edit", label: t("brands.menu_edit") },
          { action: "Delete", label: t("brands.menu_delete") },
        ]
      : [{ action: "Details", label: t("brands.menu_details") }];

  const columns = [
    {
      key: "name",
      label: t("industrial_areas.col_name"),
      sortField: "name",
      render: (area) => (
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#EAF6EF] to-[#D5ECDE] text-[#0E7A43] [&>svg]:h-4 [&>svg]:w-4">
            <BuildingFieldIcon />
          </span>
          <span className="truncate font-semibold text-gray-900" title={area.name}>{area.name}</span>
        </div>
      ),
    },
    { key: "city", label: t("industrial_areas.col_city"), sortField: "city", width: "20%", render: (area) => <span className="block truncate text-sm text-gray-700">{area.city || "-"}</span> },
    { key: "country", label: t("industrial_areas.col_country"), sortField: "country", width: "20%", render: (area) => <span className="block truncate text-sm text-gray-700">{area.country || "-"}</span> },
    {
      key: "createdAt",
      label: t("industrial_areas.col_created_at"),
      sortField: "createdAt",
      width: 150,
      render: (area) => <DateCell value={area.createdAt} />,
    },
  ];

  return (
    <div className="pb-8">
      <CatalogHeader
        icon={<MapPinFieldIcon />}
        title={t('industrial_areas.heading')}
        subtitle={t('industrial_areas.subtitle')}
        actionLabel={t('industrial_areas.add_area')}
        onAction={canManageAreas() ? () => setShowAddModal(true) : undefined}
      />

      <CatalogToolbar
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        placeholder={t('industrial_areas.search_placeholder')}
        loading={loading}
        hasActive={Boolean(searchInput.trim())}
        onClear={() => setSearchInput("")}
      />

      {error && <div className="mt-4 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</div>}

      <CatalogTable
        actionsVariant="dark"
        columns={columns}
        rows={areas}
        loading={loading}
        emptyTitle={t('industrial_areas.no_results')}
        getActions={getActions}
        onAction={handleMenuAction}
        sortBy={sort.sortBy}
        sortOrder={sort.sortOrder}
        onSort={sort.toggle}
        minWidth={700}
        renderCard={(area) => (
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#EAF6EF] to-[#D5ECDE] text-[#0E7A43] [&>svg]:h-5 [&>svg]:w-5">
              <BuildingFieldIcon />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-gray-900">{area.name}</p>
              <p className="mt-0.5 flex min-w-0 items-center gap-1 text-xs text-gray-600 [&>svg]:h-3.5 [&>svg]:w-3.5 [&>svg]:shrink-0">
                <MapPinFieldIcon />
                <span className="truncate">{[area.city, area.country].filter(Boolean).join(", ") || "-"}</span>
              </p>
              <p className="mt-1"><DateCell inline value={area.createdAt} /></p>
            </div>
          </div>
        )}
        footer={
          <CatalogPagination page={currentPage} totalPages={meta.totalPages || 1} total={meta.total || 0}
            perPage={AREAS_PER_PAGE} onPageChange={setCurrentPage} loading={loading} />
        }
      />

      {/* Modals */}
      <AddIndustrialAreaModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        onCreated={() => {
          setShowAddModal(false);
          setReloadVersion((v) => v + 1);
        }}
        showMessage={showMessage}
      />

      <IndustrialAreaDetailsModal
        open={showDetailModal}
        area={detailArea}
        onClose={() => {
          setDetailArea(null);
          setShowDetailModal(false);
        }}
        onEdit={canManageAreas() ? (a) => { setDetailArea(null); setShowDetailModal(false); setEditArea(a); setShowEditModal(true); } : undefined}
      />

      <EditIndustrialAreaModal
        open={showEditModal}
        area={editArea}
        onClose={() => {
          setEditArea(null);
          setShowEditModal(false);
        }}
        onUpdated={() => {
          setEditArea(null);
          setShowEditModal(false);
          setReloadVersion((v) => v + 1);
        }}
        showMessage={showMessage}
      />

      <DeleteIndustrialAreaModal
        open={showDeleteModal}
        area={deleteArea}
        loading={deleteLoading}
        onClose={() => {
          if (!deleteLoading) {
            setShowDeleteModal(false);
            setDeleteArea(null);
          }
        }}
        onConfirm={handleDeleteConfirm}
      />

      <CatalogToast toast={toast} onClose={() => setToast((x) => ({ ...x, open: false }))} />
    </div>
  );
};

export default IndustrialAreasPage;