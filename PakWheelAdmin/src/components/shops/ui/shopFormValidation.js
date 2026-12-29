// Shared, framework-free validation for the Add New Shop (CreateShopModal) and
// Edit Shop (ShopFormModal) forms. Returns a map of field key -> { key, params }
// where `key` is an i18n key. Field keys are the same names the backend uses
// in its `errors` map, so client and server errors land on the same field.
//
// Required set (kept in sync with the backend):
//   create: email, password, confirmPassword, shopName, businessType,
//           brandIds, contactPhone, fullAddress, lat/lng (location),
//           tradeLicense, nationalId, shopFrontPhoto
//   edit:   merchantId, ownerEmail, shopName, businessType, brandIds, contactPhone,
//           fullAddress, lat/lng (location), and every document category
//           that already had files

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_RE = /^\+?[0-9]{7,20}$/;

export const DOC_FIELDS = ["tradeLicense", "nationalId", "shopFrontPhoto"];
const DOC_REQUIRED_KEYS = {
  tradeLicense: "users.trade_license_required",
  nationalId: "users.national_id_required",
  shopFrontPhoto: "users.shop_front_photo_required",
};

export const REQUIRED_FIELDS = {
  create: ["email", "password", "confirmPassword", "shopName", "businessType", "brandIds", "contactPhone", "fullAddress", "lat", "lng", ...DOC_FIELDS],
  edit: ["merchantId", "ownerEmail", "shopName", "businessType", "brandIds", "contactPhone", "fullAddress", "lat", "lng"],
};

const str = (v) => (v == null ? "" : String(v)).trim();
const err = (key, params) => (params ? { key, params } : { key });

/**
 * @param {object} input
 * @param {"create"|"edit"} input.mode
 * @param {object} input.values        text values (react-hook-form values)
 * @param {string} input.ownerPhone    full owner phone (dial code + digits) or ""
 * @param {string} input.contactPhone  full contact phone or ""
 * @param {string[]} input.brandIds
 * @param {object} input.docCounts     { tradeLicense: n, ... }
 * @param {object} [input.docRequired] edit only: categories that may not be emptied
 */
export function validateShopForm({
  mode = "create",
  values = {},
  ownerPhone = "",
  contactPhone = "",
  brandIds = [],
  docCounts = {},
  docRequired,
} = {}) {
  const e = {};
  const isCreate = mode !== "edit";
  const maxLen = (field, max) => {
    if (!e[field] && str(values[field]).length > max) e[field] = err("users.v_max_length", { max });
  };

  if (isCreate) {
    const fullName = str(values.fullName);
    if (fullName && (fullName.length < 2 || fullName.length > 100)) e.fullName = err("users.v_full_name_length");

    const email = str(values.email);
    if (!email) e.email = err("users.v_email_required");
    else if (!EMAIL_RE.test(email)) e.email = err("users.v_email_invalid");

    if (str(ownerPhone) && !PHONE_RE.test(str(ownerPhone))) e.phone = err("users.v_phone_invalid");

    const password = values.password == null ? "" : String(values.password);
    if (!password) e.password = err("users.v_password_required");
    else if (password.length < 6) e.password = err("users.v_password_min");

    const confirm = values.confirmPassword == null ? "" : String(values.confirmPassword);
    if (!confirm) e.confirmPassword = err("users.v_confirm_required");
    else if (password && confirm !== password) e.confirmPassword = err("users.v_password_mismatch");
  } else {
    if (!str(values.merchantId)) e.merchantId = err("users.select_merchant_required");

    // Owner account (edit): email required; name/phone optional; password
    // optional (blank keeps the current one) but must be confirmed.
    const oName = str(values.ownerFullName);
    if (oName && (oName.length < 2 || oName.length > 100)) e.ownerFullName = err("users.v_full_name_length");
    const oEmail = str(values.ownerEmail);
    if (!oEmail) e.ownerEmail = err("users.v_email_required");
    else if (!EMAIL_RE.test(oEmail)) e.ownerEmail = err("users.v_email_invalid");
    if (str(ownerPhone) && !PHONE_RE.test(str(ownerPhone))) e.ownerPhone = err("users.v_phone_invalid");
    const oPass = values.ownerPassword == null ? "" : String(values.ownerPassword);
    const oConfirm = values.ownerConfirmPassword == null ? "" : String(values.ownerConfirmPassword);
    if (oPass && oPass.length < 6) e.ownerPassword = err("users.v_password_min");
    if (oPass && !oConfirm) e.ownerConfirmPassword = err("users.v_confirm_required");
    else if ((oPass || oConfirm) && oPass !== oConfirm) e.ownerConfirmPassword = err("users.v_password_mismatch");
  }

  const shopName = str(values.shopName);
  if (!shopName) e.shopName = err("users.v_shop_name_required");
  else if (shopName.length < 2 || shopName.length > 200) e.shopName = err("users.v_shop_name_length");

  if (!str(values.businessType)) e.businessType = err("users.v_business_type_required");
  maxLen("businessType", 100);
  maxLen("shortDescription", 500);

  if (!Array.isArray(brandIds) || brandIds.filter(Boolean).length === 0) e.brandIds = err("users.select_one_brand");

  const phone = str(contactPhone);
  if (!phone) e.contactPhone = err("users.contact_phone_required");
  else if (!PHONE_RE.test(phone)) e.contactPhone = err("users.v_phone_invalid");

  maxLen("industrialAreaName", 200);
  if (!str(values.fullAddress)) e.fullAddress = err("users.v_full_address_required");
  maxLen("fullAddress", 300);

  const latRaw = str(values.lat);
  const lngRaw = str(values.lng);
  const lat = Number(latRaw);
  const lng = Number(lngRaw);
  if (!latRaw) e.lat = err("users.location_required");
  else if (!Number.isFinite(lat) || lat < -90 || lat > 90) e.lat = err("users.lat_invalid");
  if (!lngRaw) e.lng = err("users.location_required");
  else if (!Number.isFinite(lng) || lng < -180 || lng > 180) e.lng = err("users.lng_invalid");

  DOC_FIELDS.forEach((f) => {
    const needed = isCreate ? true : !!docRequired?.[f];
    if (needed && !(Number(docCounts[f]) > 0)) e[f] = err(DOC_REQUIRED_KEYS[f]);
  });

  return e;
}

