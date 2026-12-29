import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { getToken, apiGet, apiDelete } from "@/services/api";
import Loader from "@/components/common/Loader";

/* Helpers */

const formatDateTime = (value) => {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

/* Toast */

const Toast = ({ open, type = "success", message, onClose }) => {
  if (!open || !message) return null;

  const bg =
    type === "error"
      ? "bg-red-500"
      : type === "info"
      ? "bg-emerald-500"
      : "bg-emerald-500";

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <div
        className={`${bg} rounded-xl px-4 py-3 text-xs text-white shadow-xl flex items-start gap-3`}
      >
        <span>{message}</span>
        <button
          type="button"
          onClick={onClose}
          className="ml-2 text-[11px] font-semibold underline"
        >
          Close
        </button>
      </div>
    </div>
  );
};

/* Confirm modal */

const ConfirmModal = ({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  deletingLabel = "Deleting...",
  loading = false,
  onConfirm,
  onClose,
}) => {
  if (!open) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/30"
        onClick={() => !loading && onClose()}
      />
      <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
        <div className="w-full max-w-md rounded-3xl border border-gray-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-gray-200 px-6 py-3">
            <h2 className="text-base font-semibold text-gray-900">
              {title}
            </h2>
            <button
              onClick={() => !loading && onClose()}
              disabled={loading}
              className="flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600 disabled:opacity-60"
            >
              <span className="text-xs leading-none">×</span>
            </button>
          </div>

          <div className="px-6 py-4">
            <p className="text-sm text-gray-700">{message}</p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => !loading && onClose()}
                disabled={loading}
                className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={loading}
                className={`rounded-xl px-5 py-2 text-sm font-semibold text-white shadow-sm ${
                  loading
                    ? "bg-gray-500 cursor-not-allowed"
                    : "bg-[#B91C1C] hover:bg-[#991b1b]"
                }`}
              >
                {loading ? deletingLabel : confirmLabel}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

/* Page */

const NotificationDetailPage = () => {
  const { t } = useTranslation();
  const { notificationId } = useParams();
  const navigate = useNavigate();

  const [notification, setNotification] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [toast, setToast] = useState({
    open: false,
    type: "success",
    message: "",
  });

  const showToast = (message, type = "success") => {
    setToast({ open: true, type, message });
    setTimeout(
      () => setToast((t) => ({ ...t, open: false })),
      3000
    );
  };

  // Fetch notification detail
  useEffect(() => {
    const controller = new AbortController();

    const fetchDetail = async () => {
      try {
        setLoading(true);
        setLoadError("");

        if (!getToken()) {
          navigate("/");
          return;
        }

        const data = await apiGet(
          `/api/admin/notifications/${notificationId}`,
          { signal: controller.signal }
        );

        setNotification(data.notification || null);
      } catch (err) {
        if (err.name === "AbortError") return;
        console.error(err);
        setLoadError(err.message || t('notification_detail.load_error'));
      } finally {
        setLoading(false);
      }
    };

    fetchDetail();
    return () => controller.abort();
  }, [notificationId, navigate]);

  const handleDelete = async () => {
    if (!notification?._id) return;

    try {
      setDeleting(true);
      const token = getToken();
      if (!token) {
        navigate("/");
        return;
      }

      await apiDelete(`/api/admin/notifications/${notification._id}`);

      setShowDeleteModal(false);
      showToast(t('notification_detail.delete_success'), "success");
      // navigate back to list after short delay
      setTimeout(() => navigate("/dashboard/notifications"), 800);
    } catch (err) {
      console.error(err);
      showToast(err.message || t('notification_detail.delete_error'), "error");
      setDeleting(false);
    }
  };

  const audienceLabel =
    notification?.audience === "users"
      ? t('notifications.audience_users')
      : notification?.audience === "merchants"
      ? t('notifications.audience_merchants')
      : t('notifications.audience_all');

  return (
    <div className="pb-8">
      {/* Header row */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="text-left">
          <h1 className="text-3xl font-bold text-gray-900">
            {t('notification_detail.heading')}
          </h1>
          <p className="text-sm text-[#0E7A43]">
            {t('notification_detail.subtitle')}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => navigate("/dashboard/notifications")}
            className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50"
          >
            {t('notification_detail.back_button')}
          </button>
          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="rounded-xl bg-[#B91C1C] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#991b1b]"
          >
            {t('notification_detail.delete_button')}
          </button>
        </div>
      </div>

      {/* Error */}
      {loadError && (
        <div className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
          {loadError}
        </div>
      )}

      {/* Card */}
      <div className="mt-6 rounded-3xl border border-gray-200 bg-white px-5 py-5 shadow-sm">
        {loading ? (
          <Loader text={t('notification_detail.loading')} />
        ) : !notification ? (
          <div className="py-8 text-center text-sm text-gray-500">
            {t('notification_detail.not_found')}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Title + meta */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  {notification.title}
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  {t('notification_detail.created_at', { date: formatDateTime(notification.createdAt) })}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-gray-100 px-3 py-1 font-medium text-gray-700">
                  {t('notification_detail.audience_label', { audience: audienceLabel })}
                </span>
              </div>
            </div>

            {/* Body */}
            <div>
              <p className="text-sm leading-relaxed text-gray-800">
                {notification.body}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Delete confirmation modal */}
      <ConfirmModal
        open={showDeleteModal}
        loading={deleting}
        title={t('notification_detail.confirm_delete_title')}
        message={t('notification_detail.confirm_delete_message')}
        confirmLabel={t('notification_detail.confirm_delete_button')}
        cancelLabel={t('common.cancel')}
        deletingLabel={t('common.deleting')}
        onConfirm={handleDelete}
        onClose={() => !deleting && setShowDeleteModal(false)}
      />

      {/* Toast */}
      <Toast
        open={toast.open}
        type={toast.type}
        message={toast.message}
        onClose={() => setToast((t) => ({ ...t, open: false }))}
      />
    </div>
  );
};

export default NotificationDetailPage;