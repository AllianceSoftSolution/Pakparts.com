// Admin "My Profile": view/edit name, phone, avatar (PATCH /api/users/me,
// multipart "avatar") and change password (PATCH /api/users/me/password).
import React, { useEffect, useMemo, useRef, useState } from "react";
import { tr } from "@/i18n/tr";
import { useForm } from "react-hook-form";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { SectionCard, FriendlyDate, SkeletonBlock } from "@/components/shops/ui/ModalKit";
import FieldIconWrap from "@/components/common/FieldIconWrap";
import { UserFieldIcon, MailFieldIcon, PhoneFieldIcon, LockFieldIcon, KeyFieldIcon, ShieldFieldIcon } from "@/components/common/FieldIcons";
import LogoDropzone from "@/components/common/LogoDropzone";
import { CatalogToast } from "@/components/common/CatalogKit";
import { BLACK_BTN } from "@/components/common/catalogStyles";
import { apiGet, apiPatch } from "@/services/api";
import { saveStoredUser, getStoredUser } from "@/components/common/authUser";

const Ico = ({ children }) => <span className="flex shrink-0 [&>svg]:h-4 [&>svg]:w-4">{children}</span>;
const Spinner = () => <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />;
const inputCls = (err) =>
  `w-full rounded-2xl border bg-white px-4 py-2.5 ps-10 text-sm focus:outline-none focus:ring-1 ${err ? "border-red-400 focus:border-red-500 focus:ring-red-500" : "border-gray-200 focus:border-[#0E7A43] focus:ring-[#0E7A43]"}`;

