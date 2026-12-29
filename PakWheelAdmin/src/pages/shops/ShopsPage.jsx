import React, { useState } from "react";
import { ActionIcon } from "@/components/common/CatalogIcons";
import { useTranslation } from "react-i18next";

import Toast from "@/components/shops/ui/Toast";
import ShopFilters from "@/components/shops/table/ShopFilters";
import ShopStatsCards from "@/components/shops/stats/ShopStatsCards";
import ShopTable from "@/components/shops/table/ShopTable";
import ShopRowActionsMenu from "@/components/shops/ui/ShopRowActionsMenu";
import ResetPasswordModal from "@/components/shops/modals/ResetPasswordModal";
import SuspendUserModal from "@/components/shops/modals/SuspendUserModal";
import DeleteShopModal from "@/components/shops/modals/DeleteShopModal";
import ViewShopModal from "@/components/shops/modals/ViewShopModal";
import ShopFormModal from "@/components/shops/modals/ShopFormModal";
import CreateShopModal from "@/components/shops/modals/CreateShopModal";
import ShopReviewsModal from "@/components/shops/modals/ShopReviewsModal";
import useShopManagement from "@/hooks/useShopManagement";
import { StoreIcon, PlusIcon } from "@/components/shops/ui/ShopPageIcons";

const ShopsPage = () => {
  const { t } = useTranslation();
  const {
    rows,
    stats,
    merchants,
    brands,
    areas,
    page,
    limit,
    totalPages,
    totalCount,
    handlePageChange,
    statusFilter,
    handleStatusFilterChange,
    docFilter,
    handleDocFilterChange,
    sortBy,
    sortOrder,
    handleSortChange,
    clearFilters,
    searchInput,
    setSearchInput,
    loading,
    error,
    menuState,
    closeMenu,
    handleMenuOpen,
    handleMenuAction,
    resetRow,
    resetLoading,
    setResetRow,
    handleResetConfirm,
    suspendRow,
    suspendLoading,
    setSuspendRow,
    handleSuspendConfirm,
    activateRow,
    activateLoading,
    setActivateRow,
    handleActivateConfirm,
    deleteRow,
    deleteLoading,
    setDeleteRow,
    handleDeleteConfirm,
    viewShopId,
    setViewShopId,
    shopModalOpen,
    shopModalMode,
    shopInitial,
    closeShopModal,
    handleShopSaved,
    showMerchantForm,
    openMerchantForm,
    closeMerchantForm,
    handleMerchantCreated,
    toast,
    showMessage,
    closeToast,
    downloadingDocsId,
  } = useShopManagement();

  const [selectedShopForReviews, setSelectedShopForReviews] = useState(null);
  const selectedMenuRow = menuState.row;

  // Rows with an action in flight show a spinner instead of the actions button
  const busyRowIds = [
    downloadingDocsId,
    resetLoading && (resetRow?.id || resetRow?.ownerId),
    suspendLoading && (suspendRow?.id || suspendRow?.ownerId),
    activateLoading && (activateRow?.id || activateRow?.ownerId),
    deleteLoading && (deleteRow?.id || deleteRow?.ownerId),
  ].filter(Boolean);

  // Build the row menu: every action is listed; ones that don't apply are
  // disabled with a reason instead of being silently hidden.
  const buildMenuActions = (row) => {
    if (!row) return [];
    const hasShop = row.hasShop !== false && Boolean(row.id);
    const accountStatus = String(row.merchantStatus || row.status || "").toLowerCase();
    const isActive = accountStatus === "active";
    const needsShop = t("users.action_requires_shop");

    const items = [
      { action: "View Details", label: t("users.menu_view_details"), disabled: !hasShop, disabledReason: needsShop },
      { action: "Edit", label: t("users.menu_edit_shop"), disabled: !hasShop, disabledReason: needsShop },
      (() => {
        const docsCount = Number(row.documentsCount ?? 0);
        const isDownloading = Boolean(downloadingDocsId);
        return {
          action: "Download All Document",
          label: downloadingDocsId === row.id ? t("users.docs_downloading") : t("users.menu_download_docs"),
          disabled: !hasShop || docsCount === 0 || isDownloading,
          disabledReason: !hasShop
            ? needsShop
            : docsCount === 0
              ? t("users.docs_none_reason")
              : t("users.docs_download_in_progress"),
        };
      })(),
      { divider: true },
      { action: "Reset Password", label: t("users.menu_reset_password") },
      isActive
        ? { action: "Suspend User", label: t("users.menu_suspend_user"), danger: true }
        : { action: "Activate User", label: t("users.menu_activate_user"), success: true },
      { divider: true },
      {
        action: "Delete Shop",
        label: t("users.menu_delete_shop"),
        danger: true,
        disabled: !hasShop,
        disabledReason: t("users.delete_requires_shop"),
      },
    ];
    // Icons, same set as the catalog menus (dividers untouched)
    return items.map((it) => (it.divider ? it : { ...it, icon: <ActionIcon action={it.action} /> }));
  };
  const menuActions = buildMenuActions(selectedMenuRow);

  const handleViewReviews = (shop) => {
    setSelectedShopForReviews(shop);
  };

  return (
    <div className="pb-8">
      <div className="relative overflow-hidden rounded-3xl border border-gray-200/80 bg-gradient-to-br from-white via-white to-[#EAF6EF] px-6 py-6 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_12px_32px_-16px_rgba(79,70,229,0.25)] sm:px-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 end-[-4rem] h-48 w-48 rounded-full bg-[#0E7A43]/10 blur-3xl"
        />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4 text-start">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0E7A43] to-[#0E7A43] text-white shadow-[0_10px_24px_-8px_rgba(79,70,229,0.6)]">
              <StoreIcon className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
                {t("users.heading")}
              </h1>
              <p className="mt-1 text-sm text-[#0E7A43]">
                {t("users.subtitle")}
              </p>
            </div>
          </div>
          <div>
            <button
              type="button"
              onClick={openMerchantForm}
              className="inline-flex items-center gap-2 rounded-xl bg-black px-5 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgba(0,0,0,0.5)] transition hover:-translate-y-0.5 hover:bg-gray-900 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#0E7A43]/30"
            >
              <PlusIcon className="h-4 w-4" />
              {t("users.add_new_merchant")}
            </button>
          </div>
        </div>
      </div>

      <ShopFilters
        loading={loading}
        searchInput={searchInput}
        onSearchChange={setSearchInput}
        statusFilter={statusFilter}
        onStatusChange={handleStatusFilterChange}
        docFilter={docFilter}
        onDocChange={handleDocFilterChange}
        onClearFilters={clearFilters}
      />

      <ShopStatsCards
        stats={stats}
        activeFilter={statusFilter}
        onFilterChange={handleStatusFilterChange}
      />

      {error && (
        <div className="mt-4 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {error}
        </div>
      )}

      <ShopTable
        rows={rows}
        loading={loading}
        page={page}
        limit={limit}
        totalCount={totalCount}
        totalPages={totalPages}
        onPageChange={handlePageChange}
        onMenuOpen={handleMenuOpen}
        onViewReviews={handleViewReviews}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSortChange={handleSortChange}
        busyRowIds={busyRowIds}
      />

      <ShopRowActionsMenu
        open={menuState.open}
        anchorEl={menuState.anchorEl}
        row={selectedMenuRow}
        items={menuActions}
        onAction={handleMenuAction}
        onClose={closeMenu}
      />

      <ResetPasswordModal
        row={resetRow}
        loading={resetLoading}
        onClose={() => setResetRow(null)}
        onConfirm={handleResetConfirm}
      />

      <SuspendUserModal
        row={suspendRow}
        loading={suspendLoading}
        onClose={() => setSuspendRow(null)}
        onConfirm={handleSuspendConfirm}
      />

      <SuspendUserModal
        mode="activate"
        row={activateRow}
        loading={activateLoading}
        onClose={() => setActivateRow(null)}
        onConfirm={handleActivateConfirm}
      />

      <DeleteShopModal
        row={deleteRow}
        loading={deleteLoading}
        onClose={() => setDeleteRow(null)}
        onConfirm={handleDeleteConfirm}
      />

      {viewShopId && (
        <ViewShopModal
          shopId={viewShopId}
          merchantJoinedAt={rows.find((r) => r.id === viewShopId)?.joinedAt}
          merchantLastLogin={rows.find((r) => r.id === viewShopId)?.lastLogin}
          onClose={() => setViewShopId(null)}
          showMessage={showMessage}
        />
      )}

      <ShopFormModal
        open={shopModalOpen}
        mode={shopModalMode}
        initial={shopInitial}
        merchants={merchants}
        brands={brands}
        areas={areas}
        onClose={closeShopModal}
        onSaved={handleShopSaved}
        showMessage={showMessage}
      />

      <CreateShopModal
        open={showMerchantForm}
        onClose={closeMerchantForm}
        onCreated={handleMerchantCreated}
        showMessage={showMessage}
        brands={brands}
        areas={areas}
      />

      {selectedShopForReviews && (
        <ShopReviewsModal
          shop={selectedShopForReviews}
          onClose={() => setSelectedShopForReviews(null)}
        />
      )}

      <Toast
        open={toast.open}
        type={toast.type}
        message={toast.message}
        onClose={closeToast}
      />
    </div>
  );
};

export default ShopsPage;
