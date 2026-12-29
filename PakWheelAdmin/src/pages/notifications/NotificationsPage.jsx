import React, { useEffect, useRef, useState } from "react";
import { tr } from "@/i18n/tr";
import DateCell from "@/components/common/DateCell";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useTranslation } from 'react-i18next';
import { ModalShell, SectionCard, FriendlyDate } from "@/components/shops/ui/ModalKit";
import CatalogConfirmModal from "@/components/common/CatalogConfirm";
import { DetailHero, StatTiles, InfoGrid } from "@/components/common/CatalogDetail";
import { BLACK_BTN } from "@/components/common/catalogStyles";
import { ExternalIcon, BinIcon } from "@/components/common/CatalogIcons";
import { XIcon } from "@/components/shops/ui/ShopPageIcons";
import { PulseIcon } from "@/components/shops/ui/ShopPageIcons";
import { getToken, apiGet, apiPost, apiDelete } from "@/services/api";
import Loader from "@/components/common/Loader";
import { CatalogHeader, CatalogToolbar, CatalogFilter, CatalogTable, CatalogPagination, CatalogToast } from "@/components/common/CatalogKit";
import { useListSort, applySortParams } from "@/components/common/catalogSort";
import { MessageFieldIcon, UserFieldIcon, TextFieldIcon } from "@/components/common/FieldIcons";
import FieldIconWrap from "@/components/common/FieldIconWrap";

/* Helpers */


/* ===== Notification Form Modal (react-hook-form) ===== */

