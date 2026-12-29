import React, { useState, useRef, useEffect, useLayoutEffect, useCallback, useId } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

/**
 * SearchableSelect — A custom dropdown with built-in search.
 *
 * The menu is rendered in a portal (position: fixed) anchored to the trigger,
 * so it never stretches or scrolls the surrounding layout / modal body. It
 * flips upward when there is not enough room below and follows the trigger
 * when any ancestor scrolls or the window resizes.
 *
 * Props:
 *  - options       : [{ value, label }]
 *  - value         : string | string[]  (selected value(s))
 *  - onChange      : (newValue) => void
 *  - multiple      : boolean (default false)
 *  - placeholder   : string  (e.g. "Select a brand")
 *  - searchPlaceholder : string (e.g. "Search brands...")
 *  - error         : boolean (red border)
 *  - disabled      : boolean
 *  - className     : string  (extra wrapper classes)
 *  - id            : string  (id of the trigger button, for labels / focusing)
 *  - ariaLabel / ariaDescribedBy : accessibility hooks
 *  - icon          : optional leading icon node (gray, indigo on focus, red on error)
 *  - searchable    : show the search box (default true)
 *  - variant       : "default" | "filter" (compact toolbar style, highlighted when a value is set)
 */
const MENU_GAP = 4;
const VIEWPORT_MARGIN = 8;
const PREFERRED_MAX_HEIGHT = 320;
const MIN_COMFORT_HEIGHT = 200;
const MENU_Z_INDEX = 1000; // above modals (z-[60] / z-[70]) and toasts (z-[80])

