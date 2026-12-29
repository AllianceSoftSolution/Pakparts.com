// Translate outside React hooks scope (helpers, toasts, defaults, hooks).
// Components re-render on language change via the layout's useTranslation.
import i18n from "@/i18n";

export const tr = (key, options) => i18n.t(key, options);
