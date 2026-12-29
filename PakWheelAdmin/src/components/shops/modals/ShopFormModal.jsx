// src/pages/merchants/components/ShopFormModal.jsx
import React, { useEffect, useRef, useState } from "react";
import { tr } from "@/i18n/tr";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import SearchableSelect from "@/components/common/SearchableSelect";
import PhoneInput from "../ui/PhoneInput";
import { COUNTRIES } from "@/utils/constants";
import { resolveUrl } from "@/utils/helpers";
import { getToken, API_BASE_URL, apiGet, apiFetch, uploadFile } from "@/services/api";
import Loader from "@/components/common/Loader";
import { ModalShell, SkeletonBlock } from "../ui/ModalKit";
import { modalBtn } from "../ui/modalUtils";
import { StoreIcon } from "../ui/ShopPageIcons";
import useShopCatalogOptions, { pruneSelection, getApiFieldErrors } from "@/hooks/useShopCatalogOptions";
import DocumentDropzone from "../ui/DocumentDropzone";
import LocationPicker from "../ui/LocationPicker";
import { DOC_CATEGORIES, getDocUrls, makeExistingItem, revokeItems, uploadDocItems } from "../ui/docUtils";
import FieldError from "../ui/FieldError";
import FieldIconWrap from "@/components/common/FieldIconWrap";
import {
  UserFieldIcon, MailFieldIcon, LockFieldIcon, StoreFieldIcon, BriefcaseFieldIcon, TextFieldIcon, CarFieldIcon, BuildingFieldIcon,
  CalendarFieldIcon, MapPinFieldIcon, ShieldFieldIcon, FileCheckFieldIcon,
} from "@/components/common/FieldIcons";
import {
  validateShopForm, translateErrors, mapServerErrors, focusFirstInvalid, fieldInputClass,
} from "../ui/shopFormValidation";

const EMPTY_DOC_ITEMS = { tradeLicense: [], nationalId: [], shopFrontPhoto: [] };
const STATUS_OPTIONS = [
  { value: "pending", labelKey: "users.status_pending" },
  { value: "active", labelKey: "users.status_active" },
  { value: "suspended", labelKey: "users.status_suspended" },
  { value: "rejected", labelKey: "users.status_rejected" },
];
const DOC_STATUS_OPTIONS = [
  { value: "unverified", labelKey: "users.doc_unverified" },
  { value: "verified", labelKey: "users.doc_verified" },
];

