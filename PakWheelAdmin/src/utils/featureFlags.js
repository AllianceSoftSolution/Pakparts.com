// Simple feature flags. Flip to true (or set VITE_FEATURE_PLATFORM_SETTINGS=true)
// to re-enable a hidden section; its code and backend are left untouched.
export const FEATURES = {
  platformSettings: import.meta.env.VITE_FEATURE_PLATFORM_SETTINGS === "true" || false,
};