/** Translate a validateShopForm() result into { field: message }. */
export const translateErrors = (errors, t) =>
  Object.fromEntries(Object.entries(errors).map(([f, v]) => [f, t(v.key, v.params)]));

/**
 * Normalise a backend errors map ({ field: message }, from the controller or
 * express-validator `path`) onto the form's field keys.
 */
export function mapServerErrors(serverErrors = {}) {
  const out = {};
  Object.entries(serverErrors || {}).forEach(([rawField, message]) => {
    if (!message) return;
    let f = String(rawField).replace(/\[\d*\]$/, "").replace(/\.\*$/, "");
    if (f === "location" || f === "location.lat" || f === "lat") f = "lat";
    else if (f === "location.lng" || f === "lng") f = "lng";
    else if (f === "ownerPhone") f = "phone";
    else if (f === "shortShopDescription") f = "shortDescription";
    else if (f === "brandId") f = "brandIds";
    else if (f === "industrialAreaId") f = "industrialAreaIds";
    else if (/Files$/.test(f) && DOC_FIELDS.includes(f.replace(/Files$/, ""))) f = f.replace(/Files$/, "");
    if (!out[f]) out[f] = String(message);
  });
  return out;
}

const FOCUSABLE =
  'input:not([type="hidden"]):not([disabled]):not([type="file"]), textarea:not([disabled]), select:not([disabled]), button:not([disabled]), [tabindex="0"]';

/**
 * Scroll to and focus the first element (in DOM order) whose data-field lists
 * one of the invalid field keys. Returns the field key it focused, or null.
 */
export function focusFirstInvalid(root, invalidFields) {
  if (!root || !invalidFields?.length) return null;
  const set = new Set(invalidFields);
  const nodes = root.querySelectorAll("[data-field]");
  for (const node of nodes) {
    const keys = String(node.getAttribute("data-field") || "").split(/\s+/);
    const hit = keys.find((k) => set.has(k));
    if (!hit) continue;
    if (typeof node.scrollIntoView === "function") node.scrollIntoView({ behavior: "smooth", block: "center" });
    // an explicit [data-focus-target] wins, then the first focusable control
    const target =
      node.querySelector("[data-focus-target]") ||
      (node.matches?.(FOCUSABLE) ? node : node.querySelector(FOCUSABLE));
    target?.focus?.({ preventScroll: true });
    return hit;
  }
  return null;
}

export const fieldInputClass = (hasError) =>
  `w-full rounded-2xl border px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-1 ${
    hasError
      ? "border-red-400 focus:border-red-500 focus:ring-red-500"
      : "border-gray-200 focus:border-[#0E7A43] focus:ring-[#0E7A43]"
  }`;
