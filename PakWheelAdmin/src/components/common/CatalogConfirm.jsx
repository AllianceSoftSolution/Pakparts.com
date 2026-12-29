// Confirm popup shared by catalog pages (Brands look): entity card, message,
// tone note, Cancel + Confirm with spinner; closing is blocked while pending.
import React from "react";
import { useTranslation } from "react-i18next";
import { ModalShell } from "@/components/shops/ui/ModalKit";
import { ActiveBadge, Avatar } from "@/components/common/CatalogKit";
import { BLACK_BTN, OUTLINE_BTN } from "@/components/common/catalogStyles";
import { BinIcon, PowerIcon } from "@/components/common/CatalogIcons";

const TONES = {
  danger: "border-red-100 bg-red-50 text-red-700",
  success: "border-emerald-100 bg-emerald-50 text-emerald-700",
  warning: "border-amber-100 bg-amber-50 text-amber-800",
};

const CatalogConfirmModal = ({
  open,
  kind = "delete", // delete | activate | deactivate
  title,
  message,
  note,
  confirmLabel,
  pendingLabel,
  entity, // { name, image, status?, subtitle? , fallback?, icon? }
  loading = false,
  onClose,
  onConfirm,
}) => {
  const { t } = useTranslation();
  if (!open || !entity) return null;
  const tone = kind === "delete" ? "danger" : kind === "activate" ? "success" : "warning";
  const Icon = kind === "delete" ? BinIcon : PowerIcon;
  const close = () => !loading && onClose?.();
  return (
    <ModalShell
      open
      onClose={close}
      title={title}
      icon={<Icon />}
      maxWidth="max-w-md"
      labelId="catalog-confirm-title"
      closeDisabled={loading}
      hideDefaultClose
      bodyClassName="bg-white"
      footer={
        <>
          <button type="button" onClick={close} disabled={loading} className={OUTLINE_BTN}>
            {t("common.cancel")}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            aria-busy={loading}
            className={`${BLACK_BTN} disabled:cursor-not-allowed disabled:opacity-80 disabled:hover:translate-y-0`}
          >
            {loading ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" /> : <Icon />}
            {loading ? pendingLabel : confirmLabel}
          </button>
        </>
      }
    >
      <div className="flex items-center gap-3 rounded-2xl border border-gray-200/80 bg-[#F5F8F6] p-3">
        <Avatar src={entity.image} name={entity.name} fallback={entity.fallback || "?"} icon={entity.icon} size="h-12 w-12" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-gray-900">{entity.name}</p>
          {entity.subtitle && <p className="truncate text-xs text-gray-500">{entity.subtitle}</p>}
          {entity.status && (
            <div className="mt-1">
              <ActiveBadge active={entity.status !== "inactive"} activeLabel={t("common.active")} inactiveLabel={t("common.inactive")} />
            </div>
          )}
        </div>
      </div>
      {message && <p className="mt-4 text-sm text-gray-700">{message}</p>}
      {note && <p className={`mt-3 rounded-xl border px-3 py-2 text-xs ${TONES[tone]}`}>{note}</p>}
    </ModalShell>
  );
};

export default CatalogConfirmModal;
