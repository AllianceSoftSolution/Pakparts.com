import React, { useState, useEffect } from "react";
import { tr } from "@/i18n/tr";
import { appToast } from "@/utils/appToast";
import { useTranslation } from "react-i18next";
import { useParams, useNavigate } from "react-router-dom";
import { getToken, apiGet, apiPost, apiPatch } from "@/services/api";
import { DOC_CATEGORIES, getDocUrls } from "@/components/shops/ui/docUtils";
import Loader from "@/components/common/Loader";

/* Icons */

const MailIcon = () => (
  <svg
    className="h-4 w-4 text-[#0E7A43]"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
  >
    <rect x="3.5" y="5.5" width="17" height="13" rx="2" strokeWidth="1.5" />
    <path d="M4.5 7l7.5 5.5L19.5 7" strokeWidth="1.5" />
  </svg>
);

const PhoneIcon = () => (
  <svg
    className="h-4 w-4 text-[#0E7A43]"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
  >
    <path
      d="M6 3h3l1.5 4-2 1.5a10 10 0 0 0 4 4l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2 16 16 0 0 1-7-3.3A16 16 0 0 1 4 7.2 2 2 0 0 1 6 3Z"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const DocumentIcon = () => (
  <svg
    className="h-5 w-5 text-gray-600"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
  >
    <path
      d="M7 3h7l4 4v14H7V3Z"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M14 3v4h4" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M9 11h6M9 15h4" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const DownloadIcon = () => (
  <svg
    className="h-4 w-4 text-gray-600"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
  >
    <path d="M12 4v10" strokeWidth="1.5" strokeLinecap="round" />
    <path
      d="M8 10l4 4 4-4"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M5 18h14" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/* Helper: label/value row */

const InfoRow = ({ label, value, valueClass = "" }) => (
  <div className="mb-4">
    <p className="text-xs font-medium text-gray-400">{label}</p>
    <p className={`mt-1 text-sm font-semibold text-gray-900 ${valueClass}`}>
      {value}
    </p>
  </div>
);

/* Generic confirm modal, styled like other popups */

const ConfirmModal = ({
  open,
  title,
  message1,
  message2,
  confirmLabel = "Confirm",
  confirmColorClasses = "bg-[#B91C1C] hover:bg-[#991b1b]",
  loading = false,
  onClose,
  onConfirm,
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
            {message1 && (
              <p className="text-sm text-gray-700">{message1}</p>
            )}
            {message2 && (
              <p className="mt-3 text-sm text-gray-700">{message2}</p>
            )}

            <div className="mt-6 flex justify-end">
              <button
                onClick={onConfirm}
                disabled={loading}
                className={`rounded-xl px-5 py-2 text-sm font-semibold text-white shadow-sm ${
                  loading
                    ? "bg-gray-400 cursor-not-allowed"
                    : confirmColorClasses
                }`}
              >
                {loading ? "Processing..." : confirmLabel}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

/* small helpers */

const formatDate = (value) => {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const buildDocumentsFromShop = (shop) => {
  if (!shop) return [];
  const uploadedAt = formatDate(shop.createdAt);
  const suffix = shop.shopName ? ` - ${shop.shopName}` : "";
  const docs = [];

  // every file of every category (legacy single URL + multi-file arrays)
  const titles = { tradeLicense: "Trade License", nationalId: "National ID", shopFrontPhoto: "Shop Front Photo" };
  DOC_CATEGORIES.forEach((c) => {
    const urls = getDocUrls(shop, c);
    urls.forEach((url, i) => {
      const title = urls.length > 1 ? `${titles[c.field]} ${i + 1}/${urls.length}` : titles[c.field];
      docs.push({
        id: `${shop._id}-${c.field}-${i}`,
        title,
        description: uploadedAt ? `Uploaded ${uploadedAt}${suffix}` : `${title}${suffix}`,
        url,
      });
    });
  });

  return docs;
};

/* Page */

const ShopDetailsPage = () => {
  const { t } = useTranslation();
  const { merchantId, shopId } = useParams();
  const navigate = useNavigate();

  const [merchant, setMerchant] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  // Modal states + loaders
  const [showRevoke, setShowRevoke] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [showSuspend, setShowSuspend] = useState(false);
  const [showApprove, setShowApprove] = useState(false);
  const [showReject, setShowReject] = useState(false);

  const [loadingRevoke, setLoadingRevoke] = useState(false);
  const [loadingReset, setLoadingReset] = useState(false);
  const [loadingSuspend, setLoadingSuspend] = useState(false);
  const [loadingApprove, setLoadingApprove] = useState(false);
  const [loadingReject, setLoadingReject] = useState(false);

  /* fetch merchant + selected shop docs */

  useEffect(() => {
    const controller = new AbortController();

    const fetchDetails = async () => {
      try {
        setLoading(true);
        setError("");
        setActionMessage("");

        if (!getToken()) {
          navigate("/");
          return;
        }

        const data = await apiGet(`/api/admin/merchants/${merchantId}`, {
          signal: controller.signal,
        });

        setMerchant(data.merchant || null);

        const shopsArr = data.shops || [];
        // A specific shop was requested but it no longer exists
        if (shopId && !shopsArr.some((s) => s._id === shopId)) {
          appToast(tr("ui.shop_gone"), "error");
          navigate("/dashboard/shops", { replace: true });
          return;
        }
        let targetShop = null;
        if (shopId) {
          targetShop =
            shopsArr.find((s) => s._id === shopId) || shopsArr[0] || null;
        } else {
          targetShop = shopsArr[0] || null;
        }

        setDocuments(buildDocumentsFromShop(targetShop));
      } catch (err) {
        if (err.name === "AbortError") return;
        if (err.status === 404) {
          appToast(tr("ui.shop_gone"), "error");
          navigate("/dashboard/shops", { replace: true });
          return;
        }
        console.error(err);
        setError(err.message || tr("ui.err_load_user"));
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
    return () => controller.abort();
  }, [merchantId, shopId, navigate]);

  const userName = merchant?.fullName || "–";
  const userEmail = merchant?.email || "–";
  const userPhone = merchant?.phone || "–";
  const status = (merchant?.status || "active").toLowerCase();

  const statusLabel =
    status === "suspended"
      ? "Suspended"
      : status === "pending"
      ? "Pending"
      : status === "rejected"
      ? "Rejected"
      : "Active";

  /* documents download */

  const handleDocumentDownload = (doc) => {
    if (!doc?.url) return;
    window.open(doc.url, "_blank", "noopener,noreferrer");
  };

  /* Action API handlers */

  const handleRevokeSessions = async () => {
    if (!merchant?._id) return;
    try {
      setLoadingRevoke(true);
      setError("");
      setActionMessage("");

      const token = getToken();
      if (!token) {
        navigate("/");
        return;
      }

        const data = await apiPost(
          `/api/admin/users/${merchant._id}/revoke-sessions`
        );
      setActionMessage(
        data.message || tr("ui.sessions_revoked")
      );
      setShowRevoke(false);
    } catch (err) {
      console.error(err);
      setError(err.message || tr("ui.err_revoke_sessions"));
    } finally {
      setLoadingRevoke(false);
    }
  };

  const handleResetPassword = async () => {
    if (!merchant?._id) return;
    try {
      setLoadingReset(true);
      setError("");
      setActionMessage("");

      const token = getToken();
      if (!token) {
        navigate("/");
        return;
      }

        const data = await apiPost(
          `/api/admin/users/${merchant._id}/reset-password`
        );
      setActionMessage(
        data.message ||
          `A password reset link will be sent to ${userEmail}.`
      );
      setShowReset(false);
    } catch (err) {
      console.error(err);
      setError(err.message || tr("ui.err_reset_password"));
    } finally {
      setLoadingReset(false);
    }
  };

  const handleSuspendUser = async () => {
    if (!merchant?._id) return;
    try {
      setLoadingSuspend(true);
      setError("");
      setActionMessage("");

      const token = getToken();
      if (!token) {
        navigate("/");
        return;
      }

        const data = await apiPatch(
          `/api/admin/merchants/${merchant._id}/suspend`
        );

      setMerchant(data.merchant || merchant);
      setActionMessage("User has been suspended.");
      setShowSuspend(false);
    } catch (err) {
      console.error(err);
      setError(err.message || tr("ui.err_suspend_user"));
    } finally {
      setLoadingSuspend(false);
    }
  };

  const handleApproveUser = async () => {
    if (!merchant?._id) return;
    try {
      setLoadingApprove(true);
      setError("");
      setActionMessage("");

      const token = getToken();
      if (!token) {
        navigate("/");
        return;
      }

        const data = await apiPatch(
          `/api/admin/merchants/${merchant._id}/approve`
        );

      setMerchant(data.merchant || merchant);
      setActionMessage("User has been approved.");
      setShowApprove(false);
    } catch (err) {
      console.error(err);
      setError(err.message || tr("ui.err_approve_user"));
    } finally {
      setLoadingApprove(false);
    }
  };

  const handleRejectUser = async () => {
    if (!merchant?._id) return;
    try {
      setLoadingReject(true);
      setError("");
      setActionMessage("");

      const token = getToken();
      if (!token) {
        navigate("/");
        return;
      }

        const data = await apiPatch(
          `/api/admin/merchants/${merchant._id}/reject`
        );

      setMerchant(data.merchant || merchant);
      setActionMessage("User has been rejected.");
      setShowReject(false);
    } catch (err) {
      console.error(err);
      setError(err.message || tr("ui.err_reject_user"));
    } finally {
      setLoadingReject(false);
    }
  };

  return (
    <div className="pb-12">
      {/* Title + Actions row */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="text-left">
          <h1 className="text-3xl font-bold text-gray-900">
            {t('merchants.details_heading')}
          </h1>
          <p className="text-sm text-[#0E7A43]">
            {t('merchants.subtitle')}
          </p>
        </div>

        <div data-row-actions className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3 [&>button]:inline-flex [&>button]:h-11 [&>button]:min-w-0 [&>button]:items-center [&>button]:justify-center [&>button]:whitespace-nowrap [&>button]:py-0 max-sm:[&>button]:px-3 max-sm:[&>button]:text-[13px] [&>button:last-child:nth-child(odd)]:col-span-2">
          <button
            onClick={() => setShowRevoke(true)}
            className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50"
          >
            {t('merchants.revoke_sessions')}
          </button>
          <button
            onClick={() => setShowReset(true)}
            className="rounded-xl bg-[#0E7A43] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#0A5E33]"
          >
            {t('merchants.reset_password')}
          </button>
          <button
            onClick={() => setShowSuspend(true)}
            className="rounded-xl bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#b91c1c]"
          >
            {t('merchants.suspend_user')}
          </button>
          <button
            onClick={() => setShowApprove(true)}
            className="rounded-xl bg-[#0E7A43] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#0A5E33]"
          >
            {tr("ui.approve")}
          </button>
          <button
            onClick={() => setShowReject(true)}
            className="rounded-xl bg-[#B91C1C] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#991b1b]"
          >
            {tr("ui.reject")}
          </button>
        </div>
      </div>

      {/* error / info banner */}
      {error && (
        <div className="mt-4 rounded-xl bg-red-500 px-3 py-2 text-xs text-white">
          {error}
        </div>
      )}
      {actionMessage && !error && (
        <div className="mt-4 rounded-xl bg-yellow-500 px-3 py-2 text-xs text-black">
          {actionMessage}
        </div>
      )}

      {/* User summary card */}
      <div className="mt-6 rounded-3xl border border-gray-200 bg-white px-5 py-4 shadow-sm">
        {loading ? (
          <Loader text={t('merchants.loading')} />
        ) : (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            {/* avatar */}
            <div className="h-20 w-20 overflow-hidden rounded-xl bg-gray-200">
              <img
                src="https://i.pravatar.cc/120?img=19"
                alt={userName}
                className="h-full w-full object-cover"
              />
            </div>

            {/* info */}
            <div className="flex-1">
              <h2 className="text-lg font-semibold text-gray-900">
                {userName}
              </h2>

              <div className="mt-1 flex flex-wrap items-center gap-x-6 gap-y-1 text-sm text-gray-700">
                <span className="inline-flex items-center gap-2">
                  <MailIcon />
                  <span>{userEmail}</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <PhoneIcon />
                  <span>{userPhone}</span>
                </span>
              </div>

              <div className="mt-3">
                <span
                  className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                    statusLabel === "Active"
                      ? "bg-emerald-100 text-emerald-700"
                      : statusLabel === "Suspended"
                      ? "bg-red-100 text-red-700"
                      : statusLabel === "Pending"
                      ? "bg-yellow-100 text-yellow-700"
                      : "bg-gray-200 text-gray-700"
                  }`}
                >
                  {tr(`ui.status_${statusLabel.toLowerCase()}`)}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Basic information */}
      <section className="mt-8">
        <h3 className="mb-4 text-base font-semibold text-gray-900">
          {tr("ui.basic_information")}
        </h3>

        {loading ? (
          <Loader size="sm" text={t('merchants.loading')} />
        ) : (
          <div className="max-w-md">
            <InfoRow label={tr("ui.full_name")} value={userName} />
            <InfoRow
              label={tr("ui.email")}
              value={userEmail}
              valueClass="text-[#0A5E33]"
            />
            {/* timezone/country static placeholders for now */}
            <InfoRow label={tr("ui.timezone")} value={tr("ui.uae")} />
            <InfoRow label={tr("ui.country")} value={tr("ui.uae")} />
          </div>
        )}
      </section>

      {/* Documents (only for the selected shop) */}
      <section className="mt-8">
        <h3 className="mb-4 text-base font-semibold text-gray-900">
          {tr("ui.documents")}
        </h3>

        {loading ? (
          <Loader size="sm" text={t('merchants.loading')} />
        ) : documents.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-[#F8FAF8] px-4 py-4 text-sm text-gray-500">
            {tr("ui.no_documents")}
          </div>
        ) : (
          <div className="space-y-3">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between rounded-2xl border border-gray-200 bg-[#F8FAF8] px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm">
                    <DocumentIcon />
                  </div>
                  <div className="text-sm">
                    <p className="font-semibold text-gray-900">
                      {doc.title || tr("ui.user_document")}
                    </p>
                    {doc.description && (
                      <p className="text-xs text-[#0A5E33]">
                        {doc.description}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDocumentDownload(doc)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-gray-700 shadow-sm hover:bg-gray-50"
                >
                  <DownloadIcon />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ===== Modals with API + loaders ===== */}

      <ConfirmModal
        open={showRevoke}
        loading={loadingRevoke}
        onClose={() => !loadingRevoke && setShowRevoke(false)}
        onConfirm={handleRevokeSessions}
        title={t('merchants.revoke_sessions')}
        message1={`All active sessions for ${userName} will be revoked and the user will be signed out from all devices.`}
        message2="This action will be logged in the audit trail."
        confirmLabel={t('merchants.confirm_button')}
        confirmColorClasses="bg-[#B91C1C] hover:bg-[#991b1b]"
      />

      <ConfirmModal
        open={showReset}
        loading={loadingReset}
        onClose={() => !loadingReset && setShowReset(false)}
        onConfirm={handleResetPassword}
        title={t('merchants.reset_password')}
        message1={`A password reset link will be sent to ${userEmail}.`}
        message2="This action will be logged in the audit trail."
        confirmLabel={t('merchants.confirm_button')}
        confirmColorClasses="bg-[#B91C1C] hover:bg-[#991b1b]"
      />

      <ConfirmModal
        open={showSuspend}
        loading={loadingSuspend}
        onClose={() => !loadingSuspend && setShowSuspend(false)}
        onConfirm={handleSuspendUser}
        title={t('merchants.suspend_user')}
        message1={`The account for ${userName} will be suspended. The user will not be able to access the platform until re‑activated.`}
        message2="This action will be logged in the audit trail."
        confirmLabel={t('merchants.confirm_button')}
        confirmColorClasses="bg-[#B91C1C] hover:bg-[#991b1b]"
      />

      <ConfirmModal
        open={showApprove}
        loading={loadingApprove}
        onClose={() => !loadingApprove && setShowApprove(false)}
        onConfirm={handleApproveUser}
        title={t('merchants.approve_user')}
        message1={`${userName}'s account and documents will be marked as approved.`}
        message2="This action will be logged in the audit trail."
        confirmLabel={t('merchants.confirm_button')}
        confirmColorClasses="bg-[#0E7A43] hover:bg-[#0A5E33]"
      />

      <ConfirmModal
        open={showReject}
        loading={loadingReject}
        onClose={() => !loadingReject && setShowReject(false)}
        onConfirm={handleRejectUser}
        title={t('merchants.reject_user')}
        message1={`${userName}'s account and documents will be marked as rejected.`}
        message2="This action will be logged in the audit trail."
        confirmLabel={t('merchants.confirm_button')}
        confirmColorClasses="bg-[#B91C1C] hover:bg-[#991b1b]"
      />
    </div>
  );
};

export default ShopDetailsPage;