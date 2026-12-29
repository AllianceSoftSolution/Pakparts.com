// src/pages/merchants/components/DeleteShopModal.jsx
import React from "react";
import { useTranslation } from "react-i18next";
import { ModalShell, SectionCard } from "../ui/ModalKit";
import { modalBtn } from "../ui/modalUtils";
import { TrashIcon, AlertIcon } from "../ui/ShopPageIcons";

const DeleteShopModal = ({ row, loading, onClose, onConfirm }) => {
  const { t } = useTranslation();
  if (!row) return null;

  const shopName = row.shopName || t("users.this_shop");

  return (
    <ModalShell
      onClose={onClose}
      closeDisabled={loading}
      hideDefaultClose
      maxWidth="max-w-lg"
      labelId="delete-shop-title"
      icon={<TrashIcon className="h-4 w-4" />}
      title={t("users.delete_shop_title")}
      subtitle={shopName}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={loading} className={modalBtn.cancel}>
            {t("common.cancel")}
          </button>
          <button type="button" onClick={() => onConfirm(row)} disabled={loading} className={modalBtn.danger}>
            {loading ? t("common.deleting") : t("users.menu_delete_shop")}
          </button>
        </>
      }
    >
      <SectionCard>
        <div className="flex flex-col items-center text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/15">
            <AlertIcon className="h-7 w-7" />
          </span>
          <p className="mt-4 text-sm font-semibold text-gray-900">
            {t("users.delete_shop_confirm", { shopName })}
          </p>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-gray-500">
            {t("users.delete_shop_warning")}
          </p>
        </div>
      </SectionCard>
    </ModalShell>
  );
};

export default DeleteShopModal;
