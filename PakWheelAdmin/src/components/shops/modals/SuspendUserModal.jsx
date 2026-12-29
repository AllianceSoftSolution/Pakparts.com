import React from "react";
import { useTranslation } from "react-i18next";
import { ModalShell, SectionCard } from "../ui/ModalKit";
import { modalBtn } from "../ui/modalUtils";
import { BanIcon, CheckCircleIcon } from "../ui/ShopPageIcons";

// mode: "suspend" (default) | "activate" - same confirm dialog, different copy
const SuspendUserModal = ({ row, loading, onClose, onConfirm, mode = "suspend" }) => {
  const { t } = useTranslation();
  if (!row) return null;
  const name = row.ownerName || row.email || t("common.this_user");
  const isActivate = mode === "activate";

  return (
    <ModalShell
      onClose={onClose}
      closeDisabled={loading}
      hideDefaultClose
      maxWidth="max-w-lg"
      labelId={isActivate ? "activate-user-title" : "suspend-user-title"}
      icon={isActivate ? <CheckCircleIcon className="h-4 w-4" /> : <BanIcon className="h-4 w-4" />}
      title={isActivate ? t("users.activate_user_title") : t("users.suspend_user_title")}
      subtitle={row.email || undefined}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={loading} className={modalBtn.cancel}>
            {t("common.cancel")}
          </button>
          <button
            type="button"
            onClick={() => onConfirm(row)}
            disabled={loading}
            className={isActivate ? modalBtn.success : modalBtn.danger}
          >
            {loading ? t("common.processing") : t("common.confirm")}
          </button>
        </>
      }
    >
      <SectionCard>
        <div className="flex items-start gap-3">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              isActivate ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"
            }`}
          >
            {isActivate ? <CheckCircleIcon className="h-5 w-5" /> : <BanIcon className="h-5 w-5" />}
          </span>
          <div className="space-y-2 text-sm leading-relaxed text-gray-700">
            <p>
              {isActivate
                ? t("users.activate_user_info", { name })
                : t("users.suspend_user_info", { name })}
            </p>
            <p className="text-gray-500">{t("users.audit_trail_note")}</p>
          </div>
        </div>
      </SectionCard>
    </ModalShell>
  );
};

export default SuspendUserModal;
