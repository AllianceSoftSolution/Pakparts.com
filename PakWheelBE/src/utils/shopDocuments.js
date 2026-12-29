// Shared helpers for shop documents.
//
// Each category keeps its legacy single-URL field (tradeLicense, nationalId,
// shopFrontPhoto) — still read by the mobile app — plus an array field
// (<field>Files) holding every file. The legacy field always mirrors the first
// file. Old shops only have the single string; readers merge both.

export const MAX_FILES_PER_DOC_CATEGORY = 5;

export const SHOP_DOC_CATEGORIES = [
  { field: "tradeLicense", filesField: "tradeLicenseFiles", label: "Trade License", fileBase: "trade-license" },
  { field: "nationalId", filesField: "nationalIdFiles", label: "National ID", fileBase: "national-id" },
  { field: "shopFrontPhoto", filesField: "shopFrontPhotoFiles", label: "Shop Front Photo", fileBase: "shop-front-photo" },
];

/** Every DB field that can hold a document URL (for selects / projections). */
export const SHOP_DOC_SELECT = SHOP_DOC_CATEGORIES.flatMap((c) => [c.field, c.filesField]).join(" ");

/**
 * Normalise any incoming value to a clean list of URLs.
 * Accepts a string, an array, nested arrays, or a JSON-encoded array string
 * (multipart/form-data clients often send arrays that way).
 */
export const toUrlList = (value) => {
  if (value == null) return [];
  if (typeof value === "string") {
    const s = value.trim();
    if (!s) return [];
    if (s.startsWith("[")) {
      try {
        return toUrlList(JSON.parse(s));
      } catch {
        return [];
      }
    }
    return [s];
  }
  if (Array.isArray(value)) return value.flatMap(toUrlList);
  return [];
};

const unique = (list) => [...new Set(list)];

/** All URLs of one category for a shop (legacy string first, then the array). */
export const getCategoryUrls = (shop, category) => {
  if (!shop) return [];
  return unique([...toUrlList(shop[category.field]), ...toUrlList(shop[category.filesField])]);
};

/** { tradeLicense: [...], nationalId: [...], shopFrontPhoto: [...] } */
export const getShopDocumentMap = (shop) =>
  Object.fromEntries(SHOP_DOC_CATEGORIES.map((c) => [c.field, getCategoryUrls(shop, c)]));

export const getAllShopDocumentUrls = (shop) =>
  unique(SHOP_DOC_CATEGORIES.flatMap((c) => getCategoryUrls(shop, c)));

export const countShopDocuments = (shop) =>
  SHOP_DOC_CATEGORIES.reduce((n, c) => n + getCategoryUrls(shop, c).length, 0);

/** Fields to write for one category given its full URL list. */
export const categoryWriteFields = (category, urls) => ({
  [category.field]: urls[0] || "",
  [category.filesField]: urls,
});

/** Read the URLs a client sent for a category (array field wins over the legacy one). */
export const readCategoryUrlsFromBody = (body, category) => {
  if (!body) return { provided: false, urls: [] };
  if (body[category.filesField] !== undefined) {
    return { provided: true, urls: unique(toUrlList(body[category.filesField])) };
  }
  if (body[category.field] !== undefined) {
    return { provided: true, urls: unique(toUrlList(body[category.field])) };
  }
  return { provided: false, urls: [] };
};
