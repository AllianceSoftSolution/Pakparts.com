/**
 * Format date for display
 */
export const formatDate = (value) => {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
};

/**
 * Normalize API list response
 */
export const normalizeList = (data) =>
  data?.data ||
  data?.items ||
  data?.brands ||
  data?.areas ||
  data?.merchants ||
  [];

/**
 * Resolve URL with base
 */
export const resolveUrl = (apiBaseUrl, value) => {
  if (!value) return "";
  if (typeof value !== "string") return "";
  if (value.startsWith("http")) return value;
  return `${apiBaseUrl}${value.startsWith("/") ? "" : "/"}${value}`;
};

/**
 * Build query string from params
 */
export const buildQueryString = (params) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  });
  return query.toString();
};

/**
 * Safe JSON parse
 */
export const safeJsonParse = (str, fallback = null) => {
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
};