const NotificationFormModal = ({ open, onClose, onCreated, showToast }) => {
  const { t } = useTranslation();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      title: "",
      body: "",
      audience: "all",
    },
  });

  if (!open) return null;

  const onSubmit = async (values) => {
    try {
      if (!getToken()) {
        window.location.href = "/";
        return;
      }

      const data = await apiPost("/api/admin/notifications", {
          title: values.title.trim(),
          body: values.body.trim(),
          audience: values.audience,
        });

      if (onCreated) onCreated(data.notification);
      reset();

      // In-app inbox always gets the DB row; tray push is a separate Expo→FCM path.
      const push = data?.push || {};
      const sentTo = typeof push.sentTo === "number" ? push.sentTo : null;
      const attempted = typeof push.attempted === "number" ? push.attempted : null;
      const pushErrors = Array.isArray(push.errors) ? push.errors : [];

      if (sentTo === 0) {
        showToast(
          tr("ui.push_none"),
          "error"
        );
      } else if (sentTo != null && pushErrors.length > 0) {
        showToast(
          tr("ui.push_partial", { count: `${sentTo}${attempted != null ? `/${attempted}` : ""}`, errors: pushErrors.length }),
          "error"
        );
      } else if (sentTo != null) {
        showToast(
          tr("ui.push_ok", { count: `${sentTo}${attempted != null ? `/${attempted}` : ""}` }),
          "success"
        );
      } else {
        showToast(t("notifications.success"), "success");
      }
    } catch (err) {
      console.error(err);
      showToast(err.message || t('notifications.error'), "error");
      throw err; // let RHF stop submitting state correctly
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
      title={t('notifications.modal_heading')}
      icon={<PulseIcon className="h-4 w-4" />}
      maxWidth="max-w-lg"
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
            {/* Title */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-900">
                {t('notifications.title_label')} <span className="text-red-500">*</span>
              </label>
              <FieldIconWrap icon={<MessageFieldIcon />} error={!!errors.title}><input
                aria-invalid={!!errors.title}
                type="text"
                placeholder={t('notifications.title_placeholder')}
                maxLength={150}
                {...register("title", {
                  required: tr("ui.title_required"),
                  maxLength: {
                    value: 150,
                    message: tr("ui.title_max_150"),
                  },
                })}
                className={`w-full rounded-2xl border px-4 ps-10 py-2.5 text-sm bg-white focus:outline-none focus:ring-1 ${
                  errors.title
                    ? "border-red-400 focus:border-red-500 focus:ring-red-500"
                    : "border-gray-200 focus:border-[#0E7A43] focus:ring-[#0E7A43]"
                }`}
              /></FieldIconWrap>
              {errors.title && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.title.message}
                </p>
              )}
            </div>

            {/* Description */}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-900">
                {t('notifications.body_label')} <span className="text-red-500">*</span>
              </label>
              <FieldIconWrap icon={<TextFieldIcon />} error={!!errors.body} multiline><textarea
                aria-invalid={!!errors.body}
                rows={4}
                maxLength={2000}
                placeholder={t('notifications.body_placeholder')}
                {...register("body", {
                  required: tr("ui.description_required"),
                  maxLength: {
                    value: 2000,
                    message: tr("ui.description_max_2000"),
                  },
                })}
                className={`w-full rounded-2xl border px-4 ps-10 py-2.5 text-sm bg-white resize-none focus:outline-none focus:ring-1 ${
                  errors.body
                    ? "border-red-400 focus:border-red-500 focus:ring-red-500"
                    : "border-gray-200 focus:border-[#0E7A43] focus:ring-[#0E7A43]"
                }`}
              /></FieldIconWrap>
              {errors.body && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.body.message}
                </p>
              )}
            </div>

            {/* Audience */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-900">
                {t('notifications.audience_label')}
              </label>
              <div className="flex flex-wrap gap-3 text-xs sm:text-sm">
                {[
                  { value: "all", label: t('notifications.audience_all') },
                  { value: "users", label: t('notifications.audience_users') },
                  { value: "merchants", label: t('notifications.audience_merchants') },
                ].map((opt) => (
                  <label key={opt.value}>
                    <input
                      type="radio"
                      value={opt.value}
                      className="peer sr-only"
                      {...register("audience", {
                        required: tr("ui.audience_required"),
                      })}
                    />
                    <span className="rounded-full border px-4 py-1.5 font-medium transition peer-checked:border-[#0E7A43] peer-checked:bg-[#0E7A43] peer-checked:text-white border-gray-200 bg-white text-gray-700 hover:bg-gray-50">
                      {opt.label}
                    </span>
                  </label>
                ))}
              </div>
              {errors.audience && (
                <p className="mt-1 text-xs text-red-600">
                  {errors.audience.message}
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
                {isSubmitting ? t('notifications.sending') : t('notifications.button')}
              </button>
            </div>
          </form>
    </ModalShell>
  );
};

/* ===== Quick view (detail popup) ===== */

const NotificationQuickView = ({ notification: n, audienceLabel, onClose, onOpen }) => {
  const { t } = useTranslation();
  if (!n) return null;
  const creator = n.createdBy && (n.createdBy.fullName || n.createdBy.email);
  return (
    <ModalShell
      open
      onClose={onClose}
      title={t('catalog.notification_details_title')}
      icon={<PulseIcon className="h-4 w-4" />}
      maxWidth="max-w-2xl"
      bodyClassName="bg-[#F5F8F6]"
      footer={
        <button type="button" onClick={() => onOpen(n)} className={BLACK_BTN}>
          <ExternalIcon />{t('catalog.open_full_page')}
        </button>
      }
    >
      <div className="space-y-4">
        <DetailHero name={n.title || "-"} subtitle={audienceLabel(n.audience)} icon={<PulseIcon />}
          badge={<span className="rounded-full bg-[#EAF6EF] px-3 py-1 text-xs font-semibold text-[#0E7A43]">{t('catalog.sent')}</span>} />
        <StatTiles items={[
          { key: "aud", label: t('notifications.audience_label'), value: audienceLabel(n.audience), small: true },
          { key: "date", label: t('catalog.sent_on'), value: <FriendlyDate value={n.createdAt} />, small: true },
          ...(creator ? [{ key: "by", label: t('models.created_by'), value: creator, small: true }] : []),
        ]} />
        <SectionCard icon={<PulseIcon className="h-4 w-4" />} title={t('catalog.message')}>
          <p className="whitespace-pre-line break-words text-sm leading-relaxed text-gray-700">{n.body || "-"}</p>
        </SectionCard>
        <SectionCard icon={<PulseIcon className="h-4 w-4" />} title={t('catalog.details_section')}>
          <InfoGrid rows={[
            { label: t('notifications.audience_label'), value: audienceLabel(n.audience) },
            { label: t('catalog.sent_on'), value: <FriendlyDate value={n.createdAt} /> },
          ]} />
          <p className="mt-3 text-xs text-gray-500">{t('catalog.sent_count_note')}</p>
        </SectionCard>
      </div>
    </ModalShell>
  );
};

/* ===== NotificationsPage (list + RHF form + toast) ===== */

const NotificationsPage = () => {
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [audienceFilter, setAudienceFilter] = useState("");
  const sort = useListSort(() => setPage(1));

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [quickView, setQuickView] = useState(null);
  const [deleteItem, setDeleteItem] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [reloadVersion, setReloadVersion] = useState(0);

  // Bulk selection (current page only) + bulk / delete-all confirm
  const [selected, setSelected] = useState(() => new Set());
  const [bulkConfirm, setBulkConfirm] = useState(null); // "selected" | "all" | null
  const [bulkLoading, setBulkLoading] = useState(false);
  const [serverTime, setServerTime] = useState(null);

  const [toast, setToast] = useState({
    open: false,
    type: "success",
    message: "",
  });

  const navigate = useNavigate();
  const { t } = useTranslation();

  // One timer at a time, so an older toast's timeout can't hide a newer toast.
  const toastTimer = useRef(null);
  useEffect(() => () => clearTimeout(toastTimer.current), []);
  const showToast = (message, type = "success") => {
    setToast({ open: true, type, message });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(
      () => setToast((t) => ({ ...t, open: false })),
      3000
    );
  };

  // debounce search input
  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(id);
  }, [searchInput]);

  // fetch notifications (list)
  useEffect(() => {
    const controller = new AbortController();

    const fetchData = async () => {
      try {
        setLoading(true);
        setLoadError("");

        if (!getToken()) {
          navigate("/");
          return;
        }

        const params = new URLSearchParams();
        params.set("page", String(page));
        params.set("limit", String(limit));
        if (search) params.set("search", search);
        if (audienceFilter) params.set("audience", audienceFilter);
        applySortParams(params, { sortBy: sort.sortBy, sortOrder: sort.sortOrder });

        const data = await apiGet(
          `/api/admin/notifications?${params.toString()}`,
          { signal: controller.signal }
        );

        const list = data.data || [];
        setRows(list);
        setServerTime(data.meta?.serverTime || null);
        // keep only selections that are still on this page
        const onPage = new Set(list.map((r) => String(r.id || r._id)));
        setSelected((prev) => (prev.size ? new Set([...prev].filter((id) => onPage.has(id))) : prev));
        setTotalCount(data.meta?.total || 0);
        setTotalPages(data.meta?.totalPages || 1);
      } catch (err) {
        if (err.name === "AbortError") return;
        console.error(err);
        setLoadError(err.message || tr("ui.err_load_notifications"));
        setRows([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchData();
    return () => controller.abort();
  }, [page, limit, search, navigate, reloadVersion, audienceFilter, sort.sortBy, sort.sortOrder]);

  const handleRowClick = (row) => {
    navigate(`/dashboard/notifications/${row.id}`);
  };

  // After deleting, stay on the page unless it no longer exists (e.g. the
  // last items of the last page were removed), then reload.
  const refreshAfterDelete = (deletedCount, { toFirstPage = false } = {}) => {
    const remaining = Math.max(totalCount - deletedCount, 0);
    const lastPage = Math.max(Math.ceil(remaining / limit), 1);
    setPage((p) => (toFirstPage ? 1 : Math.min(p, lastPage)));
    setReloadVersion((v) => v + 1);
  };

  const rowId = (r) => String(r.id || r._id);
  const toggleRow = (row, checked) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (checked) next.add(rowId(row)); else next.delete(rowId(row));
      return next;
    });
  const toggleAll = (checked) => setSelected(checked ? new Set(rows.map(rowId)) : new Set());
  const clearSelection = () => setSelected(new Set());
  const selectedCount = rows.filter((r) => selected.has(rowId(r))).length;
  const hasFilters = Boolean(search) || Boolean(audienceFilter);

  const handleBulkConfirm = async () => {
    if (!bulkConfirm) return;
    try {
      setBulkLoading(true);
      if (!getToken()) { navigate("/"); return; }
      let res;
      if (bulkConfirm === "selected") {
        const ids = rows.map(rowId).filter((id) => selected.has(id));
        res = await apiPost("/api/admin/notifications/bulk-delete", { ids });
      } else {
        res = await apiPost("/api/admin/notifications/delete-all", {
          confirm: true,
          ...(search ? { search } : {}),
          ...(audienceFilter ? { audience: audienceFilter } : {}),
          ...(serverTime ? { createdBefore: serverTime } : {}),
        });
      }
      const count = Number(res?.deletedCount) || 0;
      showToast(t('notifications.deleted_count', { count }), "success");
      const wasAll = bulkConfirm === "all";
      setBulkConfirm(null);
      clearSelection();
      refreshAfterDelete(count, { toFirstPage: wasAll });
    } catch (err) {
      console.error(err);
      showToast(err.message || t('notifications.bulk_delete_error'), "error");
    } finally { setBulkLoading(false); }
  };

  // Delete runs only after Confirm in the popup.
  const handleDeleteConfirm = async () => {
    if (!deleteItem) return;
    try {
      setDeleteLoading(true);
      if (!getToken()) { navigate("/"); return; }
      await apiDelete(`/api/admin/notifications/${deleteItem.id || deleteItem._id}`);
      showToast(t('catalog.notification_deleted'), "success");
      setDeleteItem(null);
      refreshAfterDelete(1);
    } catch (err) {
      console.error(err);
      showToast(err.message || t('catalog.delete_error'), "error");
    } finally { setDeleteLoading(false); }
  };

  const handleAction = (action, row) => {
    if (action === "Details") setQuickView(row);
    else if (action === "Open") handleRowClick(row);
    else if (action === "Delete") setDeleteItem(row);
  };

  const onNotificationCreated = () => {
    setShowForm(false);
    setReloadVersion((v) => v + 1);
  };

  const audienceLabel = (aud) =>
    aud === "users"
      ? t('notifications.audience_users')
      : aud === "merchants"
      ? t('notifications.audience_merchants')
      : t('notifications.audience_all');

  const audienceBadge = (row) => (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
        row.audience === "users"
          ? "bg-sky-50 text-sky-700 ring-sky-600/20"
          : row.audience === "merchants"
          ? "bg-amber-50 text-amber-700 ring-amber-600/20"
          : "bg-[#EAF6EF] text-[#0E7A43] ring-[#0E7A43]/20"
      }`}
    >
      {audienceLabel(row.audience)}
    </span>
  );

  const columns = [
    {
      key: "title",
      label: t('notifications.title_label'),
      sortField: "title",
      width: "26%",
      render: (row) => (
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#EAF6EF] to-[#D5ECDE] text-[#0E7A43] [&>svg]:h-4 [&>svg]:w-4">
            <MessageFieldIcon />
          </span>
          <span className="truncate font-semibold text-gray-900" title={row.title}>{row.title}</span>
        </div>
      ),
    },
    {
      key: "body",
      label: t('notifications.body_label'),
      render: (row) => <span className="line-clamp-2 text-sm text-gray-600" title={row.body || ""}>{row.body || "-"}</span>,
    },
    { key: "audience", label: t('notifications.audience_label'), sortField: "audience", width: 140, render: audienceBadge },
    {
      key: "createdAt",
      label: t('notifications.date'),
      sortField: "createdAt",
      width: 150,
      render: (row) => <DateCell value={row.createdAt} />,
    },
  ];

  return (
    <div className="pb-8">
      <CatalogHeader
        icon={<MessageFieldIcon />}
        title={t('notifications.heading')}
        subtitle={t('notifications.subtitle')}
        actionLabel={t('notifications.create_button')}
        onAction={() => setShowForm(true)}
      />

      <CatalogToolbar
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        placeholder={t('notifications.search_placeholder')}
        loading={loading}
        hasActive={Boolean(audienceFilter) || Boolean(searchInput.trim())}
        onClear={() => { setSearchInput(""); setAudienceFilter(""); setPage(1); }}
      >
        <CatalogFilter
          id="notifications-audience-filter"
          label={t('notifications.audience_label')}
          icon={<UserFieldIcon />}
          value={audienceFilter}
          onChange={(v) => { setAudienceFilter(v); setPage(1); }}
          options={[
            { value: "", label: t('notifications.filter_all_audiences') },
            { value: "all", label: t('notifications.audience_all') },
            { value: "users", label: t('notifications.audience_users') },
            { value: "merchants", label: t('notifications.audience_merchants') },
          ]}
        />
        <button
          type="button"
          data-delete-all
          onClick={() => setBulkConfirm("all")}
          disabled={loading || bulkLoading || totalCount === 0}
          className="inline-flex h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-gray-900 bg-white px-4 text-sm font-semibold text-gray-900 transition hover:bg-gray-900 hover:text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-black/20 disabled:cursor-not-allowed disabled:border-gray-300 disabled:text-gray-400 disabled:hover:bg-white sm:w-auto"
        >
          <BinIcon className="h-4 w-4" />
          {hasFilters ? t('notifications.delete_all_matching') : t('notifications.delete_all')}
        </button>
      </CatalogToolbar>

      {selectedCount > 0 && (
        <div
          data-selection-bar
          role="region"
          aria-label={t('notifications.selected_count', { count: selectedCount })}
          className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-gray-900 px-4 py-3 text-white shadow-[0_12px_32px_-16px_rgba(0,0,0,0.6)] [&>button]:h-11 [&>button]:min-w-0 [&>button]:whitespace-nowrap"
        >
          <p className="me-auto min-w-0 truncate text-sm font-semibold" aria-live="polite">{t('notifications.selected_count', { count: selectedCount })}</p>
            <button
              type="button"
              onClick={clearSelection}
              disabled={bulkLoading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/30 px-4 text-sm font-semibold text-white transition hover:bg-white/10 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30 disabled:opacity-60"
            >
              <XIcon className="h-3.5 w-3.5" />
              {t('notifications.clear_selection')}
            </button>
            <button
              type="button"
              data-delete-selected
              onClick={() => setBulkConfirm("selected")}
              disabled={bulkLoading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-gray-900 transition sm:w-auto hover:bg-gray-100 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30 disabled:opacity-60"
            >
              <BinIcon className="h-4 w-4" />
              {t('notifications.delete_selected')}
            </button>
        </div>
      )}

      {loadError && <div className="mt-4 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{loadError}</div>}

      <CatalogTable
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id || r._id}
        loading={loading}
        emptyTitle={t('notifications.no_results')}
        onRowClick={handleRowClick}
        actionsVariant="dark"
        getActions={() => [
          { action: "Details", label: t('catalog.quick_view') },
          { action: "Open", label: t('catalog.open_full_page') },
          { action: "Delete", label: t('brands.menu_delete') },
        ]}
        onAction={handleAction}
        selection={{
          selectedKeys: selected,
          onToggleRow: toggleRow,
          onToggleAll: toggleAll,
          allLabel: t('notifications.select_all_page'),
          rowLabel: (row) => t('notifications.select_row', { title: row.title || "" }),
          disabled: bulkLoading,
        }}
        sortBy={sort.sortBy}
        sortOrder={sort.sortOrder}
        onSort={sort.toggle}
        minWidth={760}
        renderCard={(row) => (
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-gray-900">{row.title}</p>
            <p className="mt-0.5 line-clamp-2 text-xs text-gray-600">{row.body}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {audienceBadge(row)}
              <DateCell inline value={row.createdAt} />
            </div>
          </div>
        )}
        footer={
          <CatalogPagination page={page} totalPages={totalPages} total={totalCount} perPage={limit}
            onPageChange={(p) => setPage(Math.min(Math.max(p, 1), totalPages))} loading={loading} />
        }
      />

      {/* Notification Form Modal */}
      <NotificationFormModal
        open={showForm}
        onClose={() => setShowForm(false)}
        onCreated={onNotificationCreated}
        showToast={showToast}
      />

      <NotificationQuickView notification={quickView} audienceLabel={audienceLabel}
        onClose={() => setQuickView(null)} onOpen={(n) => { setQuickView(null); handleRowClick(n); }} />

      <CatalogConfirmModal
        open={!!deleteItem}
        kind="delete"
        title={t('notification_detail.confirm_delete_title')}
        message={t('notification_detail.confirm_delete_message')}
        note={t('catalog.notification_delete_note')}
        confirmLabel={t('notification_detail.confirm_delete_button')}
        pendingLabel={t('common.deleting')}
        entity={deleteItem && { name: deleteItem.title, subtitle: audienceLabel(deleteItem.audience), fallback: "N" }}
        loading={deleteLoading}
        onClose={() => !deleteLoading && setDeleteItem(null)}
        onConfirm={handleDeleteConfirm}
      />

      <CatalogConfirmModal
        open={!!bulkConfirm}
        kind="delete"
        title={bulkConfirm === "selected"
          ? t('notifications.bulk_confirm_title')
          : hasFilters ? t('notifications.all_confirm_title_filtered') : t('notifications.all_confirm_title')}
        message={bulkConfirm === "selected"
          ? t('notifications.bulk_confirm_message')
          : hasFilters ? t('notifications.all_confirm_message_filtered') : t('notifications.all_confirm_message')}
        note={bulkConfirm === "selected" ? t('notifications.bulk_note') : t('notifications.all_note')}
        confirmLabel={t('notifications.bulk_confirm_button')}
        pendingLabel={t('common.deleting')}
        entity={bulkConfirm && {
          name: t('notifications.count', { count: bulkConfirm === "selected" ? selectedCount : totalCount }),
          subtitle: bulkConfirm === "selected"
            ? t('notifications.bulk_confirm_subtitle', { page })
            : hasFilters
            ? [search && t('notifications.scope_search', { q: search }), audienceFilter && t('notifications.scope_audience', { a: audienceLabel(audienceFilter) })].filter(Boolean).join(" · ")
            : t('notifications.scope_all'),
          fallback: "N",
          icon: <MessageFieldIcon />,
        }}
        loading={bulkLoading}
        onClose={() => !bulkLoading && setBulkConfirm(null)}
        onConfirm={handleBulkConfirm}
      />

      <CatalogToast toast={toast} onClose={() => setToast((x) => ({ ...x, open: false }))} />
    </div>
  );
};

export default NotificationsPage;