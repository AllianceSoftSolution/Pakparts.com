// src/hooks/useShopManagement.js
import { useState, useEffect, useCallback } from "react";
import { tr } from "@/i18n/tr";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { normalizeList } from "@/utils/helpers";
import { API_ENDPOINTS } from "@/utils/constants";
import { getMenuPosition } from "@/components/common/RowActionsMenu";
import {
  getToken,
  apiGet,
  apiPost,
  apiPatch,
  apiDelete,
  apiDownload,
  saveBlob,
  isUnauthorized,
} from "@/services/api";

// Status values the analytics cards / table filter support ("" = all)
export const SHOP_STATUS_FILTERS = ["active", "suspended", "pending"];

export const SHOP_DOC_FILTERS = ["verified", "unverified"];
export const SHOP_SORT_FIELDS = [
  "ownerName",
  "shopName",
  "email",
  "status",
  "documentation",
  // "lastLogin" / "createdAt" are still accepted by the API but not shown in the table
];

const pickFrom = (allowed, value) => (allowed.includes(value) ? value : "");

const normalizeStatusFilter = (value) => {
  const lowered = String(value || "").toLowerCase();
  return SHOP_STATUS_FILTERS.includes(lowered) ? lowered : "";
};

const useShopManagement = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Status filter (driven by the analytics cards, persisted in ?status=)
  const statusFilter = normalizeStatusFilter(searchParams.get("status"));
  const docFilter = pickFrom(
    SHOP_DOC_FILTERS,
    String(searchParams.get("docStatus") || "").toLowerCase()
  );
  const sortBy = pickFrom(SHOP_SORT_FIELDS, searchParams.get("sortBy") || "");
  const sortOrder = sortBy
    ? searchParams.get("sortOrder") === "asc" ? "asc" : "desc"
    : "";

  // Data states
  const [rows, setRows] = useState([]);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalActive: 0,
    totalSuspended: 0,
    totalPending: 0,
  });

  // Pagination
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Search
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  // Loading & Error
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Context Menu
  const [menuState, setMenuState] = useState({
    open: false,
    row: null,
    top: 0,
    left: 0,
    anchorEl: null,
  });

  // Modal states
  const [resetRow, setResetRow] = useState(null);
  const [suspendRow, setSuspendRow] = useState(null);
  const [activateRow, setActivateRow] = useState(null);
  const [deleteRow, setDeleteRow] = useState(null);
  const [viewShopId, setViewShopId] = useState(null);

  // Loading states for modals
  const [resetLoading, setResetLoading] = useState(false);
  const [suspendLoading, setSuspendLoading] = useState(false);
  const [activateLoading, setActivateLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Form modals
  const [showMerchantForm, setShowMerchantForm] = useState(false);
  const [shopModalOpen, setShopModalOpen] = useState(false);
  const [shopModalMode, setShopModalMode] = useState("create");
  const [shopInitial, setShopInitial] = useState(null);

  // Dropdown data
  const [merchants, setMerchants] = useState([]);
  const [brands, setBrands] = useState([]);
  const [areas, setAreas] = useState([]);

  // Toast
  const [toast, setToast] = useState({
    open: false,
    type: "success",
    message: "",
  });

  // Reload trigger
  const [reloadVersion, setReloadVersion] = useState(0);

  // Show message helper
  const showMessage = useCallback((message, type = "success") => {
    setToast({ open: true, type, message });
    setTimeout(() => setToast((t) => ({ ...t, open: false })), 3000);
  }, []);

  // Close toast
  const closeToast = useCallback(() => {
    setToast((t) => ({ ...t, open: false }));
  }, []);

  // Update one or more URL query params (empty value removes it), reset page
  const updateQueryParams = useCallback(
    (updates) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          Object.entries(updates).forEach(([key, value]) => {
            if (value) next.set(key, value);
            else next.delete(key);
          });
          return next;
        },
        { replace: true }
      );
      setPage(1);
    },
    [setSearchParams]
  );

  const handleStatusFilterChange = useCallback(
    (nextStatus) => updateQueryParams({ status: normalizeStatusFilter(nextStatus) }),
    [updateQueryParams]
  );

  const handleDocFilterChange = useCallback(
    (nextDoc) =>
      updateQueryParams({
        docStatus: pickFrom(SHOP_DOC_FILTERS, String(nextDoc || "").toLowerCase()),
      }),
    [updateQueryParams]
  );

  // Cycle: none -> asc -> desc -> none
  const handleSortChange = useCallback(
    (field) => {
      const valid = pickFrom(SHOP_SORT_FIELDS, field);
      if (!valid) return;
      if (sortBy !== valid) {
        updateQueryParams({ sortBy: valid, sortOrder: "asc" });
      } else if (sortOrder === "asc") {
        updateQueryParams({ sortBy: valid, sortOrder: "desc" });
      } else {
        updateQueryParams({ sortBy: "", sortOrder: "" });
      }
    },
    [sortBy, sortOrder, updateQueryParams]
  );

  const clearFilters = useCallback(() => {
    setSearchInput("");
    setSearch("");
    updateQueryParams({ status: "", docStatus: "" });
  }, [updateQueryParams]);

  // Debounce search
  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(id);
  }, [searchInput]);

  // Load dropdown options (merchants, brands, areas)
  useEffect(() => {
    const controller = new AbortController();

    const loadOptions = async () => {
      try {
        const token = getToken();
        if (!token) {
          navigate("/");
          return;
        }

        const [mData, bData, aData] = await Promise.all([
          apiGet(`${API_ENDPOINTS.MERCHANTS}?limit=1000`, { signal: controller.signal }),
          apiGet(`${API_ENDPOINTS.BRANDS}?limit=1000`, { signal: controller.signal }),
          apiGet(`${API_ENDPOINTS.INDUSTRIAL_AREAS}?limit=100`, { signal: controller.signal }),
        ]);

        setMerchants(normalizeList(mData));
        setBrands(normalizeList(bData));
        setAreas(normalizeList(aData));
      } catch (err) {
        if (err.name === "AbortError") return;
        if (isUnauthorized(err)) {
          navigate("/");
          return;
        }
        console.error("loadOptions error:", err);
      }
    };

    loadOptions();
    return () => controller.abort();
  }, [navigate]);

  // Fetch list + stats
  useEffect(() => {
    const controller = new AbortController();

    const fetchData = async () => {
      try {
        setLoading(true);
        setError("");

        const token = getToken();
        if (!token) {
          navigate("/");
          return;
        }

        const params = new URLSearchParams();
        params.set("page", String(page));
        params.set("limit", String(limit));
        if (search) params.set("search", search);
        if (statusFilter) params.set("status", statusFilter);
        if (docFilter) params.set("docStatus", docFilter);
        if (sortBy) {
          params.set("sortBy", sortBy);
          params.set("sortOrder", sortOrder);
        }

        // Backend returns every merchant (with or without a shop) plus stats
        // computed from the same base query, so table totals match the cards.
        const shopsData = await apiGet(
          `${API_ENDPOINTS.USERS_SHOPS}?${params.toString()}`,
          { signal: controller.signal }
        );

        const shopRows = shopsData?.data || [];
        setRows(
          shopRows.map((row) => ({
            ...row,
            hasShop: row.hasShop ?? Boolean(row.id),
          }))
        );
        setTotalCount(shopsData?.meta?.total || 0);
        setTotalPages(shopsData?.meta?.totalPages || 1);
        setStats({
          totalUsers: shopsData?.meta?.stats?.totalUsers || 0,
          totalActive: shopsData?.meta?.stats?.totalActive || 0,
          totalSuspended: shopsData?.meta?.stats?.totalSuspended || 0,
          totalPending: shopsData?.meta?.stats?.totalPending || 0,
        });
      } catch (err) {
        if (err.name === "AbortError") return;
        if (isUnauthorized(err)) {
          navigate("/");
          return;
        }
        console.error("fetchData error:", err);
        setError(err.message || tr("ui.err_load_users"));
        setRows([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchData();
    return () => controller.abort();
  }, [page, limit, search, statusFilter, docFilter, sortBy, sortOrder, navigate, reloadVersion]);

  // Context menu helpers
  const closeMenu = useCallback(() => {
    setMenuState({ open: false, row: null, top: 0, left: 0, anchorEl: null });
  }, []);

  const handleMenuOpen = useCallback((event, row) => {
    event.stopPropagation();
    const anchorEl = event.currentTarget;
    const { top, left } = getMenuPosition(event);
    // Clicking the same trigger again toggles the menu closed
    setMenuState((prev) =>
      prev.open && prev.anchorEl === anchorEl
        ? { open: false, row: null, top: 0, left: 0, anchorEl: null }
        : { open: true, row, top, left, anchorEl }
    );
  }, []);

  // Download documents: one ZIP with every document category, saved to disk
  const [downloadingDocsId, setDownloadingDocsId] = useState(null);
  const handleDownloadDocuments = useCallback(
    async (row) => {
      if (!row?.id || downloadingDocsId) return;
      const token = getToken();
      if (!token) {
        navigate("/");
        return;
      }

      setDownloadingDocsId(row.id);
      showMessage(t("users.docs_download_preparing"), "info");
      try {
        const { blob, fileName, headers } = await apiDownload(
          `/api/admin/shops/${row.id}/documents/download`
        );
        const safeName =
          String(row.shopName || "shop")
            .trim()
            .replace(/[\\/:*?"<>|]+/g, "")
            .replace(/\s+/g, "-") || "shop";
        saveBlob(blob, fileName || `${safeName}-documents.zip`);

        const missing = Number(headers.get("X-Documents-Missing") || 0);
        showMessage(
          missing > 0
            ? t("users.docs_download_partial", { count: missing })
            : t("users.docs_download_success"),
          missing > 0 ? "info" : "success"
        );
      } catch (err) {
        console.error(err);
        if (isUnauthorized(err)) {
          navigate("/");
          return;
        }
        showMessage(err.message || t("users.docs_download_failed"), "error");
      } finally {
        setDownloadingDocsId(null);
      }
    },
    [navigate, showMessage, t, downloadingDocsId]
  );

  // Menu action handler
  const handleMenuAction = useCallback(
    (action, row) => {
      switch (action) {
        case "View Details":
          setViewShopId(row.id);
          break;

        case "Edit":
          setShopModalMode("edit");
          setShopInitial({ id: row.id });
          setShopModalOpen(true);
          break;

        case "Reset Password":
          setResetRow(row);
          break;

        case "Suspend User":
          setSuspendRow(row);
          break;

        case "Activate User":
          setActivateRow(row);
          break;

        case "Download All Document":
          handleDownloadDocuments(row);
          break;

        case "Delete Shop":
          setDeleteRow(row);
          break;

        default:
          console.log("Unknown action:", action, row);
      }
    },
    [handleDownloadDocuments]
  );

  // Reset password confirm
  const handleResetConfirm = useCallback(
    async (row) => {
      try {
        setResetLoading(true);
        setError("");
        const token = getToken();
        if (!token) {
          navigate("/");
          return;
        }

        const data = await apiPost(
          `/api/admin/users/${row.ownerId}/reset-password`
        );

        showMessage(
          data.message || tr("ui.reset_link_sent"),
          "success"
        );
        setResetRow(null);
      } catch (err) {
        console.error(err);
        setError(err.message || tr("ui.err_reset_password"));
      } finally {
        setResetLoading(false);
      }
    },
    [navigate, showMessage]
  );

  // Suspend user confirm
  const handleSuspendConfirm = useCallback(
    async (row) => {
      try {
        setSuspendLoading(true);
        setError("");
        const token = getToken();
        if (!token) {
          navigate("/");
          return;
        }

        await apiPatch(`/api/admin/merchants/${row.ownerId}/suspend`);

        showMessage(tr("ui.user_suspended"), "success");
        setSuspendRow(null);
        setReloadVersion((v) => v + 1);
      } catch (err) {
        console.error(err);
        setError(err.message || tr("ui.err_suspend_user"));
      } finally {
        setSuspendLoading(false);
      }
    },
    [navigate, showMessage]
  );

  // Activate (approve) user confirm - existing PATCH /api/admin/merchants/:id/approve
  const handleActivateConfirm = useCallback(
    async (row) => {
      try {
        setActivateLoading(true);
        setError("");
        const token = getToken();
        if (!token) {
          navigate("/");
          return;
        }

        await apiPatch(`/api/admin/merchants/${row.ownerId}/approve`);

        showMessage(tr("ui.user_activated"), "success");
        setActivateRow(null);
        setReloadVersion((v) => v + 1);
      } catch (err) {
        console.error(err);
        setError(err.message || tr("ui.err_activate_user"));
      } finally {
        setActivateLoading(false);
      }
    },
    [navigate, showMessage]
  );

  // Delete shop confirm
  const handleDeleteConfirm = useCallback(
    async (row) => {
      try {
        setDeleteLoading(true);
        setError("");
        const token = getToken();
        if (!token) {
          navigate("/");
          return;
        }

        await apiDelete(`/api/shops/${row.id}`);

        showMessage(tr("ui.shop_deleted"), "success");
        setDeleteRow(null);
        setReloadVersion((v) => v + 1);
      } catch (err) {
        console.error(err);
        showMessage(err.message || tr("ui.err_delete_shop"), "error");
      } finally {
        setDeleteLoading(false);
      }
    },
    [navigate, showMessage]
  );

  // Shop modal handlers
  const closeShopModal = useCallback(() => {
    setShopModalOpen(false);
    setShopInitial(null);
  }, []);

  const handleShopSaved = useCallback(() => {
    setReloadVersion((v) => v + 1);
  }, []);

  // Merchant create modal handlers
  const openMerchantForm = useCallback(() => {
    setShowMerchantForm(true);
  }, []);

  const closeMerchantForm = useCallback(() => {
    setShowMerchantForm(false);
  }, []);

  const handleMerchantCreated = useCallback(() => {
    setShowMerchantForm(false);
    setReloadVersion((v) => v + 1);
  }, []);

  // Page change
  const handlePageChange = useCallback((newPage) => {
    setPage(newPage);
  }, []);

  return {
    // Data
    rows,
    stats,
    merchants,
    brands,
    areas,

    // Pagination
    page,
    limit,
    totalPages,
    totalCount,
    handlePageChange,

    // Status filter (analytics cards)
    statusFilter,
    handleStatusFilterChange,
    docFilter,
    handleDocFilterChange,
    sortBy,
    sortOrder,
    handleSortChange,
    clearFilters,

    // Search
    searchInput,
    setSearchInput,

    // Loading & Error
    loading,
    error,

    // Context Menu
    menuState,
    closeMenu,
    handleMenuOpen,
    handleMenuAction,
    downloadingDocsId,

    // Reset Password Modal
    resetRow,
    resetLoading,
    setResetRow,
    handleResetConfirm,

    // Suspend User Modal
    suspendRow,
    suspendLoading,
    setSuspendRow,
    handleSuspendConfirm,
    activateRow,
    activateLoading,
    setActivateRow,
    handleActivateConfirm,

    // Delete Shop Modal
    deleteRow,
    deleteLoading,
    setDeleteRow,
    handleDeleteConfirm,

    // View Shop Modal
    viewShopId,
    setViewShopId,

    // Shop Form Modal
    shopModalOpen,
    shopModalMode,
    shopInitial,
    closeShopModal,
    handleShopSaved,

    // Merchant Create Modal
    showMerchantForm,
    openMerchantForm,
    closeMerchantForm,
    handleMerchantCreated,

    // Toast
    toast,
    showMessage,
    closeToast,
  };
};

export default useShopManagement;