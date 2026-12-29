import React, { useEffect, useRef, useState } from "react";
import { tr } from "@/i18n/tr";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { COUNTRIES } from "@/utils/constants";
import PhoneInput from "../ui/PhoneInput";
import SearchableSelect from "@/components/common/SearchableSelect";
import { apiPost, uploadFile } from "@/services/api";
import Loader from "@/components/common/Loader";
import { ModalShell } from "../ui/ModalKit";
import { modalBtn } from "../ui/modalUtils";
import { StoreIcon } from "../ui/ShopPageIcons";
import useShopCatalogOptions, { pruneSelection, getApiFieldErrors } from "@/hooks/useShopCatalogOptions";
import DocumentDropzone from "../ui/DocumentDropzone";
import LocationPicker from "../ui/LocationPicker";
import { DOC_CATEGORIES, revokeItems, uploadDocItems } from "../ui/docUtils";
import FieldError from "../ui/FieldError";
import FieldIconWrap from "@/components/common/FieldIconWrap";
import {
  UserFieldIcon, MailFieldIcon, LockFieldIcon, StoreFieldIcon, BriefcaseFieldIcon, TextFieldIcon,
  CarFieldIcon, BuildingFieldIcon, CalendarFieldIcon, MapPinFieldIcon, ShieldFieldIcon, FileCheckFieldIcon,
} from "@/components/common/FieldIcons";
import {
  validateShopForm, translateErrors, mapServerErrors, focusFirstInvalid, fieldInputClass,
} from "../ui/shopFormValidation";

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

const EMPTY_DOC_ITEMS = { tradeLicense: [], nationalId: [], shopFrontPhoto: [] };