const SearchableSelect = ({
  options = [],
  value,
  onChange,
  multiple = false,
  placeholder = "Select...",
  searchPlaceholder = "Search...",
  error = false,
  disabled = false,
  className = "",
  id,
  ariaLabel,
  ariaDescribedBy,
  icon = null,
  searchable = true,
  variant = "default",
}) => {
  const { t } = useTranslation();
  const autoId = useId();
  const triggerId = id || `ss-${autoId}`;
  const listId = `${triggerId}-list`;
  const [openState, setOpen] = useState(false);
  // a disabled control never shows its menu
  const open = openState && !disabled;
  const [search, setSearch] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const [position, setPosition] = useState(null);
  const wrapperRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const searchRef = useRef(null);
  const listRef = useRef(null);

  // Normalise value to array for uniform handling
  const selectedArr = multiple
    ? Array.isArray(value) ? value : []
    : value || (value === "" && options.some((o) => o.value === "")) ? [value] : [];

  const filtered = options.filter((o) =>
    String(o.label ?? "").toLowerCase().includes(search.toLowerCase())
  );

  const close = (focusTrigger = false) => {
    setOpen(false);
    setSearch("");
    setActiveIndex(-1);
    if (focusTrigger) triggerRef.current?.focus();
  };

  // Position the menu next to the trigger (flip upward when needed)
  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const spaceBelow = vh - rect.bottom - MENU_GAP - VIEWPORT_MARGIN;
    const spaceAbove = rect.top - MENU_GAP - VIEWPORT_MARGIN;
    const placeAbove = spaceBelow < MIN_COMFORT_HEIGHT && spaceAbove > spaceBelow;
    const maxHeight = Math.max(120, Math.min(PREFERRED_MAX_HEIGHT, placeAbove ? spaceAbove : spaceBelow));
    const width = Math.min(rect.width, vw - VIEWPORT_MARGIN * 2);
    const left = Math.min(Math.max(rect.left, VIEWPORT_MARGIN), vw - width - VIEWPORT_MARGIN);
    setPosition({
      left,
      width,
      maxHeight,
      placeAbove,
      top: placeAbove ? undefined : rect.bottom + MENU_GAP,
      bottom: placeAbove ? vh - rect.top + MENU_GAP : undefined,
      // trigger scrolled out of view (e.g. inside a scrolling modal body)
      hidden: rect.bottom < 0 || rect.top > vh,
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return undefined;
    updatePosition();
    // capture: also catches scrolling of any ancestor (modal bodies, tables)
    const onScroll = (e) => {
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) return;
      updatePosition();
    };
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", updatePosition);
    let observer;
    if (typeof ResizeObserver !== "undefined" && triggerRef.current) {
      observer = new ResizeObserver(updatePosition);
      observer.observe(triggerRef.current);
    }
    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", updatePosition);
      observer?.disconnect();
    };
  }, [open, updatePosition]);

  // Close on outside click (trigger and portal menu count as inside)
  useEffect(() => {
    if (!open) return undefined;
    const handler = (e) => {
      if (wrapperRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return;
      setOpen(false);
      setSearch("");
      setActiveIndex(-1);
    };
    document.addEventListener("mousedown", handler);
    document.addEventListener("touchstart", handler);
    return () => {
      document.removeEventListener("mousedown", handler);
      document.removeEventListener("touchstart", handler);
    };
  }, [open]);

  // Focus search when opened
  useEffect(() => {
    if (!open) return;
    if (searchRef.current) searchRef.current.focus({ preventScroll: true });
    else menuRef.current?.focus({ preventScroll: true });
  }, [open]);

  // Keep the active option scrolled into view
  useEffect(() => {
    if (!open || activeIndex < 0) return;
    listRef.current
      ?.querySelector(`[data-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, open]);

  const toggle = (val) => {
    if (multiple) {
      const next = selectedArr.includes(val)
        ? selectedArr.filter((v) => v !== val)
        : [...selectedArr, val];
      onChange(next);
    } else {
      onChange(val);
      close(true);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      if (open) {
        // don't let the modal's Escape handler close the whole dialog
        e.preventDefault();
        e.stopPropagation();
        e.nativeEvent?.stopImmediatePropagation?.();
        close(true);
      }
      return;
    }
    if (e.key === "Tab") {
      if (open) close(false);
      return;
    }
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key) && !disabled) {
        e.preventDefault();
        setOpen(true);
        setActiveIndex(0);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(filtered.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === "Home") {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActiveIndex(filtered.length - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const opt = filtered[activeIndex];
      if (opt) toggle(opt.value);
    }
  };

  // Escape must win over the modal's window-level keydown listener
  useEffect(() => {
    if (!open) return undefined;
    const onWindowKey = (e) => {
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        setOpen(false);
        setSearch("");
        setActiveIndex(-1);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onWindowKey, true);
    return () => window.removeEventListener("keydown", onWindowKey, true);
  }, [open]);

  // Display text
  const displayText = () => {
    if (!selectedArr.length) return placeholder;
    if (!multiple) {
      const opt = options.find((o) => o.value === selectedArr[0]);
      return opt ? opt.label : placeholder;
    }
    const labels = selectedArr
      .map((val) => options.find((o) => o.value === val)?.label)
      .filter(Boolean);
    if (!labels.length) return placeholder;
    const joined = labels.join(", ");
    if (joined.length <= 48) return joined;
    if (labels.length <= 3) return `${joined.slice(0, 45)}…`;
    return `${labels.slice(0, 3).join(", ")} +${labels.length - 3}`;
  };

  const isFilter = variant === "filter";
  // filter variant: highlighted when a non-empty value is selected
  const filterActive = isFilter && !multiple && Boolean(value);
  const borderClasses = error
    ? "border-red-400 focus:border-red-500 focus:ring-red-500"
    : isFilter
      ? filterActive
        ? "border-[#B7E1C8] bg-[#EAF6EF] text-[#0E7A43] focus:border-[#0E7A43] focus:ring-[#0E7A43]/10"
        : "border-gray-200 bg-white hover:border-[#B7E1C8] focus:border-[#0E7A43] focus:ring-[#0E7A43]/10"
      : "border-gray-200 focus:border-[#0E7A43] focus:ring-[#0E7A43]";
  const shapeClasses = isFilter
    ? `h-11 min-w-[11rem] rounded-xl pe-3 text-sm font-medium shadow-sm focus:ring-4 ${icon ? "ps-9" : "ps-4"}`
    : `rounded-2xl pe-4 py-2.5 text-sm bg-white focus:ring-1 ${icon ? "ps-10" : "ps-4"}`;
  const iconColor = error
    ? "text-red-500"
    : filterActive
      ? "text-[#0E7A43]"
      : "text-gray-400 group-focus:text-[#0E7A43]";

  const menu =
    open && position && !position.hidden
      ? createPortal(
          <div
            ref={menuRef}
            tabIndex={-1}
            onKeyDown={onKeyDown}
            className="flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-[0_12px_32px_-8px_rgba(16,24,40,0.25)]"
            style={{
              position: "fixed",
              left: position.left,
              width: position.width,
              top: position.top,
              bottom: position.bottom,
              maxHeight: position.maxHeight,
              zIndex: MENU_Z_INDEX,
              colorScheme: "light",
            }}
          >
            {/* Search input */}
            {searchable && (
            <div className="shrink-0 border-b border-gray-100 bg-white px-3 py-2">
              <input
                ref={searchRef}
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setActiveIndex(0);
                }}
                placeholder={searchPlaceholder}
                aria-controls={listId}
                aria-activedescendant={activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#0E7A43] focus:ring-1 focus:ring-[#0E7A43]"
              />
            </div>
            )}

            {/* Options list */}
            <ul
              ref={listRef}
              id={listId}
              role="listbox"
              aria-multiselectable={multiple || undefined}
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-white py-1"
              style={{ scrollbarColor: "#C6D2CA transparent", scrollbarWidth: "thin" }}
            >
              {filtered.length === 0 ? (
                <li className="px-4 py-2 text-sm text-gray-400">{t("select.no_results")}</li>
              ) : (
                filtered.map((opt, index) => {
                  const isSelected = selectedArr.includes(opt.value);
                  const isActive = index === activeIndex;
                  return (
                    <li key={opt.value} role="option" id={`${listId}-${index}`} aria-selected={isSelected} data-index={index}>
                      <button
                        type="button"
                        tabIndex={-1}
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() => toggle(opt.value)}
                        className={`flex w-full items-center gap-2 px-4 py-2 text-start text-sm ${
                          isSelected ? "bg-[#EAF6EF] font-medium text-[#0E7A43]" : "text-gray-700"
                        } ${isActive ? "bg-gray-100" : "hover:bg-gray-50"}`}
                      >
                        {multiple && (
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                              isSelected
                                ? "border-[#0E7A43] bg-[#0E7A43] text-white"
                                : "border-gray-300 bg-white"
                            }`}
                          >
                            {isSelected && (
                              <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                              </svg>
                            )}
                          </span>
                        )}
                        <span className="min-w-0 flex-1 truncate">{opt.label}</span>
                      </button>
                    </li>
                  );
                })
              )}
            </ul>

            {/* Selected count for multiple */}
            {multiple && selectedArr.length > 0 && (
              <div className="flex shrink-0 items-center justify-between border-t border-gray-100 px-4 py-2">
                <span className="text-xs text-gray-500">{t("select.selected_count", { count: selectedArr.length })}</span>
                <button type="button" onClick={() => onChange([])} className="text-xs text-red-500 hover:underline">
                  {t("select.clear_all")}
                </button>
              </div>
            )}
          </div>,
          document.body
        )
      : null;

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      {/* Trigger */}
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-invalid={error || undefined}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        onClick={() => (open ? close(false) : !disabled && setOpen(true))}
        onKeyDown={onKeyDown}
        className={`group relative flex w-full items-center justify-between border focus:outline-none ${shapeClasses} ${borderClasses} ${
          disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
        }`}
      >
        {icon && (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 start-3 flex items-center transition-colors [&>svg]:h-4 [&>svg]:w-4 ${iconColor}`}
          >
            {icon}
          </span>
        )}
        <span
          className={`truncate ${
            isFilter ? (filterActive ? "text-[#0E7A43]" : "text-gray-700") : selectedArr.length ? "text-gray-900" : "text-gray-400"
          }`}
        >
          {displayText()}
        </span>
        <svg
          className={`ms-2 h-4 w-4 shrink-0 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {menu}
    </div>
  );
};

export default SearchableSelect;
