// Two-option status control (radio cards). Works with react-hook-form via
// `registerProps` (register("status")) so values / payload are unchanged.
import React from "react";

const StatusToggle = ({ name = "status", label, registerProps, options, disabled = false, compact = false }) => (
  <fieldset disabled={disabled}>
    {label && <legend className={`mb-2 block font-medium ${compact ? "text-xs text-gray-700" : "text-sm text-gray-900"}`}>{label}</legend>}
    <div className={`grid ${compact ? "grid-cols-2 gap-2" : "gap-3 sm:grid-cols-2"}`}>
      {options.map((opt) => {
        const active = opt.tone === "success";
        return (
          <label key={opt.value} className="group relative block cursor-pointer">
            <input type="radio" value={opt.value} name={name} {...registerProps} className="peer sr-only" />
            <span
              className={`flex h-full items-start gap-3 rounded-2xl border bg-white ${compact ? "p-2.5 pe-8" : "p-3.5"} transition peer-focus-visible:ring-4 peer-focus-visible:ring-[#0E7A43]/20 border-gray-200 hover:border-gray-300 ${
                active
                  ? "peer-checked:border-emerald-500 peer-checked:bg-emerald-50/60 peer-checked:shadow-[0_0_0_1px_rgba(16,185,129,0.4)]"
                  : "peer-checked:border-gray-400 peer-checked:bg-gray-50 peer-checked:shadow-[0_0_0_1px_rgba(107,114,128,0.35)]"
              }`}
            >
              <span
                aria-hidden="true"
                className={`mt-0.5 flex h-5 w-9 shrink-0 items-center rounded-full bg-gray-200 p-0.5 transition ${active ? "group-has-[:checked]:bg-emerald-500" : "group-has-[:checked]:bg-gray-500"}`}
              >
                <span className="h-4 w-4 rounded-full bg-white shadow transition-transform group-has-[:checked]:translate-x-4 rtl:group-has-[:checked]:-translate-x-4" />
              </span>
              <span className="min-w-0">
                <span className={`block text-sm font-semibold ${active ? "text-emerald-700" : "text-gray-700"}`}>{opt.label}</span>
                {opt.description && <span className="mt-0.5 block text-xs text-gray-500">{opt.description}</span>}
              </span>
            </span>
            {/* checked tick */}
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute end-3 top-3 hidden h-5 w-5 items-center justify-center rounded-full text-white peer-checked:flex ${active ? "bg-emerald-500" : "bg-gray-500"}`}
            >
              <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3}><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </span>
          </label>
        );
      })}
    </div>
  </fieldset>
);

export default StatusToggle;