const CreateShopModal = ({
  open,
  onClose,
  onCreated,
  showMessage,
  brands = [],
  areas = [],
}) => {
  const { t } = useTranslation();

  // ===========================================
  // ALL HOOKS BEFORE ANY CONDITIONAL RETURN
  // ===========================================

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    watch,
    formState: { isSubmitting },
  } = useForm({
    defaultValues: {
      // Owner Info
      fullName: "",
      email: "",
      ownerPhone: "",
      password: "",
      confirmPassword: "",

      // Shop Info
      shopName: "",
      businessType: "Spare Parts Dealer",
      shortDescription: "",

      // Contact & Address
      contactPhone: "",
      industrialAreaName: "",
      fullAddress: "",

      // Location
      lat: "",
      lng: "",
      formattedAddress: "",

      // Admin Controls
      status: "pending",
      documentationStatus: "unverified",
      isMostPopular: false,
    },
  });

  const formValues = watch();
  const watchedLat = watch("lat");
  const watchedLng = watch("lng");
  const watchedAddress = watch("formattedAddress");
  const watchedStatus = watch("status");
  const watchedDocStatus = watch("documentationStatus");

  // Phone country states
  const [ownerCountry, setOwnerCountry] = useState(COUNTRIES[0]);
  const [contactCountry, setContactCountry] = useState(COUNTRIES[0]);

  // Phone values (managed separately for formatting)
  const [ownerPhoneValue, setOwnerPhoneValue] = useState("");
  const [contactPhoneValue, setContactPhoneValue] = useState("");

  // Brands & Areas selection
  const [selectedBrandIds, setSelectedBrandIds] = useState([]);
  const [selectedAreaIds, setSelectedAreaIds] = useState([]);
  const [selectedModelIds, setSelectedModelIds] = useState([]);
  const [selectedYearIds, setSelectedYearIds] = useState([]);
  // Validation: client errors show once a submit was attempted and update live
  // (so they clear as soon as the field is fixed); server errors are cleared
  // per field when that field changes.
  const [attempted, setAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState({});
  const formRef = useRef(null);

  // Documents: several files per category
  const [docItems, setDocItems] = useState(EMPTY_DOC_ITEMS);
  const [uploadingKeys, setUploadingKeys] = useState([]);
  const docItemsRef = useRef(docItems);
  useEffect(() => {
    docItemsRef.current = docItems;
  }, [docItems]);
  // free local image previews when the modal unmounts
  useEffect(() => () => Object.values(docItemsRef.current).forEach(revokeItems), []);

  // Reset form when modal opens
  useEffect(() => {
    if (open) {
      reset();
      setOwnerCountry(COUNTRIES[0]);
      setContactCountry(COUNTRIES[0]);
      setOwnerPhoneValue("");
      setContactPhoneValue("");
      setSelectedBrandIds([]);
      setSelectedAreaIds([]);
      setSelectedModelIds([]);
      setSelectedYearIds([]);
      setAttempted(false);
      setServerErrors({});
      Object.values(docItemsRef.current).forEach(revokeItems);
      setDocItems(EMPTY_DOC_ITEMS);
      setUploadingKeys([]);
    }
  }, [open, reset]);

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
    open,
    brandIds: selectedBrandIds,
    modelIds: selectedModelIds,
  });

  // Drop selections that no longer belong to the selected brands / models
  useEffect(() => {
    if (modelsReady) setSelectedModelIds((prev) => pruneSelection(prev, filteredModels));
  }, [modelsReady, filteredModels]);

  useEffect(() => {
    if (yearsReady) setSelectedYearIds((prev) => pruneSelection(prev, filteredYears));
  }, [yearsReady, filteredYears]);

  // ===========================================
  // EARLY RETURN AFTER ALL HOOKS
  // ===========================================
  if (!open) return null;

  // Form submission
  const onSubmit = async (values) => {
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

      // Build phone numbers with country codes
      // Owner phone is optional: only send it when digits were entered
      const ownerPhoneFull = ownerPhoneValue.trim()
        ? ownerCountry.dialCode + ownerPhoneValue.trim()
        : "";
      const contactPhoneFull = contactPhoneValue.trim()
        ? contactCountry.dialCode + contactPhoneValue.trim()
        : "";

      // Upload documents
      showMessage(t("users.uploading_documents"), "info");

      let docUrls;
      try {
        // spinner on each file while it uploads, one file at a time
        const pending = Object.values(docItems).flat().filter((it) => it.kind === "new");
        setUploadingKeys(pending[0] ? [pending[0].key] : []);
        docUrls = await uploadDocItems(docItems, uploadFile, (done) => {
          setUploadingKeys(pending[done] ? [pending[done].key] : []);
        });
      } catch (uploadErr) {
        showMessage(uploadErr.message || t("users.upload_documents_failed"), "error");
        return;
      } finally {
        setUploadingKeys([]);
      }

      // Build location object
      const locationObj = {
        lat,
        lng,
        formattedAddress: values.formattedAddress?.trim() || "",
      };

      // Build payload
      const payload = {
        // Owner Info
        fullName: values.fullName?.trim() || "",
        email: values.email.trim().toLowerCase(),
        phone: ownerPhoneFull,
        password: values.password,
        confirmPassword: values.confirmPassword,

        // Shop Info
        shopName: values.shopName.trim(),
        businessType: values.businessType.trim(),
        shortDescription: values.shortDescription?.trim() || "",

        // Brands & Areas
        brandIds: selectedBrandIds,
        industrialAreaIds: selectedAreaIds,
        modelIds: selectedModelIds,
        yearIds: selectedYearIds,

        // Contact & Address
        contactPhone: contactPhoneFull,
        industrialAreaName: values.industrialAreaName?.trim() || "",
        fullAddress: values.fullAddress.trim(),

        // Location
        location: locationObj,

        // Documents (URLs after upload): first file in the legacy field,
        // every file in the <field>Files array
        ...DOC_CATEGORIES.reduce(
          (acc, c) => ({
            ...acc,
            [c.field]: docUrls[c.field][0] || "",
            [c.filesField]: docUrls[c.field],
          }),
          {}
        ),

        // Admin Controls
        status: values.status,
        documentationStatus: values.documentationStatus,
        isMostPopular: values.isMostPopular,
      };

      await apiPost("/api/auth/register/merchant", payload);

      showMessage(t("users.merchant_created_success"), "success");

      if (onCreated) onCreated();
      onClose();
    } catch (err) {
      console.error("Create merchant error:", err);
      applyServerErrors(err);
      showMessage(err.message || t("users.create_merchant_failed"), "error");
    }
  };

  // Map backend field errors onto the same field keys as client validation
  const applyServerErrors = (err) => {
    const mapped = mapServerErrors(getApiFieldErrors(err));
    setServerErrors(mapped);
    if (Object.keys(mapped).length) setTimeout(() => focusFirstInvalid(formRef.current, Object.keys(mapped)), 0);
  };
  function buildValidationInput(values) {
    return {
      mode: "create",
      values,
      ownerPhone: ownerPhoneValue.trim() ? ownerCountry.dialCode + ownerPhoneValue.trim() : "",
      contactPhone: contactPhoneValue.trim() ? contactCountry.dialCode + contactPhoneValue.trim() : "",
      brandIds: selectedBrandIds,
      docCounts: Object.fromEntries(DOC_CATEGORIES.map((c) => [c.field, docItems[c.field].length])),
    };
  }

  function reportInvalid(fields) {
    showMessage(t("users.fix_form_errors"), "error");
    // after the error state renders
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
  // register a text field; editing it clears its server error
  const reg = (name) => register(name, { onChange: () => clearServer(name) });
  const errProps = (field) => ({
    "aria-invalid": fe(field) ? true : undefined,
    "aria-describedby": fe(field) ? `create-shop-${field}-error` : undefined,
    id: `create-shop-${field}`,
  });

  const latField = register("lat", { onChange: () => clearServer("lat", "lng") });
  const lngField = register("lng", { onChange: () => clearServer("lat", "lng") });

  const handleClose = () => {
    if (isSubmitting) return;
    onClose();
  };

  return (
    <ModalShell
      open={open}
      onClose={handleClose}
      closeDisabled={isSubmitting}
      hideDefaultClose
      maxWidth="max-w-4xl"
      labelId="create-shop-title"
      icon={<StoreIcon className="h-4 w-4" />}
      title={t("users.add_new_merchant")}
      subtitle={t("users.create_shop_owner_hint")}
      overlay={isSubmitting ? <Loader overlay /> : null}
      footer={
        <>
          <button type="button" onClick={handleClose} disabled={isSubmitting} className={modalBtn.cancel}>
            {t("common.cancel")}
          </button>
          <button type="submit" form="create-shop-form" disabled={isSubmitting} className={modalBtn.primary}>
            {isSubmitting ? t("users.creating") : t("users.create_merchant")}
          </button>
        </>
      }
    >
          {/* Form */}
          <form
            id="create-shop-form"
            className="space-y-5"
            ref={formRef}
            onSubmit={handleSubmit(onSubmit)}
            noValidate
          >
            {/* ==================== OWNER INFORMATION ==================== */}
            <section className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <h3 className="mb-4 flex items-center gap-2.5 border-b border-gray-100 pb-3 text-[15px] font-semibold tracking-tight text-gray-900">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gray-900 text-xs font-bold text-white">
                  1
                </span>
                {t("users.owner_information")}
              </h3>

              <div className="grid gap-4 md:grid-cols-2">
                {/* Full Name (optional) */}
                <div data-field="fullName">
                  <label htmlFor="create-shop-fullName" className="mb-1 block text-sm font-medium text-gray-900">
                    Full Name
                  </label>
                  <FieldIconWrap icon={<UserFieldIcon />} error={!!fe("fullName")}>
                    <input
                      type="text"
                      autoComplete="off"
                      placeholder={tr("ui.enter_owner_name")}
                      {...reg("fullName")}
                      {...errProps("fullName")}
                      className={`${fieldInputClass(!!fe("fullName"))} ps-10`}
                    />
                  </FieldIconWrap>
                  <FieldError id="create-shop-fullName-error" message={fe("fullName")} />
                </div>

                {/* Email */}
                <div data-field="email">
                  <label htmlFor="create-shop-email" className="mb-1 block text-sm font-medium text-gray-900">
                    Email <span className="text-red-500">*</span>
                  </label>
                  <FieldIconWrap icon={<MailFieldIcon />} error={!!fe("email")}>
                    <input
                      type="email"
                      autoComplete="off"
                      placeholder="owner@example.com"
                      {...reg("email")}
                      {...errProps("email")}
                      className={`${fieldInputClass(!!fe("email"))} ps-10`}
                    />
                  </FieldIconWrap>
                  <FieldError id="create-shop-email-error" message={fe("email")} />
                </div>

                {/* Owner Phone (optional) */}
                <div data-field="phone">
                  <PhoneInput
                    label={tr("ui.phone_number")}
                    inputId="create-shop-phone"
                    country={ownerCountry}
                    onCountryChange={(c) => {
                      setOwnerCountry(c);
                      clearServer("phone");
                    }}
                    phoneValue={ownerPhoneValue}
                    onPhoneChange={(v) => {
                      setOwnerPhoneValue(v);
                      clearServer("phone");
                    }}
                    error={fe("phone")}
                    placeholder="50 123 4567"
                  />
                </div>

                {/* Password */}
                <div data-field="password">
                  <label htmlFor="create-shop-password" className="mb-1 block text-sm font-medium text-gray-900">
                    Password <span className="text-red-500">*</span>
                  </label>
                  <FieldIconWrap icon={<LockFieldIcon />} error={!!fe("password")}>
                    <input
                      type="password"
                      autoComplete="new-password"
                      placeholder={tr("ui.min_6_chars")}
                      {...reg("password")}
                      {...errProps("password")}
                      className={`${fieldInputClass(!!fe("password"))} ps-10`}
                    />
                  </FieldIconWrap>
                  <FieldError id="create-shop-password-error" message={fe("password")} />
                </div>

                {/* Confirm Password */}
                <div data-field="confirmPassword">
                  <label htmlFor="create-shop-confirmPassword" className="mb-1 block text-sm font-medium text-gray-900">
                    Confirm Password <span className="text-red-500">*</span>
                  </label>
                  <FieldIconWrap icon={<LockFieldIcon />} error={!!fe("confirmPassword")}>
                    <input
                      type="password"
                      autoComplete="new-password"
                      placeholder={tr("ui.confirm_password")}
                      {...reg("confirmPassword")}
                      {...errProps("confirmPassword")}
                      className={`${fieldInputClass(!!fe("confirmPassword"))} ps-10`}
                    />
                  </FieldIconWrap>
                  <FieldError id="create-shop-confirmPassword-error" message={fe("confirmPassword")} />
                </div>
              </div>
            </section>

            {/* ==================== SHOP INFORMATION ==================== */}
            <section className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <h3 className="mb-4 flex items-center gap-2.5 border-b border-gray-100 pb-3 text-[15px] font-semibold tracking-tight text-gray-900">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gray-900 text-xs font-bold text-white">
                  2
                </span>
                {t("users.shop_information")}
              </h3>

              <div className="grid gap-4 md:grid-cols-2">
                {/* Shop Name */}
                <div data-field="shopName">
                  <label htmlFor="create-shop-shopName" className="mb-1 block text-sm font-medium text-gray-900">
                    Shop Name <span className="text-red-500">*</span>
                  </label>
                  <FieldIconWrap icon={<StoreFieldIcon />} error={!!fe("shopName")}>
                    <input
                      type="text"
                      placeholder={tr("ui.enter_shop_name")}
                      {...reg("shopName")}
                      {...errProps("shopName")}
                      className={`${fieldInputClass(!!fe("shopName"))} ps-10`}
                    />
                  </FieldIconWrap>
                  <FieldError id="create-shop-shopName-error" message={fe("shopName")} />
                </div>

                {/* Business Type */}
                <div data-field="businessType">
                  <label htmlFor="create-shop-businessType" className="mb-1 block text-sm font-medium text-gray-900">
                    Business Type <span className="text-red-500">*</span>
                  </label>
                  <FieldIconWrap icon={<BriefcaseFieldIcon />} error={!!fe("businessType")}>
                    <input
                      type="text"
                      placeholder={tr("ui.eg_business_type_full")}
                      {...reg("businessType")}
                      {...errProps("businessType")}
                      className={`${fieldInputClass(!!fe("businessType"))} ps-10`}
                    />
                  </FieldIconWrap>
                  <FieldError id="create-shop-businessType-error" message={fe("businessType")} />
                </div>

                {/* Short Description */}
                <div className="md:col-span-2" data-field="shortDescription">
                  <label htmlFor="create-shop-shortDescription" className="mb-1 block text-sm font-medium text-gray-900">
                    Short Description
                  </label>
                  <FieldIconWrap icon={<TextFieldIcon />} error={!!fe("shortDescription")} multiline>
                    <textarea
                      rows={3}
                      placeholder={tr("ui.brief_shop_description")}
                      {...reg("shortDescription")}
                      {...errProps("shortDescription")}
                      className={`${fieldInputClass(!!fe("shortDescription"))} ps-10 resize-none`}
                    />
                  </FieldIconWrap>
                  <FieldError id="create-shop-shortDescription-error" message={fe("shortDescription")} />
                </div>
              </div>
            </section>

            {/* ==================== BRANDS & INDUSTRIAL AREAS ==================== */}
            <section className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <h3 className="mb-4 flex items-center gap-2.5 border-b border-gray-100 pb-3 text-[15px] font-semibold tracking-tight text-gray-900">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gray-900 text-xs font-bold text-white">
                  3
                </span>
                {t("users.brands_areas")}
              </h3>

              <div className="grid gap-4 md:grid-cols-2">
                {/* Brands */}
                <div data-field="brandIds">
                  <label htmlFor="create-shop-brandIds" className="mb-1 block text-sm font-medium text-gray-900">
                    Brands <span className="text-red-500">*</span>
                    <span className="text-gray-400 font-normal ml-1">(select at least 1)</span>
                  </label>
                  <SearchableSelect
                    multiple
                    options={brands.map((b) => ({ value: b._id || b.id, label: b.name }))}
                    value={selectedBrandIds}
                    onChange={(vals) => {
                      setSelectedBrandIds(vals);
                      clearServer("brandIds");
                    }}
                    placeholder={tr("ui.select_brands")}
                    searchPlaceholder="Search brands..."
                    id="create-shop-brandIds"
                    icon={<CarFieldIcon />}
                    error={!!fe("brandIds")}
                    ariaDescribedBy={fe("brandIds") ? "create-shop-brandIds-error" : undefined}
                  />
                  <FieldError id="create-shop-brandIds-error" message={fe("brandIds")} />
                </div>

                {/* Industrial Areas */}
                <div data-field="industrialAreaIds">
                  <label className="mb-1 block text-sm font-medium text-gray-900">
                    Industrial Areas
                    <span className="text-gray-400 font-normal ml-1">(optional)</span>
                  </label>
                  <SearchableSelect
                    multiple
                    options={areas.map((a) => ({ value: a._id || a.id, label: a.name }))}
                    value={selectedAreaIds}
                    onChange={(vals) => {
                      setSelectedAreaIds(vals);
                      clearServer("industrialAreaIds");
                    }}
                    placeholder={tr("ui.select_areas")}
                    searchPlaceholder="Search industrial areas..."
                    icon={<BuildingFieldIcon />}
                    error={!!fe("industrialAreaIds")}
                  />
                  <FieldError message={fe("industrialAreaIds")} />
                </div>
              </div>
            </section>

            {/* ==================== MODELS & YEARS ==================== */}
            <section className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <h3 className="mb-4 flex items-center gap-2.5 border-b border-gray-100 pb-3 text-[15px] font-semibold tracking-tight text-gray-900">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gray-900 text-xs font-bold text-white">
                  4
                </span>
                Models & Years
              </h3>

              <div className="grid gap-4 md:grid-cols-2">
                {/* Models */}
                <div data-field="modelIds">
                  <label className="mb-1 block text-sm font-medium text-gray-900">
                    Models
                    <span className="text-gray-400 font-normal ml-1">(optional)</span>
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
                          : "Select models..."
                    }
                    searchPlaceholder="Search models..."
                    disabled={!selectedBrandIds.length || modelsLoading}
                    icon={<CarFieldIcon />}
                    error={!!(fe("modelIds") || modelsError)}
                  />
                  {fe("modelIds") || modelsError ? (
                    <p className="mt-1 text-xs text-red-600">
                      {fe("modelIds") || t("users.load_models_failed")}
                    </p>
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

                {/* Years */}
                <div data-field="yearIds">
                  <label className="mb-1 block text-sm font-medium text-gray-900">
                    Years
                    <span className="text-gray-400 font-normal ml-1">(optional)</span>
                  </label>
                  <SearchableSelect
                    multiple
                    options={filteredYears.map((y) => ({ value: y._id || y.id, label: y.year + (y.model?.name ? ` (${y.model.name})` : "") }))}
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
                          : "Select years..."
                    }
                    searchPlaceholder="Search years..."
                    disabled={!selectedModelIds.length || yearsLoading}
                    icon={<CalendarFieldIcon />}
                    error={!!(fe("yearIds") || yearsError)}
                  />
                  {fe("yearIds") || yearsError ? (
                    <p className="mt-1 text-xs text-red-600">
                      {fe("yearIds") || t("users.load_years_failed")}
                    </p>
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

            {/* ==================== CONTACT & ADDRESS ==================== */}
            <section className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <h3 className="mb-4 flex items-center gap-2.5 border-b border-gray-100 pb-3 text-[15px] font-semibold tracking-tight text-gray-900">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gray-900 text-xs font-bold text-white">
                  5
                </span>
                {t("users.contact_address")}
              </h3>

              <div className="grid gap-4 md:grid-cols-2">
                {/* Contact Phone */}
                <div data-field="contactPhone">
                  <PhoneInput
                    label={tr("ui.shop_contact_phone")}
                    required
                    inputId="create-shop-contactPhone"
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
                    placeholder="50 123 4567"
                  />
                </div>

                {/* Industrial Area Name */}
                <div data-field="industrialAreaName">
                  <label htmlFor="create-shop-industrialAreaName" className="mb-1 block text-sm font-medium text-gray-900">
                    Industrial Area Name
                  </label>
                  <FieldIconWrap icon={<BuildingFieldIcon />} error={!!fe("industrialAreaName")}>
                    <input
                      type="text"
                      placeholder={tr("ui.eg_industrial_area")}
                      {...reg("industrialAreaName")}
                      {...errProps("industrialAreaName")}
                      className={`${fieldInputClass(!!fe("industrialAreaName"))} ps-10`}
                    />
                  </FieldIconWrap>
                  <FieldError id="create-shop-industrialAreaName-error" message={fe("industrialAreaName")} />
                </div>

                {/* Full Address */}
                <div className="md:col-span-2" data-field="fullAddress">
                  <label htmlFor="create-shop-fullAddress" className="mb-1 block text-sm font-medium text-gray-900">
                    Full Address <span className="text-red-500">*</span>
                  </label>
                  <FieldIconWrap icon={<MapPinFieldIcon />} error={!!fe("fullAddress")}>
                    <input
                      type="text"
                      placeholder={tr("ui.address_placeholder")}
                      {...reg("fullAddress")}
                      {...errProps("fullAddress")}
                      className={`${fieldInputClass(!!fe("fullAddress"))} ps-10`}
                    />
                  </FieldIconWrap>
                  <FieldError id="create-shop-fullAddress-error" message={fe("fullAddress")} />
                </div>
              </div>
            </section>

            {/* ==================== LOCATION ==================== */}
            <section className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <h3 className="mb-4 flex items-center gap-2.5 border-b border-gray-100 pb-3 text-[15px] font-semibold tracking-tight text-gray-900">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gray-900 text-xs font-bold text-white">
                  6
                </span>
                {t("users.location")}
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
                latInputProps={latField}
                lngInputProps={lngField}
                latError={fe("lat")}
                lngError={fe("lng")}
                disabled={isSubmitting}
              />
              </div>
              <input type="hidden" {...register("formattedAddress")} />
            </section>

            {/* ==================== DOCUMENTS ==================== */}
            <section className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <h3 className="mb-4 flex items-center gap-2.5 border-b border-gray-100 pb-3 text-[15px] font-semibold tracking-tight text-gray-900">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gray-900 text-xs font-bold text-white">
                  7
                </span>
                {t("users.documents")}
              </h3>

              <p className="mb-4 text-xs text-gray-500">{t("users.docs_section_hint")}</p>
              <div className="grid gap-5 md:grid-cols-3">
                {DOC_CATEGORIES.map((category) => (
                  <div key={category.field} data-field={category.field}>
                    <DocumentDropzone
                      category={category}
                      required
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

            {/* ==================== ADMIN CONTROLS ==================== */}
            <section className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <h3 className="mb-4 flex items-center gap-2.5 border-b border-gray-100 pb-3 text-[15px] font-semibold tracking-tight text-gray-900">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gray-900 text-xs font-bold text-white">
                  8
                </span>
                {t("users.admin_controls")}
              </h3>

              <div className="grid gap-4 md:grid-cols-3">
                {/* Most Popular */}
                <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    {...register("isMostPopular")}
                    className="h-4 w-4 rounded border-gray-300 text-[#0E7A43] focus:ring-[#0E7A43]"
                  />
                  Mark as Most Popular
                </label>

                {/* Status */}
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-900">
                    {t("users.shop_status")}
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

                {/* Documentation Status */}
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
    </ModalShell>
  );
};

export default CreateShopModal;