import React from "react";
import { useTranslation } from "react-i18next";
import { SearchIcon } from "../ui/Icons";
import SearchableSelect from "@/components/common/SearchableSelect";
import {
  DocumentIcon,
  PulseIcon,
  XIcon,
} from "../ui/ShopPageIcons";

// Toolbar filter built on the shared SearchableSelect (portal menu, flips up,
// keyboard support). Values / onChange are unchanged, so URL state and the
// server-side query keep working exactly as before.
const FilterSelect = ({ id, label, icon, value, onChange, options }) => (
  <div className="w-full sm:w-auto">
    <label htmlFor={id} className="sr-only">
      {label}
    </label>
    <SearchableSelect
      id={id}
      variant="filter"
      searchable={false}
      icon={icon}
      ariaLabel={label}
      options={options}
      value={value}
      onChange={(v) => onChange(v ?? "")}
      placeholder={options[0]?.label}
    />
  </div>
);

const ShopFilters = ({
  loading = false,
  searchInput,
  onSearchChange,
  statusFilter = "",
  onStatusChange,
  docFilter = "",
  onDocChange,
  onClearFilters,
}) => {
  const { t } = useTranslation();
  const hasActiveFilters =
    Boolean(statusFilter) || Boolean(docFilter) || Boolean(searchInput?.trim());

  return (
    <div className="mt-6 rounded-2xl border border-gray-200/80 bg-white p-3 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_8px_24px_-16px_rgba(16,24,40,0.12)]">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="group flex h-11 w-full min-w-0 shrink-0 items-center gap-3 lg:w-auto lg:flex-1 rounded-xl border border-gray-200 bg-[#F5F8F6] px-4 transition focus-within:border-[#0E7A43] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#0E7A43]/10">
          <SearchIcon />
          <input
            type="text"
            placeholder={t("users.search_placeholder")}
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full border-none bg-transparent text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-0"
          />
          {loading && (
            <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-[#B7E1C8] border-t-[#0E7A43]" role="status" aria-label={t("common.loading")} />
          )}
        </label>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          {onDocChange && (
            <FilterSelect
              id="shops-doc-filter"
              label={t("users.filter_documentation")}
              icon={<DocumentIcon className="h-4 w-4" />}
              value={docFilter}
              onChange={onDocChange}
              options={[
                { value: "", label: t("users.filter_all_documentation") },
                { value: "verified", label: t("users.doc_verified") },
                { value: "unverified", label: t("users.doc_unverified") },
              ]}
            />
          )}
          {onStatusChange && (
            <FilterSelect
              id="shops-status-filter"
              label={t("users.filter_status")}
              icon={<PulseIcon className="h-4 w-4" />}
              value={statusFilter}
              onChange={onStatusChange}
              options={[
                { value: "", label: t("users.filter_all_statuses") },
                { value: "active", label: t("common.active") },
                { value: "suspended", label: t("users.status_suspended") },
                { value: "pending", label: t("users.status_pending") },
              ]}
            />
          )}
          {onClearFilters && hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-gray-500 transition hover:bg-[#EAF6EF] hover:text-[#0E7A43] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#0E7A43]/20"
            >
              <XIcon className="h-3.5 w-3.5" />
              {t("users.clear_filters")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ShopFilters;
