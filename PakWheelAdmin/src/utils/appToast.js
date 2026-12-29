// App-wide toast: appToast("message", "error" | "success" | "info").
// Rendered by <GlobalToast /> in the admin layout.
export const APP_TOAST_EVENT = "app-toast";
export const appToast = (message, type = "info") =>
  window.dispatchEvent(new CustomEvent(APP_TOAST_EVENT, { detail: { message, type } }));
