// Read / update the signed-in admin stored at login (authUser in local or
// session storage; older keys kept as fallback). Fires "auth-user-updated".
const KEYS = ["authUser", "user", "userData"];

export const getStoredUser = () => {
  for (const store of [window.localStorage, window.sessionStorage]) {
    for (const k of KEYS) {
      try {
        const v = store.getItem(k);
        if (v) return JSON.parse(v);
      } catch { /* ignore */ }
    }
  }
  return null;
};

export const saveStoredUser = (patch) => {
  const next = { ...(getStoredUser() || {}), ...patch };
  const store = window.sessionStorage.getItem("authUser") && !window.localStorage.getItem("authUser") ? window.sessionStorage : window.localStorage;
  store.setItem("authUser", JSON.stringify(next));
  if (window.localStorage.getItem("user")) window.localStorage.setItem("user", JSON.stringify(next));
  window.dispatchEvent(new Event("auth-user-updated"));
  return next;
};

export const AUTH_USER_EVENT = "auth-user-updated";