const ShopFormModal = ({
  open,
  mode = "create",
  initial,
  merchants = [],
  brands = [],
  areas = [],
  onClose,
  onSaved,
  showMessage,
}) => {
  const { t } = useTranslation();
  const apiBaseUrl = API_BASE_URL;

  const isEdit = mode === "edit";
  const shopId = initial?._id || initial?.id || initial?.shopId || "";

  // ============================================
  // ALL HOOKS MUST BE CALLED BEFORE ANY RETURN
  // ============================================

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    watch,
    formState: { isSubmitting },
  } = useForm({
    defaultValues: {
      merchantId: "",
      ownerFullName: "",
      ownerEmail: "",
      ownerPassword: "",
      ownerConfirmPassword: "",
      shopName: "",
      businessType: "Spare Parts Dealer",
      shortDescription: "",
      contactPhone: "",
      fullAddress: "",
      industrialAreaName: "",
      lat: "",
      lng: "",
      formattedAddress: "",
      status: "pending",
      documentationStatus: "unverified",
      isMostPopular: false,
      brandIds: [],
      industrialAreaIds: [],
      shopFrontPhoto: "",
      nationalId: "",
      tradeLicense: "",
    },
  });

  // Watch values
  const watchedLat = watch("lat");
  const watchedLng = watch("lng");
  const watchedAddress = watch("formattedAddress");
  const watchedStatus = watch("status");
  const watchedDocStatus = watch("documentationStatus");
  const watchedMerchantId = watch("merchantId");
  const formValues = watch();

  // State hooks
  const [selectedBrandIds, setSelectedBrandIds] = useState([]);
  const [selectedAreaIds, setSelectedAreaIds] = useState([]);
  const [selectedModelIds, setSelectedModelIds] = useState([]);
  const [selectedYearIds, setSelectedYearIds] = useState([]);
  const [loadingShop, setLoadingShop] = useState(false);
  const [contactCountry, setContactCountry] = useState(COUNTRIES[0]);
  const [contactPhoneValue, setContactPhoneValue] = useState("");
  const [ownerCountry, setOwnerCountry] = useState(COUNTRIES[0]);
  const [ownerPhoneValue, setOwnerPhoneValue] = useState("");
  // Client errors show after a submit attempt and update live; server errors
  // are cleared per field when that field changes.
  const [attempted, setAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState({});
  const formRef = useRef(null);
  // Documents: several files per category (existing URLs + newly picked files)
  const [docItems, setDocItems] = useState(EMPTY_DOC_ITEMS);
  const [uploadingKeys, setUploadingKeys] = useState([]);
  // Categories the shop already had files for (edit): those cannot be emptied,
  // since the server keeps the old files when an empty list is sent.
  const [docRequired, setDocRequired] = useState({ tradeLicense: true, nationalId: true, shopFrontPhoto: true });
  const docItemsRef = useRef(docItems);
  useEffect(() => {
    docItemsRef.current = docItems;
  }, [docItems]);
  useEffect(() => () => Object.values(docItemsRef.current).forEach(revokeItems), []);

  // Models for the selected brands, years for the selected models
  const {
    models: filteredModels,
    years: filteredYears,
    modelsLoading,
    yearsLoading,
    modelsError,
    yearsError,
    modelsReady,
    yearsReady,
  } = useShopCatalogOptions({
    open: open && !loadingShop,
    brandIds: selectedBrandIds,
    modelIds: selectedModelIds,
  });

  // Drop selections that no longer belong to the selected brands / models
  useEffect(() => {
    if (open && !loadingShop && modelsReady)
      setSelectedModelIds((prev) => pruneSelection(prev, filteredModels));
  }, [open, loadingShop, modelsReady, filteredModels]);

  useEffect(() => {
    if (open && !loadingShop && yearsReady)
      setSelectedYearIds((prev) => pruneSelection(prev, filteredYears));
  }, [open, loadingShop, yearsReady, filteredYears]);

  // Split a stored "+971501234567" into country + local digits
  const splitPhone = (raw) => {
    const v = String(raw || "");
    const c = [...COUNTRIES].sort((a, b) => b.dialCode.length - a.dialCode.length).find((x) => v.startsWith(x.dialCode));
    return c ? { country: c, local: v.slice(c.dialCode.length) } : { country: COUNTRIES[0], local: v.replace(/[^0-9]/g, "") };
  };

  // Fill the owner section from a merchant record (list entry or populated shop.merchant)
  const fillOwner = (m) => {
    setValue("ownerFullName", m?.fullName || "");
    setValue("ownerEmail", m?.email || "");
    setValue("ownerPassword", "");
    setValue("ownerConfirmPassword", "");
    const { country, local } = splitPhone(m?.phone);
    setOwnerCountry(country);
    setOwnerPhoneValue(local);
  };

  const fetchShopForEdit = async (id) => {
    if (!getToken()) {
      window.location.href = "/";
      return null;
    }

    const data = await apiGet(`/api/shops/${id}`);
    return data.data || data.shop || data;
  };

  // ✅ useEffect BEFORE the early return
  useEffect(() => {
    if (!open) return;

    const init = async () => {
      try {
        setLoadingShop(false);
        setAttempted(false);
        setServerErrors({});
        setUploadingKeys([]);
        Object.values(docItemsRef.current).forEach(revokeItems);
        setDocItems(EMPTY_DOC_ITEMS);
        setDocRequired({ tradeLicense: true, nationalId: true, shopFrontPhoto: true });

        if (!isEdit) {
          reset();
          setSelectedBrandIds([]);
          setSelectedAreaIds([]);
          setSelectedModelIds([]);
          setSelectedYearIds([]);
          return;
        }

        if (!shopId) {
          showMessage(t("users.shop_id_missing_edit"), "error");
          return;
        }

        setLoadingShop(true);

        const fullShop =
          initial?.brands || initial?.industrialAreas || initial?.location
            ? initial
            : await fetchShopForEdit(shopId);

        if (!fullShop) return;

        const merchantId =
          fullShop.merchant?._id ||
          fullShop.merchant ||
          fullShop.merchantId ||
          "";
        setValue("merchantId", merchantId);
        const listed = merchants.find((m) => String(m._id || m.id) === String(merchantId));
        // fresh owner record (the cached merchants list may be stale after an edit)
        const freshOwner = merchantId
          ? await apiGet(`/api/admin/merchants/${merchantId}`).then((d) => d?.merchant).catch(() => null)
          : null;
        fillOwner({ ...(listed || {}), ...(typeof fullShop.merchant === "object" ? fullShop.merchant : {}), ...(freshOwner || {}) });

        setValue("shopName", fullShop.shopName || "");
        setValue("businessType", fullShop.businessType || tr("ui.eg_business_type"));
        setValue("shortDescription", fullShop.shortDescription || "");
        // Parse existing contactPhone for country code
        const rawPhone = fullShop.contactPhone || "";
        const matchedCountry = COUNTRIES.find((c) => rawPhone.startsWith(c.dialCode));
        if (matchedCountry) {
          setContactCountry(matchedCountry);
          setContactPhoneValue(rawPhone.slice(matchedCountry.dialCode.length));
        } else {
          setContactPhoneValue(rawPhone.replace(/[^0-9]/g, ""));
        }
        setValue("contactPhone", rawPhone);
        setValue("fullAddress", fullShop.fullAddress || "");
        setValue("industrialAreaName", fullShop.industrialAreaName || "");

        const coords = fullShop.location?.coordinates || [];
        setValue("lng", coords[0] ?? "");
        setValue("lat", coords[1] ?? "");
        setValue("formattedAddress", fullShop.location?.formattedAddress || "");

        const bIds = (fullShop.brands || []).map((b) => b?._id || b);
        const aIds = (fullShop.industrialAreas || []).map((a) => a?._id || a);

        const mIds = (fullShop.models || []).map((m) => m?._id || m);
        const yIds = (fullShop.years || []).map((y) => y?._id || y);

        setSelectedBrandIds(bIds);
        setSelectedAreaIds(aIds);
        setSelectedModelIds(mIds);
        setSelectedYearIds(yIds);

        setValue("brandIds", bIds);
        setValue("industrialAreaIds", aIds);

        setValue("status", fullShop.status || "pending");
        setValue(
          "documentationStatus",
          fullShop.documentationStatus || "unverified"
        );
        setValue("isMostPopular", !!fullShop.isMostPopular);

        // Existing documents (legacy single URL and/or multi-file arrays)
        const resolve = (u) => resolveUrl(apiBaseUrl, u);
        const loadedDocs = Object.fromEntries(
          DOC_CATEGORIES.map((c) => [
            c.field,
            getDocUrls(fullShop, c).map((u) => makeExistingItem(u, resolve)),
          ])
        );
        setDocItems(loadedDocs);
        setDocRequired(
          Object.fromEntries(DOC_CATEGORIES.map((c) => [c.field, loadedDocs[c.field].length > 0]))
        );
      } catch (e) {
        console.error(e);
        showMessage(e.message || t("users.load_shop_for_edit_failed"), "error");
      } finally {
        setLoadingShop(false);
      }
    };

    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isEdit, shopId]);

  // ============================================
  // NOW WE CAN HAVE THE EARLY RETURN
  // ============================================
  if (!open) return null;

  // Submit handler
  // const submit = async (values) => {
  //   try {
  //     setBrandError("");
  //     setDocErrors({ shopFrontPhoto: "", nationalId: "", tradeLicense: "" });

  //     if (!values.merchantId) {
  //       showMessage("Please select a merchant.", "error");
  //       return;
  //     }

  //     if (!selectedBrandIds.length) {
  //       setBrandError("Please select at least one brand.");
  //       showMessage("Please select at least one brand.", "error");
  //       return;
  //     }

  //     const lat = Number(values.lat);
  //     const lng = Number(values.lng);
  //     if (Number.isNaN(lat) || Number.isNaN(lng)) {
  //       showMessage("Please provide valid latitude/longitude.", "error");
  //       return;
  //     }

  //     // Docs validation for create mode
  //     const requiredErrors = {
  //       shopFrontPhoto: "",
  //       nationalId: "",
  //       tradeLicense: "",
  //     };

  //     const hasShopFrontPhoto = !!shopFrontPhotoFile || !!existingShopFrontPhoto;
  //     const hasNationalId = !!nationalIdFile || !!existingNationalId;
  //     const hasTradeLicense = !!tradeLicenseFile || !!existingTradeLicense;

  //     if (!isEdit) {
  //       if (!hasShopFrontPhoto)
  //         requiredErrors.shopFrontPhoto = "Shop Front Photo is required.";
  //       if (!hasNationalId)
  //         requiredErrors.nationalId = "National ID is required.";
  //       if (!hasTradeLicense)
  //         requiredErrors.tradeLicense = "Trade License is required.";

  //       const anyDocError = Object.values(requiredErrors).some(Boolean);
  //       if (anyDocError) {
  //         setDocErrors(requiredErrors);
  //         showMessage("Please upload required documents.", "error");
  //         return;
  //       }
  //     }

  //     // Upload files if selected
  //     let shopFrontPhotoUrl = existingShopFrontPhoto || "";
  //     let nationalIdUrl = existingNationalId || "";
  //     let tradeLicenseUrl = existingTradeLicense || "";

  //     if (shopFrontPhotoFile)
  //       shopFrontPhotoUrl = await uploadFile(shopFrontPhotoFile);
  //     if (nationalIdFile) nationalIdUrl = await uploadFile(nationalIdFile);
  //     if (tradeLicenseFile)
  //       tradeLicenseUrl = await uploadFile(tradeLicenseFile);

  //     const payload = {
  //       merchantId: values.merchantId,
  //       shopName: values.shopName.trim(),
  //       businessType: values.businessType.trim(),
  //       shortDescription: values.shortDescription?.trim() || "",
  //       contactPhone: values.contactPhone?.trim() || "",
  //       fullAddress: values.fullAddress?.trim() || "",
  //       industrialAreaName: values.industrialAreaName?.trim() || "",

  //       brandIds: selectedBrandIds,
  //       industrialAreaIds: selectedAreaIds,

  //       location: {
  //         lat,
  //         lng,
  //         formattedAddress: values.formattedAddress?.trim() || "",
  //       },

  //       status: values.status,
  //       documentationStatus: values.documentationStatus,
  //       isMostPopular: !!values.isMostPopular,

  //       shopFrontPhoto: shopFrontPhotoUrl,
  //       nationalId: nationalIdUrl,
  //       tradeLicense: tradeLicenseUrl,
  //     };

  //     const token = getToken();
  //     if (!token) {
  //       window.location.href = "/";
  //       return;
  //     }

  //     console.log(payload,'payload')

  //     const url = isEdit
  //       ? `${apiBaseUrl}/api/shops/${shopId}`
  //       : `${apiBaseUrl}/api/shops`;

  //     const method = isEdit ? "PATCH" : "POST";

  //     const res = await fetch(url, {
  //       method,
  //       headers: {
  //         "Content-Type": "application/json",
  //         Authorization: `Bearer ${token}`,
  //       },
  //       body: JSON.stringify(payload),
  //     });

  //     const data = await res.json();
  //     if (!res.ok) throw new Error(data.message || "Failed to save shop.");

  //     showMessage(
  //       isEdit ? "Shop updated successfully." : "Shop created successfully.",
  //       "success"
  //     );

  //     onSaved?.();
  //     onClose?.();
  //   } catch (e) {
  //     console.error(e);
  //     showMessage(e.message || "Failed to save shop.", "error");
  //   }
  // };
const submit = async (values) => {
    try {
      setAttempted(true);
      setServerErrors({});
      const clientErrors = validateShopForm(buildValidationInput(values));
      if (Object.keys(clientErrors).length) {
        reportInvalid(Object.keys(clientErrors));
        return;
      }
      const lat = Number(values.lat);
      const lng = Number(values.lng);

      // ✅ 1. Upload new files (existing ones are kept as-is), in order
      let docUrls;
      const pending = Object.values(docItems).flat().filter((it) => it.kind === "new");
      try {
        setUploadingKeys(pending[0] ? [pending[0].key] : []);
        docUrls = await uploadDocItems(docItems, uploadFile, (done) => {
          setUploadingKeys(pending[done] ? [pending[done].key] : []);
        });
      } finally {
        setUploadingKeys([]);
      }

      // ✅ 2. Construct FormData instead of JSON
      const formData = new FormData();

      formData.append("merchantId", values.merchantId);
      // Owner account: updated together with the shop (admin only)
      if (isEdit) formData.append(
        "owner",
        JSON.stringify({
          fullName: values.ownerFullName?.trim() || "",
          email: values.ownerEmail?.trim().toLowerCase() || "",
          phone: ownerPhoneValue.trim() ? ownerCountry.dialCode + ownerPhoneValue.trim() : "",
          password: values.ownerPassword || "",
          confirmPassword: values.ownerConfirmPassword || "",
        })
      );
      formData.append("shopName", values.shopName.trim());
      formData.append("businessType", values.businessType.trim());
      formData.append("shortDescription", values.shortDescription?.trim() || "");
      formData.append("contactPhone", contactPhoneValue ? `${contactCountry.dialCode}${contactPhoneValue.trim()}` : "");
      formData.append("fullAddress", values.fullAddress?.trim() || "");
      formData.append("industrialAreaName", values.industrialAreaName?.trim() || "");

      // Handle Arrays (Backend expects multiple keys)
      selectedBrandIds.forEach(id => formData.append("brandIds", id));
      selectedAreaIds.forEach(id => formData.append("industrialAreaIds", id));
      selectedModelIds.forEach(id => formData.append("modelIds", id));
      selectedYearIds.forEach(id => formData.append("yearIds", id));

      // Handle Location (Stringified JSON)
      formData.append("location", JSON.stringify({
        lat,
        lng,
        formattedAddress: values.formattedAddress?.trim() || "",
      }));

      // ✅ Admin Fields
      formData.append("status", values.status); // e.g., "active"
      formData.append("documentationStatus", values.documentationStatus);
      formData.append("isMostPopular", values.isMostPopular);

      // File URLs: first file in the legacy field, all files in <field>Files
      DOC_CATEGORIES.forEach((c) => {
        const urls = docUrls[c.field] || [];
        formData.append(c.field, urls[0] || "");
        urls.forEach((u) => formData.append(c.filesField, u));
      });

      const path = isEdit ? `/api/shops/${shopId}` : "/api/shops";
      const method = isEdit ? "PATCH" : "POST";

      await apiFetch(path, {
        method,
        body: formData,
      });

      showMessage(
        isEdit ? t("users.shop_updated_success") : t("users.shop_created_success"),
        "success"
      );

      // ✅ 4. Trigger Refresh
      onSaved?.();
      onClose?.();
    } catch (e) {
      console.error(e);
      const mapped = mapServerErrors(getApiFieldErrors(e));
      setServerErrors(mapped);
      if (Object.keys(mapped).length) setTimeout(() => focusFirstInvalid(formRef.current, Object.keys(mapped)), 0);
      showMessage(e.message || t("users.save_shop_failed"), "error");
    }
  };

  function buildValidationInput(values) {
    return {
      mode: "edit",
      values,
      contactPhone: contactPhoneValue.trim() ? contactCountry.dialCode + contactPhoneValue.trim() : "",
      ownerPhone: ownerPhoneValue.trim() ? ownerCountry.dialCode + ownerPhoneValue.trim() : "",
      brandIds: selectedBrandIds,
      docCounts: Object.fromEntries(DOC_CATEGORIES.map((c) => [c.field, docItems[c.field].length])),
      docRequired,
    };
  }

  function reportInvalid(fields) {
    showMessage(t("users.fix_form_errors"), "error");
    setTimeout(() => focusFirstInvalid(formRef.current, fields), 0);
  }

  const clientErrors = attempted ? translateErrors(validateShopForm(buildValidationInput(formValues)), t) : {};
  const fe = (field) => serverErrors[field] || clientErrors[field] || "";
  const clearServer = (...fields) =>
    setServerErrors((prev) => {
      if (!fields.some((f) => prev[f])) return prev;
      const next = { ...prev };
      fields.forEach((f) => delete next[f]);
      return next;
    });
  const reg = (name) => register(name, { onChange: () => clearServer(name) });
  const errProps = (field) => ({
    "aria-invalid": fe(field) ? true : undefined,
    "aria-describedby": fe(field) ? `edit-shop-${field}-error` : undefined,
    id: `edit-shop-${field}`,
  });
  const textField = ({ field, label, placeholder, icon, required = false, className = "", type = "text", autoComplete }) => (
    <div className={className} data-field={field}>
      <label htmlFor={`edit-shop-${field}`} className="mb-1 block text-sm font-medium text-gray-900">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <FieldIconWrap icon={icon} error={!!fe(field)}>
        <input type={type} autoComplete={autoComplete} placeholder={placeholder} {...reg(field)} {...errProps(field)} className={`${fieldInputClass(!!fe(field))} ps-10`} />
      </FieldIconWrap>
      <FieldError id={`edit-shop-${field}-error`} message={fe(field)} />
    </div>
  );
  const submitLabel = isSubmitting
    ? t("common.saving")
    : isEdit
    ? t("common.save_changes")
    : t("users.create_shop");

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      closeDisabled={isSubmitting}
      hideDefaultClose
      maxWidth="max-w-4xl"
      labelId="shop-form-title"
      icon={<StoreIcon className="h-4 w-4" />}
      title={isEdit ? t("users.edit_shop") : t("users.add_shop")}
      overlay={isSubmitting ? <Loader overlay /> : null}
      footer={
        <>
          <button
            type="button"
            onClick={() => !isSubmitting && onClose?.()}
            disabled={isSubmitting}
            className={modalBtn.cancel}
          >
            {t("common.cancel")}
          </button>
          <button
            type="submit"
            form="shop-form"
            disabled={isSubmitting || loadingShop}
            className={modalBtn.primary}
          >
            {submitLabel}
          </button>
        </>
      }
    >
            {loadingShop ? (
              <div className="space-y-4" aria-busy="true">
                <SkeletonBlock className="h-32" />
                <SkeletonBlock className="h-48" />
                <SkeletonBlock className="h-40" />
              </div>
            ) : (
              <form id="shop-form" ref={formRef} noValidate className="space-y-5" onSubmit={handleSubmit(submit)}>
                {/* Owner */}
                <section className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                  <h3 className="mb-4 flex items-center gap-2.5 border-b border-gray-100 pb-3 text-[15px] font-semibold tracking-tight text-gray-900">
                    {t("users.owner_merchant")}
                  </h3>
                  <div className={`grid gap-4 ${isEdit ? "md:grid-cols-2" : ""}`}>
                  <div data-field="merchantId" className="min-w-0">
                    <label htmlFor="edit-shop-merchantId" className="mb-1 block text-sm font-medium text-gray-900">
                      {t("users.merchant_label")} <span className="text-red-500">*</span>
                    </label>
                    <input type="hidden" {...register("merchantId")} />
                    <SearchableSelect
                      options={merchants.map((m) => ({
                        value: m._id || m.id,
                        label: m.fullName || m.email || String(m._id || m.id),
                      }))}
                      value={watchedMerchantId}
                      onChange={(v) => {
                        setValue("merchantId", v || "", { shouldDirty: true });
                        clearServer("merchantId", "ownerFullName", "ownerEmail", "ownerPhone");
                        fillOwner(merchants.find((m) => String(m._id || m.id) === String(v)));
                      }}
                      placeholder={t("users.select_merchant")}
                      searchPlaceholder={t("common.search")}
                      id="edit-shop-merchantId"
                      icon={<UserFieldIcon />}
                      error={!!fe("merchantId")}
                      ariaDescribedBy={fe("merchantId") ? "edit-shop-merchantId-error" : undefined}
                      disabled={isSubmitting}
                    />
                    <FieldError id="edit-shop-merchantId-error" message={fe("merchantId")} />
                  </div>

                  {isEdit && (<>
                    {textField({ field: "ownerFullName", label: t("users.owner_full_name"), placeholder: "Enter owner's full name", icon: <UserFieldIcon /> })}
                    {textField({ field: "ownerEmail", label: t("users.owner_email"), placeholder: "owner@example.com", icon: <MailFieldIcon />, required: true, type: "email" })}
                    <div data-field="ownerPhone" className="min-w-0">
                      <PhoneInput
                        label={t("users.owner_phone")}
                        inputId="edit-shop-ownerPhone"
                        country={ownerCountry}
                        onCountryChange={(c) => {
                          setOwnerCountry(c);
                          clearServer("ownerPhone");
                        }}
                        phoneValue={ownerPhoneValue}
                        onPhoneChange={(v) => {
                          setOwnerPhoneValue(v);
                          clearServer("ownerPhone");
                        }}
                        error={fe("ownerPhone")}
                        placeholder="50 123 4567"
                      />
                    </div>
                    {textField({ field: "ownerPassword", label: t("users.owner_new_password"), placeholder: t("users.owner_password_placeholder"), icon: <LockFieldIcon />, type: "password", autoComplete: "new-password" })}
                    {textField({ field: "ownerConfirmPassword", label: t("users.owner_confirm_new_password"), placeholder: t("users.owner_confirm_new_password"), icon: <LockFieldIcon />, type: "password", autoComplete: "new-password" })}
                  <p className="-mt-2 text-xs text-gray-500 md:col-span-2">{t("users.owner_password_keep_hint")}</p>
                  </>)}
                  </div>
                </section>

                {/* Shop Information */}
                <section className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                  <h3 className="mb-4 flex items-center gap-2.5 border-b border-gray-100 pb-3 text-[15px] font-semibold tracking-tight text-gray-900">
                    Shop Information
                  </h3>
                  <div className="grid gap-4 md:grid-cols-2">
                    {textField({ field: "shopName", label: "Shop name", placeholder: "Enter shop name", icon: <StoreFieldIcon />, required: true })}
                    {textField({ field: "businessType", label: "Business type", placeholder: "Spare Parts Dealer", icon: <BriefcaseFieldIcon />, required: true })}
                  </div>

                  <div className="mt-4" data-field="shortDescription">
                    <label htmlFor="edit-shop-shortDescription" className="mb-1 block text-sm font-medium text-gray-900">
                      Short description
                    </label>
                    <FieldIconWrap icon={<TextFieldIcon />} error={!!fe("shortDescription")} multiline>
                      <textarea
                        rows={3}
                        placeholder={tr("ui.short_shop_description")}
                        {...reg("shortDescription")}
                        {...errProps("shortDescription")}
                        className={`${fieldInputClass(!!fe("shortDescription"))} ps-10 resize-none`}
                      />
                    </FieldIconWrap>
                    <FieldError id="edit-shop-shortDescription-error" message={fe("shortDescription")} />
                  </div>
                </section>

                {/* Brands & Industrial Areas */}
                <section className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                  <h3 className="mb-4 flex items-center gap-2.5 border-b border-gray-100 pb-3 text-[15px] font-semibold tracking-tight text-gray-900">
                    Brands & Industrial Areas
                  </h3>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div data-field="brandIds">
                      <label htmlFor="edit-shop-brandIds" className="mb-1 block text-sm font-medium text-gray-900">
                        Brands (select at least 1) <span className="text-red-500">*</span>
                      </label>
                      <SearchableSelect
                        multiple
                        options={brands.map((b) => ({ value: b._id || b.id, label: b.name }))}
                        value={selectedBrandIds}
                        onChange={(vals) => {
                          setSelectedBrandIds(vals);
                          setValue("brandIds", vals);
                          clearServer("brandIds");
                        }}
                        placeholder={t("users.select_brands")}
                        searchPlaceholder={t("users.search_brands")}
                        id="edit-shop-brandIds"
                        icon={<CarFieldIcon />}
                        error={!!fe("brandIds")}
                        ariaDescribedBy={fe("brandIds") ? "edit-shop-brandIds-error" : undefined}
                      />
                      <FieldError id="edit-shop-brandIds-error" message={fe("brandIds")} />
                    </div>

                    <div data-field="industrialAreaIds">
                      <label className="mb-1 block text-sm font-medium text-gray-900">
                        Industrial Areas (optional)
                      </label>
                      <SearchableSelect
                        multiple
                        options={areas.map((a) => ({ value: a._id || a.id, label: a.name }))}
                        value={selectedAreaIds}
                        onChange={(vals) => {
                          setSelectedAreaIds(vals);
                          setValue("industrialAreaIds", vals);
                          clearServer("industrialAreaIds");
                        }}
                        placeholder={t("users.select_industrial_areas")}
                        searchPlaceholder={t("users.search_industrial_areas")}
                        icon={<BuildingFieldIcon />}
                        error={!!fe("industrialAreaIds")}
                      />
                      <FieldError message={fe("industrialAreaIds")} />
                    </div>
                  </div>
                </section>

                {/* Models & Years */}
                <section className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                  <h3 className="mb-4 flex items-center gap-2.5 border-b border-gray-100 pb-3 text-[15px] font-semibold tracking-tight text-gray-900">
                    Models & Years
                  </h3>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-900">
                        Models (optional)
                      </label>
                      <SearchableSelect
                        multiple
                        options={filteredModels.map((m) => ({ value: m._id || m.id, label: m.name + (m.brand?.name ? ` (${m.brand.name})` : "") }))}
                        value={selectedModelIds}
                        onChange={(vals) => {
                          setSelectedModelIds(vals);
                          clearServer("modelIds");
                        }}
                        placeholder={
                          !selectedBrandIds.length
                            ? t("users.select_brand_first")
                            : modelsLoading
                              ? t("users.loading_models")
                              : t("users.select_models")
                        }
                        searchPlaceholder={t("users.search_models")}
                        disabled={!selectedBrandIds.length || modelsLoading}
                        icon={<CarFieldIcon />}
                        error={!!(fe("modelIds") || modelsError)}
                      />
                      {fe("modelIds") || modelsError ? (
                        <p className="mt-1 text-xs text-red-600">{fe("modelIds") || t("users.load_models_failed")}</p>
                      ) : !selectedBrandIds.length ? (
                        <p className="mt-1 text-xs text-gray-500">{t("users.select_brand_first")}</p>
                      ) : modelsLoading ? (
                        <p className="mt-1 text-xs text-gray-500">{t("users.loading_models")}</p>
                      ) : filteredModels.length === 0 ? (
                        <p className="mt-1 text-xs text-gray-500">{t("users.no_models_for_brands")}</p>
                      ) : (
                        <p className="mt-1 text-xs text-gray-500">{tr("ui.filtered_by_brands")}</p>
                      )}
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-900">
                        Years (optional)
                      </label>
                      <SearchableSelect
                        multiple
                        options={filteredYears.map((y) => ({ value: y._id || y.id, label: String(y.year) + (y.model?.name ? ` (${y.model.name})` : "") }))}
                        value={selectedYearIds}
                        onChange={(vals) => {
                          setSelectedYearIds(vals);
                          clearServer("yearIds");
                        }}
                        placeholder={
                          !selectedModelIds.length
                            ? t("users.select_model_first")
                            : yearsLoading
                              ? t("users.loading_years")
                              : t("users.select_years")
                        }
                        searchPlaceholder={t("users.search_years")}
                        disabled={!selectedModelIds.length || yearsLoading}
                        icon={<CalendarFieldIcon />}
                        error={!!(fe("yearIds") || yearsError)}
                      />
                      {fe("yearIds") || yearsError ? (
                        <p className="mt-1 text-xs text-red-600">{fe("yearIds") || t("users.load_years_failed")}</p>
                      ) : !selectedModelIds.length ? (
                        <p className="mt-1 text-xs text-gray-500">{t("users.select_model_first")}</p>
                      ) : yearsLoading ? (
                        <p className="mt-1 text-xs text-gray-500">{t("users.loading_years")}</p>
                      ) : filteredYears.length === 0 ? (
                        <p className="mt-1 text-xs text-gray-500">{t("users.no_years_for_models")}</p>
                      ) : (
                        <p className="mt-1 text-xs text-gray-500">{tr("ui.filtered_by_models")}</p>
                      )}
                    </div>
                  </div>
                </section>

                {/* Contact & Address */}
                <section className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                  <h3 className="mb-4 flex items-center gap-2.5 border-b border-gray-100 pb-3 text-[15px] font-semibold tracking-tight text-gray-900">
                    Contact & Address
                  </h3>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div data-field="contactPhone">
                      <PhoneInput
                        label={tr("ui.contact_phone")}
                        required
                        inputId="edit-shop-contactPhone"
                        country={contactCountry}
                        onCountryChange={(c) => {
                          setContactCountry(c);
                          clearServer("contactPhone");
                        }}
                        phoneValue={contactPhoneValue}
                        onPhoneChange={(v) => {
                          setContactPhoneValue(v);
                          clearServer("contactPhone");
                        }}
                        error={fe("contactPhone")}
                      />
                    </div>

                    {textField({ field: "industrialAreaName", label: "Industrial area name (display-only)", placeholder: "e.g. Industrial Area 1", icon: <BuildingFieldIcon /> })}
                    {textField({ field: "fullAddress", label: "Full address", placeholder: "Street, Block, City, Area", icon: <MapPinFieldIcon />, required: true, className: "md:col-span-2" })}
                  </div>
                </section>

                {/* Location */}
                <section className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                  <h3 className="mb-4 flex items-center gap-2.5 border-b border-gray-100 pb-3 text-[15px] font-semibold tracking-tight text-gray-900">
                    Location
                  </h3>
                  <div data-field="lat lng">
                  <LocationPicker
                    required
                    lat={watchedLat}
                    lng={watchedLng}
                    address={watchedAddress}
                    onChange={(next) => {
                      if (next.lat !== undefined) setValue("lat", next.lat);
                      if (next.lng !== undefined) setValue("lng", next.lng);
                      if (next.address !== undefined) setValue("formattedAddress", next.address);
                      if (next.lat !== undefined || next.lng !== undefined) clearServer("lat", "lng");
                    }}
                    latInputProps={register("lat", { onChange: () => clearServer("lat", "lng") })}
                    lngInputProps={register("lng", { onChange: () => clearServer("lat", "lng") })}
                    latError={fe("lat")}
                    lngError={fe("lng")}
                    disabled={isSubmitting}
                  />
                  </div>
                  <input type="hidden" {...register("formattedAddress")} />
                </section>

                {/* Documents */}
                <section className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                  <h3 className="mb-4 flex items-center gap-2.5 border-b border-gray-100 pb-3 text-[15px] font-semibold tracking-tight text-gray-900">
                    Documents
                  </h3>
                  <p className="mb-4 text-xs text-gray-500">{t("users.docs_section_hint")}</p>
                  <div className="grid gap-5 md:grid-cols-3">
                    {DOC_CATEGORIES.map((category) => (
                      <div key={category.field} data-field={category.field}>
                      <DocumentDropzone
                        category={category}
                        required={docRequired[category.field]}
                        items={docItems[category.field]}
                        onChange={(items) => {
                          setDocItems((prev) => ({ ...prev, [category.field]: items }));
                          clearServer(category.field);
                        }}
                        error={fe(category.field)}
                        disabled={isSubmitting}
                        uploadingKeys={uploadingKeys}
                        showMessage={showMessage}
                      />
                      </div>
                    ))}
                  </div>
                </section>

                {/* Admin controls */}
                <section className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                  <h3 className="mb-4 flex items-center gap-2.5 border-b border-gray-100 pb-3 text-[15px] font-semibold tracking-tight text-gray-900">
                    Admin Controls
                  </h3>
                  <div className="grid gap-4 md:grid-cols-3">
                    <label className="flex items-center gap-2 text-sm text-gray-700">
                      <input type="checkbox" {...register("isMostPopular")} className="h-4 w-4 rounded border-gray-300 text-[#0E7A43] focus:ring-[#0E7A43]" />
                      Most Popular
                    </label>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-900">
                        Status
                      </label>
                      <SearchableSelect
                        options={STATUS_OPTIONS.map((o) => ({ value: o.value, label: t(o.labelKey) }))}
                        value={watchedStatus}
                        onChange={(v) => {
                          setValue("status", v || "pending", { shouldDirty: true });
                          clearServer("status");
                        }}
                        placeholder={t("users.shop_status")}
                        searchPlaceholder={t("common.search")}
                        disabled={isSubmitting}
                        icon={<ShieldFieldIcon />}
                        error={!!fe("status")}
                      />
                      <FieldError message={fe("status")} />
                    </div>

                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-900">
                        Documentation Status
                      </label>
                      <SearchableSelect
                        options={DOC_STATUS_OPTIONS.map((o) => ({ value: o.value, label: t(o.labelKey) }))}
                        value={watchedDocStatus}
                        onChange={(v) => {
                          setValue("documentationStatus", v || "unverified", { shouldDirty: true });
                          clearServer("documentationStatus");
                        }}
                        placeholder={t("users.documentation")}
                        searchPlaceholder={t("common.search")}
                        disabled={isSubmitting}
                        icon={<FileCheckFieldIcon />}
                        error={!!fe("documentationStatus")}
                      />
                      <FieldError message={fe("documentationStatus")} />
                    </div>
                  </div>
                </section>

              </form>
            )}
    </ModalShell>
  );
};

export default ShopFormModal;