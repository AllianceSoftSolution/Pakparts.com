// src/hooks/useShopCatalogOptions.js
import { useEffect, useState } from "react";
import { tr } from "@/i18n/tr";
import { apiGet, getToken } from "@/services/api";

// Backend caps list endpoints at 100 per page, so walk every page.
const PAGE_SIZE = 100;
const MAX_PAGES = 50;

const fetchAllPages = async (basePath, listKey) => {
  const items = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const sep = basePath.includes("?") ? "&" : "?";
    const data = await apiGet(`${basePath}${sep}page=${page}&limit=${PAGE_SIZE}`);
    items.push(...(data?.[listKey] || []));
    if (!data?.meta?.hasNextPage) break;
  }
  return items;
};

const idOf = (v) => String(v?._id || v?.id || v || "");

/**
 * Loads car models for the selected brands and years for the selected models
 * (Brand -> Model -> Year), straight from the server so nothing is cut off by
 * the page limit.
 */
const useShopCatalogOptions = ({ open, brandIds = [], modelIds = [] }) => {
  // Each result remembers the brand/model key it was loaded for, so loading
  // state is derived (key mismatch) instead of being set inside the effect.
  const [modelsResult, setModelsResult] = useState({ key: null, list: [], error: "" });
  const [yearsResult, setYearsResult] = useState({ key: null, list: [], error: "" });

  const brandKey = [...brandIds].map(String).sort().join(",");
  const modelKey = [...modelIds].map(String).sort().join(",");
  const enabled = open && !!getToken();

  useEffect(() => {
    if (!enabled || !brandKey) return undefined;
    let cancelled = false;

    fetchAllPages(`/api/admin/models?status=active&brand=${encodeURIComponent(brandKey)}`, "models")
      .then((list) => {
        if (cancelled) return;
        const allowed = new Set(brandKey.split(","));
        // Defensive client-side filter in case the server ignores the brand list
        setModelsResult({
          key: brandKey,
          list: list.filter((m) => allowed.has(idOf(m.brand))),
          error: "",
        });
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("Failed to fetch models:", err);
        setModelsResult({ key: brandKey, list: [], error: err.message || tr("ui.err_load_models") });
      });

    return () => {
      cancelled = true;
    };
  }, [enabled, brandKey]);

  useEffect(() => {
    if (!enabled || !modelKey) return undefined;
    let cancelled = false;

    fetchAllPages(`/api/admin/years?status=active&model=${encodeURIComponent(modelKey)}`, "years")
      .then((list) => {
        if (cancelled) return;
        const allowed = new Set(modelKey.split(","));
        setYearsResult({
          key: modelKey,
          list: list.filter((y) => allowed.has(idOf(y.model))),
          error: "",
        });
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("Failed to fetch years:", err);
        setYearsResult({ key: modelKey, list: [], error: err.message || tr("ui.err_load_years") });
      });

    return () => {
      cancelled = true;
    };
  }, [enabled, modelKey]);

  const modelsCurrent = !!brandKey && modelsResult.key === brandKey;
  const yearsCurrent = !!modelKey && yearsResult.key === modelKey;

  return {
    models: modelsCurrent ? modelsResult.list : [],
    years: yearsCurrent ? yearsResult.list : [],
    modelsLoading: enabled && !!brandKey && !modelsCurrent,
    yearsLoading: enabled && !!modelKey && !yearsCurrent,
    modelsError: modelsCurrent ? modelsResult.error : "",
    yearsError: yearsCurrent ? yearsResult.error : "",
    // true once the lists match the current selection (safe to prune selections).
    // A failed load is not "ready" so selections are kept.
    modelsReady: enabled && (!brandKey || (modelsCurrent && !modelsResult.error)),
    yearsReady: enabled && (!modelKey || (yearsCurrent && !yearsResult.error)),
  };
};

export const pruneSelection = (selected, options) => {
  const allowed = new Set(options.map(idOf));
  const next = selected.filter((id) => allowed.has(String(id)));
  return next.length === selected.length ? selected : next;
};

/**
 * Pull a field -> message map out of an ApiError (supports both the
 * `errors` map and the express-validator `details` array).
 */
export const getApiFieldErrors = (err) => {
  const data = err?.data || {};
  const out = { ...(data.errors && typeof data.errors === "object" ? data.errors : {}) };
  if (Array.isArray(data.details)) {
    data.details.forEach((d) => {
      if (d?.field && !out[d.field]) out[d.field] = d.message;
    });
  }
  return out;
};

export default useShopCatalogOptions;
