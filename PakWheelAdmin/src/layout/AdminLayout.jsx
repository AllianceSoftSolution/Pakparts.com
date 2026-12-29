import React, { useState, useEffect, useRef, useCallback } from "react";
import NotificationBell from "@/components/inbox/NotificationBell";
import GlobalToast from "@/components/common/GlobalToast";
import MobileBackButton from "@/components/common/MobileBackButton";
import { tr } from "@/i18n/tr";
import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import appLogo from "@/assets/app-logo.png";
import { FEATURES } from "@/utils/featureFlags";
import { ModalShell } from "@/components/shops/ui/ModalKit";
import AnchoredMenu, { MenuItem } from "@/components/common/AnchoredMenu";
import { getStoredUser, AUTH_USER_EVENT } from "@/components/common/authUser";
import { UserFieldIcon, KeyFieldIcon } from "@/components/common/FieldIcons";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "@/components/common/LanguageSwitcher";
import { getToken } from "@/services/api";

/* --- Icons --- */

const DashboardIcon = ({ className = "" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor">
    <path
      d="M4 13h7V4H4v9Zm0 7h7v-5H4v5Zm9 0h7V11h-7v9Zm0-18v5h7V2h-7Z"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const UsersIcon = ({ className = "" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor">
    <path
      d="M16 21v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <circle cx="9" cy="7" r="3" strokeWidth="1.5" />
    <path
      d="M22 21v-1a4 4 0 0 0-3-3.87"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <path
      d="M17 4.13A3 3 0 0 1 18.5 7 3 3 0 0 1 17 9.87"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

const CustomersIcon = ({ className = "" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor">
    <circle cx="12" cy="8" r="4" strokeWidth="1.5" />
    <path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const BrandsIcon = ({ className = "" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor">
    <path d="M20 13.5 13.5 20a1.5 1.5 0 0 1-2.12 0L4 12.62V4h8.62L20 11.38a1.5 1.5 0 0 1 0 2.12Z" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="9" cy="9" r="1.2" strokeWidth="1.5" />
  </svg>
);

const ModelsIcon = ({ className = "" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor">
    <rect x="3" y="3" width="7" height="7" rx="1.5" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="14" y="3" width="7" height="7" rx="1.5" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="14" y="14" width="7" height="7" rx="1.5" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const YearsIcon = ({ className = "" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor">
    <rect x="3" y="4" width="18" height="18" rx="2" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M16 2v4M8 2v4M3 10h18" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const IndustrialAreaIcon = ({ className = "" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor">
    <path d="M3 21h18M5 21V7l5-4v18M13 21V11l6-4v14" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M9 9H8M9 12H8M9 15H8M17 13h-1M17 16h-1" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const BellIcon = ({ className = "" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="black" stroke="currentColor">
    <path
      d="M6 9a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6Z"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <path
      d="M10 19a2 2 0 0 0 4 0"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

const CogIcon = ({ className = "" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor">
    <path
      d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z"
      strokeWidth="1.5"
    />
    <path
      d="M19.4 8.5 20 7l-1.4-2.4-1.7.2a5.8 5.8 0 0 0-1.2-.7L15 2h-3l-.7 2.1c-.4.2-.8.4-1.2.7l-1.7-.2L7 7l.6 1.5c-.1.5-.1.9 0 1.4L7 11.5 5.6 14l1.7.2c.3.3.7.5 1.2.7L12 22l3-7.9c.4-.2.8-.4 1.2-.7l1.7-.2L19.4 12l-.6-1.5c.1-.5.1-.9 0-1.4Z"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const LogoutIcon = ({ className = "" }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor">
    <path
      d="M9 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <path
      d="M16 17 21 12 16 7"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M21 12H9" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/* --- Helper Functions --- */

/**
 * Get user data from localStorage
 * Adjust the key names based on how you store user data during login
 */
const getUserFromStorage = () => {
  const stored = getStoredUser();
  if (stored) return stored;
  try {
    // Try to get user data - adjust key names as per your auth implementation
    const userStr = 
      window.localStorage.getItem("user") || 
      window.localStorage.getItem("userData") ||
      window.sessionStorage.getItem("user") ||
      window.sessionStorage.getItem("userData");

    if (userStr) {
      return JSON.parse(userStr);
    }

    // If user data is stored separately
    const fullName = 
      window.localStorage.getItem("userFullName") || 
      window.localStorage.getItem("userName");
    const role = 
      window.localStorage.getItem("userRole") || 
      window.localStorage.getItem("role");
    const avatar = 
      window.localStorage.getItem("userAvatar") || 
      window.localStorage.getItem("avatar");

    if (fullName || role) {
      return { fullName, role, avatar };
    }

    return null;
  } catch (error) {
    console.error("Error parsing user data from storage:", error);
    return null;
  }
};

/**
 * Clear all auth data from storage
 */
const clearAuthStorage = () => {
  // Clear localStorage
  window.localStorage.removeItem("authToken");
  window.localStorage.removeItem("user");
  window.localStorage.removeItem("userData");
  window.localStorage.removeItem("userFullName");
  window.localStorage.removeItem("userName");
  window.localStorage.removeItem("userRole");
  window.localStorage.removeItem("role");
  window.localStorage.removeItem("userAvatar");
  window.localStorage.removeItem("avatar");

  // Clear sessionStorage
  window.sessionStorage.removeItem("authToken");
  window.sessionStorage.removeItem("user");
  window.sessionStorage.removeItem("userData");
  window.localStorage.removeItem("authUser");
  window.sessionStorage.removeItem("authUser");
};

/**
 * Format role for display
 */
const formatRole = (role) => {
  if (!role) return tr("ui.admin");
  
  const roleMap = {
    admin: tr("ui.role_super_admin"),
    superadmin: tr("ui.role_super_admin"),
    super_admin: tr("ui.role_super_admin"),
    merchant: tr("ui.role_shop_owner"),
    user: tr("ui.role_user"),
  };

  return roleMap[role.toLowerCase()] || role.charAt(0).toUpperCase() + role.slice(1);
};

/**
 * Get initials from name
 */
const getInitials = (name) => {
  if (!name) return "SA";
  const parts = name.trim().split(" ");
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
};

/* --- Sidebar --- */

const navItems = [
  { labelKey: "sidebar.dashboard", to: "/dashboard", icon: DashboardIcon, end: true },
  { labelKey: "sidebar.merchants_management", to: "/dashboard/shops", icon: UsersIcon },
  { labelKey: "sidebar.users", to: "/dashboard/users", icon: CustomersIcon },
  { labelKey: "sidebar.brands", to: "/dashboard/brands", icon: BrandsIcon },
  { labelKey: "sidebar.models", to: "/dashboard/models", icon: ModelsIcon },
  { labelKey: "sidebar.years", to: "/dashboard/years", icon: YearsIcon },
  { labelKey: "sidebar.industrial_areas", to: "/dashboard/industrial-areas", icon: IndustrialAreaIcon },
  { labelKey: "sidebar.notifications", to: "/dashboard/notifications", icon: BellIcon },
  { labelKey: "sidebar.platform_settings", to: "/dashboard/settings", icon: CogIcon },
];

const Sidebar = ({ isMobile = false, open = true, onClose = () => {}, onLogout = () => {}, user = null }) => {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.dir() === "rtl";
  const base = isMobile
    ? "fixed inset-y-0 start-0 z-40 w-64 transform transition-transform md:hidden"
    : "hidden md:flex md:w-64 flex-shrink-0";

  const translate = isMobile ? (open ? "translate-x-0" : "-translate-x-full rtl:translate-x-full") : "";
  const navItemLayout = isRTL ? "flex-row-reverse gap-3 text-right" : "gap-3 text-left";

  return (
    <>
      {isMobile && open && (
        <div
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`${base} ${translate} bg-[#0D1210] text-gray-100 flex flex-col`}
      >
        {/* Logo */}
        <div className="flex h-20 items-center gap-3 border-b border-white/10 px-5">
          <img
            src={appLogo}
            alt=""
            width={40}
            height={40}
            className="h-10 w-10 shrink-0 rounded-xl object-contain ring-1 ring-white/20 shadow-[0_6px_18px_-6px_rgba(79,70,229,0.6)]"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-bold tracking-tight text-white">{t("header.app_name")}</p>
            <p className="truncate text-[11px] font-medium uppercase tracking-wider text-[#86EFAC]">{t("header.admin_panel")}</p>
          </div>
          {isMobile && (
            <button type="button" onClick={onClose} aria-label={t("common.close")} className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-400 transition hover:bg-white/10 hover:text-white">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" /></svg>
            </button>
          )}
        </div>

        {/* Nav items */}
        <nav className="mt-6 flex-1 space-y-1 px-3">
          {navItems
            .filter((item) => {
              if (item.to === "/dashboard/settings" && !FEATURES.platformSettings) return false;
              // Show Industrial Areas to admin and sub-admin; hide only for non-admin users
              if (item.labelKey === "sidebar.industrial_areas") {
                if (!user || (user.role !== "admin" && user.role !== "sub-admin")) {
                  return false;
                }
                return true;
              }
              return true;
            })
            .map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  [
                    "flex items-center rounded-xl px-4 py-3 text-sm font-medium transition",
                    navItemLayout,
                    isActive
                      ? "bg-[#0E7A43] text-white"
                      : "text-gray-300 hover:bg-[#18241D]",
                  ].join(" ")
                }
                onClick={isMobile ? onClose : undefined}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="flex-1">{t(item.labelKey)}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="mt-auto border-t border-white/10 px-3 py-5">
          <button
            type="button"
            onClick={onLogout}
            className="group flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-start text-sm font-semibold text-gray-200 transition hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-500/30"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-gray-200 transition group-hover:bg-red-500 group-hover:text-white">
              <LogoutIcon className="h-4 w-4 rtl:-scale-x-100" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block">{t('sidebar.log_out')}</span>
              <span className="block truncate text-[11px] font-normal text-gray-400 group-hover:text-red-200/80">{t('header.logout_hint')}</span>
            </span>
            <svg className="h-4 w-4 shrink-0 text-gray-500 transition group-hover:translate-x-0.5 group-hover:text-red-300 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d="m9 18 6-6-6-6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </div>
      </aside>
    </>
  );
};

/* --- User Avatar Component --- */

const UserAvatar = ({ user, size = "md" }) => {
  const sizeClasses = {
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-12 w-12 text-base",
  };

  if (user?.avatar) {
    return (
      <div className={`${sizeClasses[size]} overflow-hidden rounded-full bg-gray-300`}>
        <img
          src={user.avatar}
          alt={user.fullName || "User"}
          className="h-full w-full object-cover"
          onError={(e) => {
            // Fallback to initials if image fails to load
            e.target.style.display = "none";
            e.target.parentElement.innerHTML = `
              <div class="h-full w-full flex items-center justify-center bg-emerald-600 text-white font-semibold">
                ${getInitials(user.fullName)}
              </div>
            `;
          }}
        />
      </div>
    );
  }

  // Fallback to initials
  return (
    <div
      className={`${sizeClasses[size]} flex items-center justify-center rounded-full bg-emerald-600 text-white font-semibold`}
    >
      {getInitials(user?.fullName)}
    </div>
  );
};

/* --- Layout --- */

/* --- Header profile dropdown --- */

const ProfileMenu = ({ user, onNavigate, onLogout }) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  const go = (path) => { close(); onNavigate(path); };
  return (
    <>
      <button
        ref={ref}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t("header.account_menu")}
        className="flex items-center gap-2 rounded-xl border border-transparent p-0.5 transition hover:border-gray-200 hover:bg-white focus:outline-none focus-visible:ring-4 focus-visible:ring-[#0E7A43]/20 sm:pe-2"
      >
        <UserAvatar user={user} size="sm" />
        <span className="hidden min-w-0 text-start lg:block">
          <span className="block max-w-[140px] truncate text-sm font-semibold text-gray-900">{user?.fullName || tr("ui.admin")}</span>
          <span className="block text-[11px] text-gray-500">{formatRole(user?.role)}</span>
        </span>
        <svg className="hidden h-3.5 w-3.5 text-gray-400 sm:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      <AnchoredMenu open={open} anchorRef={ref} onClose={close} width={280} label={t("header.account_menu")}>
        <div className="flex items-center gap-3 border-b border-gray-100 bg-gradient-to-br from-[#EAF6EF] to-white px-4 py-3.5">
          <UserAvatar user={user} size="md" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-gray-900">{user?.fullName || tr("ui.admin")}</p>
            <p className="truncate text-xs text-gray-500">{user?.email || "-"}</p>
            <span className="mt-1 inline-flex rounded-full bg-[#EAF6EF] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#0E7A43]">{formatRole(user?.role)}</span>
          </div>
        </div>
        <div className="py-1.5">
          <MenuItem icon={<UserFieldIcon />} onClick={() => go("/dashboard/profile")}>{t("header.my_profile")}</MenuItem>
          <MenuItem icon={<KeyFieldIcon />} onClick={() => go("/dashboard/profile#password")}>{t("header.change_password")}</MenuItem>
          <div role="separator" className="my-1.5 border-t border-gray-100" />
          <MenuItem danger icon={<LogoutIcon className="rtl:-scale-x-100" />} onClick={() => { close(); onLogout(); }}>{t("sidebar.log_out")}</MenuItem>
        </div>
      </AnchoredMenu>
    </>
  );
};

const PAGE_TITLES = [
  ["/dashboard/shops", "sidebar.merchants_management"],
  ["/dashboard/users", "sidebar.users"],
  ["/dashboard/brands", "sidebar.brands"],
  ["/dashboard/models", "sidebar.models"],
  ["/dashboard/years", "sidebar.years"],
  ["/dashboard/industrial-areas", "sidebar.industrial_areas"],
  ["/dashboard/inbox", "inbox.title"],
  ["/dashboard/notifications", "sidebar.notifications"],
  ["/dashboard/settings", "sidebar.platform_settings"],
  ["/dashboard/profile", "header.my_profile"],
];
const pageTitleKey = (path) => (PAGE_TITLES.find(([p]) => path.startsWith(p)) || [null, "sidebar.dashboard"])[1];

const AdminLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState(() => getUserFromStorage());
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Load user data from storage on mount
  useEffect(() => {
    const refresh = () => setUser(getUserFromStorage());
    window.addEventListener(AUTH_USER_EVENT, refresh);

    // Optional: Redirect to login if no user/token
    const token = getToken();
    if (!token) {
      // Uncomment if you want to redirect to login
      // navigate("/login", { replace: true });
    }
    return () => window.removeEventListener(AUTH_USER_EVENT, refresh);
  }, [navigate]);

  // Handle logout
  const handleLogout = () => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = () => {
    clearAuthStorage();
    setShowLogoutConfirm(false);
    navigate("/", { replace: true });
  };

  const cancelLogout = () => {
    setShowLogoutConfirm(false);
  };

  // Navigate to notifications

  return (
    <div className="flex min-h-screen bg-white text-gray-900">
      {/* Sidebar (desktop + mobile) */}
      <Sidebar onLogout={handleLogout} user={user} />
      <Sidebar
        isMobile
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
        user={user}
      />

      {/* Main area */}
      <div className="flex min-h-screen flex-1 flex-col overflow-hidden">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-gray-200/80 bg-white/85 px-3 backdrop-blur supports-[backdrop-filter]:bg-white/70 sm:px-4 md:h-[72px] md:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-black text-white shadow-[0_8px_20px_-8px_rgba(0,0,0,0.5)] transition hover:bg-gray-900 md:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label={t("header.open_menu")}
              aria-expanded={sidebarOpen}
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" stroke="currentColor" fill="none" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10" strokeWidth="1.8" strokeLinecap="round" /></svg>
            </button>
            <img src={appLogo} alt="" width={32} height={32} className="h-8 w-8 rounded-lg md:hidden" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-gray-900 md:text-base">{t(pageTitleKey(location.pathname))}</p>
              <p className="hidden truncate text-xs text-gray-500 sm:block">{t("header.welcome", { name: (user?.fullName || tr("ui.admin")).split(" ")[0] })}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <LanguageSwitcher compact />
            <NotificationBell />
            <ProfileMenu user={user} onNavigate={navigate} onLogout={handleLogout} />
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 px-4 pb-10 pt-6 md:px-10">
          {location.pathname.replace(/\/+$/, "") !== "/dashboard" && <MobileBackButton />}
          <Outlet />
        </main>
        <footer
          data-admin-footer
          className="border-t border-gray-100 bg-white px-4 py-4 text-center text-xs leading-relaxed text-gray-400 md:px-10"
        >
          {t("ui.footer_dev_by")}{" "}
          <a
            href="https://alliancesoftwaresolutions.com/"
            target="_blank"
            rel="noopener noreferrer"
            dir="ltr"
            className="inline-block font-medium text-gray-500 underline-offset-2 transition hover:text-gray-900 hover:underline focus-visible:underline focus-visible:outline-none"
          >
            {t("ui.footer_company")}
          </a>
        </footer>
        <GlobalToast />
      </div>

      {/* Logout Confirmation Modal */}
      <ModalShell
        open={showLogoutConfirm}
        onClose={cancelLogout}
        title={t("header.logout_title")}
        icon={<LogoutIcon className="h-4 w-4" />}
        maxWidth="max-w-sm"
        hideDefaultClose
        bodyClassName="bg-white"
        footer={
          <>
            <button type="button" onClick={cancelLogout} className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-800 transition hover:bg-gray-50">
              {t("common.cancel")}
            </button>
            <button type="button" onClick={confirmLogout} autoFocus className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgba(220,38,38,0.6)] transition hover:bg-red-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-500/30">
              <LogoutIcon className="h-4 w-4 rtl:-scale-x-100" />
              {t("sidebar.log_out")}
            </button>
          </>
        }
      >
        <div className="flex items-center gap-3 rounded-2xl border border-gray-200/80 bg-[#F5F8F6] p-3">
          <UserAvatar user={user} size="md" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-gray-900">{user?.fullName || tr("ui.admin")}</p>
            <p className="truncate text-xs text-gray-500">{user?.email || formatRole(user?.role)}</p>
          </div>
        </div>
        <p className="mt-4 text-sm text-gray-700">{t("header.logout_text")}</p>
      </ModalShell>
    </div>
  );
};

export default AdminLayout;