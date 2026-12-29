import React from "react";
import { useTranslation } from "react-i18next";
import ShopStatCard from "./ShopStatCard";
import {
  StoreIcon,
  CheckCircleIcon,
  BanIcon,
  ClockIcon,
} from "../ui/ShopPageIcons";

// filter "" = all shops
const CARDS = [
  { filter: "", labelKey: "users.total_merchants", statKey: "totalUsers", tone: "primary", icon: <StoreIcon className="h-5 w-5" /> },
  { filter: "active", labelKey: "users.total_active", statKey: "totalActive", tone: "success", icon: <CheckCircleIcon className="h-5 w-5" /> },
  { filter: "suspended", labelKey: "users.total_suspended", statKey: "totalSuspended", tone: "danger", icon: <BanIcon className="h-5 w-5" /> },
  { filter: "pending", labelKey: "users.total_pending", statKey: "totalPending", tone: "warning", icon: <ClockIcon className="h-5 w-5" /> },
];

const ShopStatsCards = ({ stats, activeFilter = "", onFilterChange }) => {
  const { t } = useTranslation();

  const handleClick = (filter) => {
    if (!onFilterChange) return;
    // Clicking the already-selected card (or Total) clears the filter
    onFilterChange(filter && filter === activeFilter ? "" : filter);
  };

  return (
    <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {CARDS.map(({ filter, labelKey, statKey, tone, icon }) => {
        const label = t(labelKey);
        const isActive = activeFilter === filter;
        return (
          <ShopStatCard
            key={statKey}
            label={label}
            value={stats[statKey]}
            tone={tone}
            icon={icon}
            highlight={!filter && !activeFilter}
            active={isActive}
            hint={
              onFilterChange
                ? isActive && filter
                  ? t("users.card_hint_clear")
                  : t("users.card_hint_filter")
                : undefined
            }
            onClick={onFilterChange ? () => handleClick(filter) : undefined}
            ariaLabel={t("users.filter_by_card", { label })}
          />
        );
      })}
    </div>
  );
};

export default ShopStatsCards;
