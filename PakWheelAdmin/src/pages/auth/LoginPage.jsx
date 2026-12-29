// src/pages/LoginPage.jsx

import React from "react";
import { tr } from "@/i18n/tr";
import logo from "@/assets/logo.png";
import loginBackground from "@/assets/loginBackground.png";
import { Link, useNavigate } from "react-router-dom";
import { useGoogleLogin } from "@react-oauth/google";
import { useTranslation } from 'react-i18next';
import { apiPost, ApiError } from "@/services/api";

/* --- Icons --- */

const EmailIcon = () => (
  <svg
    className="h-4 w-4"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <rect x="3" y="5" width="18" height="14" rx="2" ry="2" strokeWidth="1.5" />
    <path d="M4 7l8 6 8-6" strokeWidth="1.5" />
  </svg>
);

const LockIcon = () => (
  <svg
    className="h-4 w-4"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <rect
      x="4"
      y="10"
      width="16"
      height="10"
      rx="2"
      ry="2"
      strokeWidth="1.5"
    />
    <path
      d="M8 10V8a4 4 0 0 1 8 0v2"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

const EyeIcon = () => (
  <svg
    className="h-4 w-4 text-[#55625A]"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      d="M2.25 12s2.25-7.25 9.75-7.25S21.75 12 21.75 12 19.5 19.25 12 19.25 2.25 12 2.25 12Z"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="12" r="3" strokeWidth="1.5" />
  </svg>
);

const EyeOffIcon = () => (
  <svg
    className="h-4 w-4 text-[#7B8880]"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      d="M3 3l18 18"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M10.584 10.59A2.25 2.25 0 0 0 12 14.25a2.25 2.25 0 0 0 2.25-2.25c0-.46-.14-.886-.381-1.242"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M9.88 5.084A9.4 9.4 0 0 1 12 4.75c4.5 0 8.25 3.25 9.75 7.75a10.78 10.78 0 0 1-2.07 3.4M6.18 6.19C4.115 7.45 2.66 9.32 2.25 11.75c.75 3.75 3.5 6.75 7.75 7.5a9.9 9.9 0 0 0 3.15 0"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const GoogleIcon = () => (
  <svg className="h-5 w-5" viewBox="0 0 48 48">
    <path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6 1.54 7.38 2.84l5.42-5.33C33.64 3.6 29.3 1.5 24 1.5 14.82 1.5 7.15 6.98 4.15 14.72l6.8 5.28C12.33 14.47 17.62 9.5 24 9.5z"
    />
    <path
      fill="#4285F4"
      d="M46.5 24.5c0-1.64-.15-3.22-.43-4.75H24v9h12.7c-.55 2.95-2.22 5.46-4.73 7.15l7.34 5.7C43.95 37.9 46.5 31.7 46.5 24.5z"
    />
    <path
      fill="#FBBC05"
      d="M10.95 28.22A14.4 14.4 0 0 1 10.5 24c0-1.47.25-2.89.68-4.22l-6.8-5.28A22.4 22.4 0 0 0 1.5 24c0 3.6.86 7 2.88 10.02l6.57-5.8z"
    />
    <path
      fill="#34A853"
      d="M24 46.5c6.3 0 11.6-2.07 15.46-5.64l-7.34-5.7C29.98 36.6 27.22 37.5 24 37.5c-6.38 0-11.67-4.97-12.77-11.5l-6.8 5.28C7.15 41.02 14.82 46.5 24 46.5z"
    />
    <path fill="none" d="M1.5 1.5h45v45h-45z" />
  </svg>
);

const SpinnerIcon = () => (
  <svg
    className="h-5 w-5 animate-spin text-white"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
  >
    <circle
      className="opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
    />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
    />
  </svg>
);

/* --- Helper Functions --- */

/**
 * Store authentication data in localStorage/sessionStorage
 * Format compatible with AdminLayout
 */
const storeAuthData = (token, user, rememberMe = false) => {
  const storage = rememberMe ? window.localStorage : window.sessionStorage;

  // Clear any existing auth data first
  clearAuthData();

  // Store token
  storage.setItem("authToken", token);

  // Store user data in format expected by AdminLayout
  const userData = {
    id: user._id || user.id,
    fullName: user.fullName || user.name || tr("ui.admin_user"),
    email: user.email,
    role: user.role || "admin",
    avatar: user.avatar || null,
    phone: user.phone || null,
    isEmailVerified: user.isEmailVerified || false,
    lastLoginAt: user.lastLoginAt || new Date().toISOString(),
  };

  storage.setItem("user", JSON.stringify(userData));

  // Also store in alternative key for backwards compatibility
  storage.setItem("authUser", JSON.stringify(userData));
};

/**
 * Clear all auth data from storage
 */
const clearAuthData = () => {
  // Clear from localStorage
  window.localStorage.removeItem("authToken");
  window.localStorage.removeItem("user");
  window.localStorage.removeItem("authUser");
  window.localStorage.removeItem("userData");

  // Clear from sessionStorage
  window.sessionStorage.removeItem("authToken");
  window.sessionStorage.removeItem("user");
  window.sessionStorage.removeItem("authUser");
  window.sessionStorage.removeItem("userData");
};

/**
 * Check if user is already logged in
 */
const isAuthenticated = () => {
  return !!(
    window.localStorage.getItem("authToken") ||
    window.sessionStorage.getItem("authToken")
  );
};

/* --- Main Component --- */

const LoginPage = () => {
  const [showPassword, setShowPassword] = React.useState(false);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [rememberMe, setRememberMe] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [googleLoading, setGoogleLoading] = React.useState(false);

  const [fieldErrors, setFieldErrors] = React.useState({
    email: "",
    password: "",
  });
  const [formError, setFormError] = React.useState("");

  const navigate = useNavigate();
  const { t } = useTranslation();

  // Redirect if already authenticated
  React.useEffect(() => {
    if (isAuthenticated()) {
      navigate("/dashboard", { replace: true });
    }
  }, [navigate]);

  /* --- Validation --- */

  const validateEmail = (value) => {
    if (!value) return t('auth.login.email_required');
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) return t('auth.login.email_invalid');
    return "";
  };

  const validatePassword = (value) => {
    if (!value) return t('auth.login.password_required');
    if (value.length < 8)
      return t('auth.login.password_min_length');
    return "";
  };

  const validateForm = () => {
    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);

    const nextErrors = { email: emailError, password: passwordError };
    setFieldErrors(nextErrors);

    const hasError = emailError || passwordError;
    return !hasError;
  };

  /* --- Email/Password Login --- */

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    const isValid = validateForm();
    if (!isValid) return;

    try {
      setLoading(true);

      const data = await apiPost("/api/auth/login", { email, password }, { auth: false });

      // Check if user is admin
      if (!["admin", "sub-admin"].includes(data.user?.role)) {
        setFormError(t('auth.login.access_denied'));
        return;
      }

      // Store auth data using helper function
      storeAuthData(data.token, data.user, rememberMe);

      // Navigate to dashboard
      navigate("/dashboard", { replace: true });
    } catch (err) {
      console.error("Login error:", err);
      if (err instanceof ApiError) {
        setFormError(err.message || t('auth.login.error'));
        return;
      }
      setFormError(t('auth.login.connection_error'));
    } finally {
      setLoading(false);
    }
  };

  /* --- Google Login --- */

  const handleGoogleSuccess = async (tokenResponse) => {
    try {
      setGoogleLoading(true);
      setFormError("");

      // Get user info from Google
      const userInfoRes = await fetch(
        "https://www.googleapis.com/oauth2/v3/userinfo",
        {
          headers: {
            Authorization: `Bearer ${tokenResponse.access_token}`,
          },
        }
      );

      if (!userInfoRes.ok) {
        throw new Error("Failed to get Google user info");
      }

      const googleUser = await userInfoRes.json();

      // Send to your backend for authentication/registration
      const data = await apiPost(
        "/api/auth/google",
        {
          googleId: googleUser.sub,
          email: googleUser.email,
          fullName: googleUser.name,
          avatar: googleUser.picture,
          isEmailVerified: googleUser.email_verified,
        },
        { auth: false }
      );

      // Check if user is admin or sub-admin
      if (!["admin", "sub-admin"].includes(data.user?.role)) {
        setFormError(t('auth.login.access_denied'));
        return;
      }

      // Store auth data
      storeAuthData(data.token, data.user, rememberMe);

      // Navigate to dashboard
      navigate("/dashboard", { replace: true });
    } catch (err) {
      console.error("Google login error:", err);
      if (err instanceof ApiError) {
        setFormError(err.message || t('auth.login.error'));
        return;
      }
      setFormError("Google login failed. Please try again.");
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleGoogleError = () => {
    setFormError("Google login was cancelled or failed. Please try again.");
  };

  // Google login hook
  const googleLogin = useGoogleLogin({
    onSuccess: handleGoogleSuccess,
    onError: handleGoogleError,
    flow: "implicit",
  });

  /* --- Blur Handlers --- */

  const handleEmailBlur = () => {
    setFieldErrors((prev) => ({
      ...prev,
      email: validateEmail(email),
    }));
  };

  const handlePasswordBlur = () => {
    setFieldErrors((prev) => ({
      ...prev,
      password: validatePassword(password),
    }));
  };

  /* --- Render --- */

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Background image */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${loginBackground})` }}
      />
      {/* Dark emerald overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#0D1210]/85 via-[#0D1210]/55 to-[#0D1210]/25" />

      {/* Content */}
      <div className="relative z-10 flex min-h-screen items-center">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-center gap-12 px-6 py-10 lg:flex-row lg:justify-between lg:px-16 lg:py-0">
          {/* LEFT: hero text */}
          <div className="max-w-xl text-white text-center lg:text-left">
            <div className="mb-8 flex items-center justify-center lg:justify-start">
              <img
                width="auto"
                src={logo}
                alt={tr("ui.logo_alt")}
                className="h-24 w-auto object-contain drop-shadow-[0_4px_18px_rgba(14,122,67,0.35)]"
              />
            </div>

            <p className="text-3xl font-medium leading-tight">
              {tr("ui.login_welcome")}
            </p>
            <h1 className="mt-2 text-4xl font-extrabold leading-tight sm:text-5xl">
              {tr("ui.login_saas")}
            </h1>
            <p className="mt-2 text-2xl font-medium leading-tight sm:text-3xl">
              {tr("ui.login_admin_panel")}
            </p>
          </div>

          {/* RIGHT: card */}
          <div className="w-full max-w-md">
            <div className="rounded-[40px] bg-white px-6 py-8 shadow-[0_30px_80px_rgba(15,23,42,0.45)] sm:px-10 sm:py-10">
              <h2 className="mb-6 text-2xl font-semibold text-gray-900">
                {t('auth.login.heading')}
              </h2>

              {/* Top form error */}
              {formError && (
                <div className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                  {formError}
                </div>
              )}

              <form className="space-y-6" onSubmit={handleSubmit}>
                {/* Email */}
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-900">
                    {t('auth.login.email_label')}
                  </label>
                  <div
                    className={`group flex items-center rounded-2xl border px-4 py-2.5 text-sm bg-white focus-within:ring-1 ${
                      fieldErrors.email
                        ? "border-red-400 focus-within:border-red-500 focus-within:ring-red-500"
                        : "border-gray-200 focus-within:border-[#0E7A43] focus-within:ring-[#0E7A43]"
                    }`}
                  >
                    <span aria-hidden="true" className={`me-3 flex h-5 w-5 shrink-0 items-center justify-center transition-colors ${fieldErrors.email ? "text-red-500" : "text-gray-400 group-focus-within:text-[#0E7A43]"}`}>
                      <EmailIcon />
                    </span>
                    <input
                      type="email"
                      placeholder={t('auth.login.email_placeholder')}
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setFieldErrors((prev) => ({ ...prev, email: "" }));
                      }}
                      onBlur={handleEmailBlur}
                      aria-invalid={!!fieldErrors.email}
                      disabled={loading || googleLoading}
                      className="w-full border-none bg-transparent text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-0 disabled:opacity-50"
                    />
                  </div>
                  {fieldErrors.email && (
                    <p className="mt-1 text-xs text-red-600">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                {/* Password */}
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-900">
                    {t('auth.login.password_label')}
                  </label>
                  <div
                    className={`group flex items-center rounded-2xl border px-4 py-2.5 text-sm bg-white focus-within:ring-1 ${
                      fieldErrors.password
                        ? "border-red-400 focus-within:border-red-500 focus-within:ring-red-500"
                        : "border-gray-200 focus-within:border-[#0E7A43] focus-within:ring-[#0E7A43]"
                    }`}
                  >
                    <span aria-hidden="true" className={`me-3 flex h-5 w-5 shrink-0 items-center justify-center transition-colors ${fieldErrors.password ? "text-red-500" : "text-gray-400 group-focus-within:text-[#0E7A43]"}`}>
                      <LockIcon />
                    </span>
                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder={t('auth.login.password_placeholder')}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setFieldErrors((prev) => ({ ...prev, password: "" }));
                      }}
                      onBlur={handlePasswordBlur}
                      aria-invalid={!!fieldErrors.password}
                      disabled={loading || googleLoading}
                      className="flex-1 border-none bg-transparent text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-0 disabled:opacity-50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? tr("ui.hide_password") : tr("ui.show_password")}
                      disabled={loading || googleLoading}
                      className="ms-3 flex h-5 w-5 items-center justify-center text-gray-400 disabled:opacity-50"
                    >
                      {showPassword ? <EyeIcon /> : <EyeOffIcon />}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <p className="mt-1 text-xs text-red-600">
                      {fieldErrors.password}
                    </p>
                  )}
                </div>

                {/* Forgot + remember */}
                <div className="flex flex-col gap-3 pt-1 text-xs sm:flex-row sm:items-center sm:justify-between">
                  <Link
                    to="/forgot-password"
                    className="text-[13px] font-medium text-[#0E7A43] hover:underline"
                  >
                    {t('auth.login.forgot_password')}
                  </Link>
                  <div className="flex items-center justify-between space-x-3 sm:justify-end">
                    <span className="text-[13px] text-gray-600">
                      {tr("ui.remember_me")}
                    </span>
                    <label className="relative inline-flex cursor-pointer items-center">
                      <input
                        type="checkbox"
                        className="peer sr-only"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        disabled={loading || googleLoading}
                      />
                      <div className="h-[18px] w-9 rounded-full bg-gray-300 transition-colors peer-checked:bg-[#0E7A43]" />
                      <div className="absolute left-[2px] top-[2px] h-4 w-4 rounded-full bg-white shadow peer-checked:translate-x-[14px] peer-checked:shadow-lg transition-transform" />
                    </label>
                  </div>
                </div>

                {/* Log in button */}
                <button
                  type="submit"
                  disabled={loading || googleLoading}
                  className={`mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-white shadow-sm transition-colors ${
                    loading || googleLoading
                      ? "cursor-not-allowed bg-[#0A5E33]/70"
                      : "bg-[#0E7A43] hover:bg-[#0A5E33]"
                  }`}
                >
                  {loading ? (
                    <>
                      <SpinnerIcon />
                      <span>{tr("ui.signing_in")}</span>
                    </>
                  ) : (
                    t('auth.login.button')
                  )}
                </button>

                {/* Divider */}
                {/* <div className="flex items-center space-x-4 pt-4 text-sm text-gray-400">
                  <div className="h-px flex-1 bg-gray-200" />
                  <span className="text-xs">Or</span>
                  <div className="h-px flex-1 bg-gray-200" />
                </div> */}

                {/* Google button */}
                {/* <button
                  type="button"
                  onClick={() => googleLogin()}
                  disabled={loading || googleLoading}
                  className={`flex w-full items-center justify-center space-x-3 rounded-xl py-3 text-sm font-medium transition-colors ${
                    loading || googleLoading
                      ? "cursor-not-allowed bg-gray-100 text-gray-400"
                      : "bg-[#EAF6EF] text-gray-700 hover:bg-[#D5ECDE]"
                  }`}
                >
                  {googleLoading ? (
                    <>
                      <svg
                        className="h-5 w-5 animate-spin text-gray-500"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                      <span>{tr("ui.connecting")}</span>
                    </>
                  ) : (
                    <>
                      <GoogleIcon />
                      <span>{tr("ui.login_google")}</span>
                    </>
                  )}
                </button> */}
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;