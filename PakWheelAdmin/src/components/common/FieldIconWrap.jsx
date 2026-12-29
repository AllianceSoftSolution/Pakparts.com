import React from "react";

/**
 * Adds a leading icon to a form control without touching its logic.
 * Wrap ONLY the control (not its label / error text) and give the control
 * `ps-10` so text clears the icon. Uses logical `start-3`, so in RTL (Arabic)
 * the icon sits on the right. Gray by default, indigo while the control has
 * focus, red when `error` is set. `multiline` top-aligns the icon (textareas).
 */
const FieldIconWrap = ({ icon, error = false, multiline = false, className = "", children }) => {
  if (!icon) return children;
  return (
    <div className={`group relative ${className}`}>
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute start-3 z-[1] flex transition-colors [&>svg]:h-4 [&>svg]:w-4 ${
          multiline ? "top-3" : "inset-y-0 items-center"
        } ${error ? "text-red-500" : "text-gray-400 group-focus-within:text-[#0E7A43]"}`}
      >
        {icon}
      </span>
      {children}
    </div>
  );
};

export default FieldIconWrap;