const Field = ({ id, label, required, error, children, hint }) => (
  <div>
    <label htmlFor={id} className="mb-1 block text-sm font-medium text-gray-900">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    {children}
    {error ? <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-red-600">{error}</p> : hint ? <p className="mt-1 text-xs text-gray-500">{hint}</p> : null}
  </div>
);

const EyeToggle = ({ shown, onClick, label }) => (
  <button type="button" onClick={onClick} aria-label={label} aria-pressed={shown}
    className="absolute end-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700">
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
      {shown ? <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></> : <><path d="M17.94 17.94A10.07 10.07 0 0 1 12 19c-6.5 0-10-7-10-7a18.5 18.5 0 0 1 5.06-5.94M9.9 4.24A9.1 9.1 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19M1 1l22 22" /><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" /></>}
    </svg>
  </button>
);

const roleLabel = (role, t) => (["admin", "superadmin", "super_admin"].includes(String(role || "").toLowerCase()) ? t("profile.role_admin") : role || "-");

const ProfilePage = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const pwRef = useRef(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [avatarFile, setAvatarFile] = useState(null);
  const [show, setShow] = useState({ current: false, next: false, confirm: false });
  const [toast, setToast] = useState({ open: false, type: "success", message: "" });
  const showToast = (message, type = "success") => {
    setToast({ open: true, type, message });
    setTimeout(() => setToast((x) => ({ ...x, open: false })), 3000);
  };

  const pf = useForm({ defaultValues: { fullName: "", phone: "" } });
  const pw = useForm({ defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" } });

  useEffect(() => {
    let cancelled = false;
    apiGet("/api/users/me")
      .then((d) => {
        if (cancelled) return;
        const u = d?.data || d?.user || d;
        setProfile(u);
        pf.reset({ fullName: u?.fullName || "", phone: u?.phone || "" });
      })
      .catch((e) => {
        if (cancelled) return;
        setLoadError(e.message || t("profile.load_error"));
        const u = getStoredUser();
        if (u) { setProfile(u); pf.reset({ fullName: u.fullName || "", phone: u.phone || "" }); }
      })
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (location.hash === "#password" && !loading) {
      pwRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      pwRef.current?.querySelector("input")?.focus({ preventScroll: true });
    }
  }, [location.hash, loading]);

  const avatarPreview = useMemo(() => (avatarFile ? URL.createObjectURL(avatarFile) : ""), [avatarFile]);
  useEffect(() => () => { if (avatarPreview) URL.revokeObjectURL(avatarPreview); }, [avatarPreview]);

  const saveProfile = async (values) => {
    try {
      const fd = new FormData();
      fd.append("fullName", values.fullName.trim());
      if (values.phone?.trim() || profile?.phone) fd.append("phone", values.phone.trim());
      if (avatarFile) fd.append("avatar", avatarFile);
      const d = await apiPatch("/api/users/me", fd);
      const u = d?.data || { ...profile, fullName: values.fullName.trim(), phone: values.phone.trim() };
      setProfile(u);
      setAvatarFile(null);
      saveStoredUser({ fullName: u.fullName, phone: u.phone, avatar: u.avatar });
      showToast(t("profile.saved"));
    } catch (e) {
      const first = e?.data?.errors?.[0];
      showToast((typeof first === "string" ? first : first?.message) || e.message || t("profile.save_error"), "error");
    }
  };

  const changePassword = async (values) => {
    try {
      await apiPatch("/api/users/me/password", { currentPassword: values.currentPassword, newPassword: values.newPassword });
      pw.reset();
      showToast(t("profile.password_changed"));
    } catch (e) {
      if (/current password/i.test(e.message || "")) pw.setError("currentPassword", { message: t("profile.err_current_wrong") });
      else showToast(e.message || t("profile.password_error"), "error");
    }
  };

  const pe = pf.formState.errors;
  const we = pw.formState.errors;
  const avatarUrl = avatarPreview || profile?.avatar || "";
  const initials = String(profile?.fullName || "A").trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="mx-auto max-w-5xl">
      {/* Hero */}
      <section className="overflow-hidden rounded-3xl border border-gray-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        <div className="h-24 bg-gradient-to-br from-[#0D1210] via-[#18241D] to-[#0E7A43] sm:h-28" />
        <div className="flex flex-col gap-3 px-4 pb-5 sm:flex-row sm:items-end sm:gap-5 sm:px-6">
          <div className="-mt-10 h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-4 border-white bg-[#0E7A43] shadow-md sm:h-24 sm:w-24">
            {avatarUrl ? <img src={avatarUrl} alt="" className="h-full w-full object-cover" /> : <span className="flex h-full w-full items-center justify-center text-2xl font-bold text-white">{initials}</span>}
          </div>
          <div className="min-w-0 flex-1">
            {loading ? <SkeletonBlock className="h-6 w-40" /> : <h1 className="truncate text-xl font-bold tracking-tight text-gray-900">{profile?.fullName || tr("ui.admin")}</h1>}
            <p className="truncate text-sm text-gray-500">{profile?.email}</p>
          </div>
          <span className="self-start rounded-full bg-[#EAF6EF] px-3 py-1 text-xs font-semibold text-[#0E7A43] sm:self-auto">{roleLabel(profile?.role, t)}</span>
        </div>
      </section>

      {loadError && <div className="mt-4 rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800" role="alert">{loadError}</div>}

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        {/* Profile */}
        <SectionCard icon={<Ico><UserFieldIcon /></Ico>} title={t("profile.details_title")}>
          <form noValidate onSubmit={pf.handleSubmit(saveProfile)} className="space-y-4">
            <Field id="pf-name" label={t("profile.full_name")} required error={pe.fullName?.message}>
              <FieldIconWrap icon={<UserFieldIcon />} error={!!pe.fullName}>
                <input id="pf-name" type="text" maxLength={50} aria-invalid={!!pe.fullName} className={inputCls(pe.fullName)}
                  {...pf.register("fullName", {
                    validate: (v) => (v.trim().length < 2 ? t("profile.err_name_min") : v.trim().length > 50 ? t("profile.err_name_max") : true),
                  })} />
              </FieldIconWrap>
            </Field>
            <Field id="pf-email" label={t("profile.email")} hint={t("profile.email_hint")}>
              <FieldIconWrap icon={<MailFieldIcon />}>
                <input id="pf-email" type="email" value={profile?.email || ""} readOnly disabled className={`${inputCls(false)} cursor-not-allowed bg-gray-50 text-gray-500`} />
              </FieldIconWrap>
            </Field>
            <Field id="pf-phone" label={t("profile.phone")} error={pe.phone?.message}>
              <FieldIconWrap icon={<PhoneFieldIcon />} error={!!pe.phone}>
                <input id="pf-phone" type="tel" dir="ltr" aria-invalid={!!pe.phone} className={`${inputCls(pe.phone)} rtl:text-end`}
                  {...pf.register("phone", { validate: (v) => (!v.trim() || /^\+?[0-9\s-]{7,20}$/.test(v.trim()) ? true : t("profile.err_phone")) })} />
              </FieldIconWrap>
            </Field>
            <LogoDropzone id="pf-avatar" label={t("profile.avatar")} variant="image" compact
              file={avatarFile} previewUrl={avatarPreview || profile?.avatar || ""}
              onSelect={setAvatarFile} onRemove={avatarFile ? () => setAvatarFile(null) : undefined}
              uploading={pf.formState.isSubmitting && !!avatarFile} disabled={pf.formState.isSubmitting} />
            <div className="flex justify-end border-t border-gray-100 pt-4">
              <button type="submit" disabled={pf.formState.isSubmitting || loading} aria-busy={pf.formState.isSubmitting} className={`${BLACK_BTN} w-full disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto`}>
                {pf.formState.isSubmitting && <Spinner />}{pf.formState.isSubmitting ? t("common.saving") : t("common.save_changes")}
              </button>
            </div>
          </form>
        </SectionCard>

        <div className="space-y-5">
          {/* Password */}
          <div ref={pwRef} id="password" className="scroll-mt-24">
            <SectionCard icon={<Ico><KeyFieldIcon /></Ico>} title={t("header.change_password")}>
              <form noValidate onSubmit={pw.handleSubmit(changePassword)} className="space-y-4">
                {[
                  ["currentPassword", "current", t("profile.current_password"), { required: t("profile.err_current_required") }],
                  ["newPassword", "next", t("profile.new_password"), {
                    required: t("profile.err_new_required"),
                    minLength: { value: 6, message: t("profile.err_new_min") },
                    validate: (v, all) => (v === all.currentPassword ? t("profile.err_new_same") : true),
                  }],
                  ["confirmPassword", "confirm", t("profile.confirm_password"), {
                    required: t("profile.err_confirm_required"),
                    validate: (v, all) => (v === all.newPassword ? true : t("profile.err_confirm_match")),
                  }],
                ].map(([name, key, label, rules]) => (
                  <Field key={name} id={`pw-${key}`} label={label} required error={we[name]?.message}
                    hint={name === "newPassword" ? t("profile.new_hint") : undefined}>
                    <div className="relative">
                      <FieldIconWrap icon={<LockFieldIcon />} error={!!we[name]}>
                        <input id={`pw-${key}`} type={show[key] ? "text" : "password"} autoComplete={name === "currentPassword" ? "current-password" : "new-password"}
                          aria-invalid={!!we[name]} className={`${inputCls(we[name])} pe-11`} {...pw.register(name, rules)} />
                      </FieldIconWrap>
                      <EyeToggle shown={show[key]} onClick={() => setShow((s) => ({ ...s, [key]: !s[key] }))} label={show[key] ? t("profile.hide_password") : t("profile.show_password")} />
                    </div>
                  </Field>
                ))}
                <div className="flex justify-end border-t border-gray-100 pt-4">
                  <button type="submit" disabled={pw.formState.isSubmitting} aria-busy={pw.formState.isSubmitting} className={`${BLACK_BTN} w-full disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto`}>
                    {pw.formState.isSubmitting ? <Spinner /> : <Ico><KeyFieldIcon /></Ico>}{pw.formState.isSubmitting ? t("common.saving") : t("profile.update_password")}
                  </button>
                </div>
              </form>
            </SectionCard>
          </div>

          {/* Account */}
          <SectionCard icon={<Ico><ShieldFieldIcon /></Ico>} title={t("profile.account_title")}>
            <dl className="grid gap-4 sm:grid-cols-2">
              <div><dt className="text-xs font-medium text-gray-500">{t("profile.role")}</dt><dd className="mt-1 text-sm font-semibold text-gray-900">{roleLabel(profile?.role, t)}</dd></div>
              <div><dt className="text-xs font-medium text-gray-500">{t("common.status")}</dt><dd className="mt-1 text-sm font-semibold text-gray-900">{profile?.status || "-"}</dd></div>
              <div><dt className="text-xs font-medium text-gray-500">{t("profile.member_since")}</dt><dd className="mt-1"><FriendlyDate value={profile?.createdAt} /></dd></div>
              <div><dt className="text-xs font-medium text-gray-500">{t("catalog.updated_at")}</dt><dd className="mt-1"><FriendlyDate value={profile?.updatedAt} /></dd></div>
            </dl>
          </SectionCard>
        </div>
      </div>

      <CatalogToast toast={toast} onClose={() => setToast((x) => ({ ...x, open: false }))} />
    </div>
  );
};

export default ProfilePage;
