import React from "react";
import { useTranslation } from "react-i18next";
import { ModalShell, SectionCard } from "../ui/ModalKit";
import { modalBtn } from "../ui/modalUtils";
import { KeyIcon } from "../ui/ShopPageIcons";

const ResetPasswordModal = ({ row, loading, onClose, onConfirm }) => {
  const { t } = useTranslation();
  if (!row) return null;

  return (
    <ModalShell
      onClose={onClose}
      closeDisabled={loading}
      hideDefaultClose
      maxWidth="max-w-lg"
      labelId="reset-password-title"
      icon={<KeyIcon className="h-4 w-4" />}
      title={t("users.reset_password_title")}
      subtitle={row.ownerName || row.email || undefined}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={loading} className={modalBtn.cancel}>
            {t("common.cancel")}
          </button>
          <button type="button" onClick={() => onConfirm(row)} disabled={loading} className={modalBtn.primary}>
            {loading ? t("common.processing") : t("common.confirm")}
          </button>
        </>
      }
    >
      <SectionCard>
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-900 text-white">
            <KeyIcon className="h-5 w-5" />
          </span>
          <div className="space-y-2 text-sm leading-relaxed text-gray-700">
            <p>{t("users.reset_password_info", { email: row.email })}</p>
            <p className="text-gray-500">{t("users.audit_trail_note")}</p>
          </div>
        </div>
      </SectionCard>
    </ModalShell>
  );
};

export default ResetPasswordModal;
