// src/pages/merchants/components/PhoneInput.jsx
import React, { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { COUNTRIES } from "@/utils/constants";
import FieldIconWrap from "@/components/common/FieldIconWrap";
import { PhoneFieldIcon } from "@/components/common/FieldIcons";

const PhoneInput = ({
  label,
  required = false,
  country,
  onCountryChange,
  phoneValue,
  onPhoneChange,
  error,
  placeholder = "Enter phone number",
  inputId,
  disabled = false,
}) => {
    const { t } = useTranslation();
  const maxLen = country?.maxLen || 15;
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [search, setSearch] = useState("");
  const wrapperRef = useRef(null);
  const searchRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setDropdownOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Auto-focus search when dropdown opens
  useEffect(() => {
    if (dropdownOpen && searchRef.current) {
      searchRef.current.focus();
    }
  }, [dropdownOpen]);

  const filtered = COUNTRIES.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.dialCode.includes(search) ||
      c.code.toLowerCase().includes(search.toLowerCase())
  );

  const errorId = inputId ? `${inputId}-error` : undefined;

  const handleChange = (e) => {
    const digits = e.target.value.replace(/[^0-9]/g, "").slice(0, maxLen);
    onPhoneChange(digits);
  };

  return (
    <div>
      <label htmlFor={inputId} className="mb-1 block text-sm font-medium text-gray-900">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <div className="flex gap-2">
        {/* Searchable country dropdown */}
        <div className="relative" ref={wrapperRef}>
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              setDropdownOpen((v) => !v);
              setSearch("");
            }}
            className={`flex items-center gap-1 w-36 rounded-2xl border px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-1 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 ${
              error
                ? "border-red-400 focus:border-red-500 focus:ring-red-500"
                : "border-gray-200 focus:border-[#0E7A43] focus:ring-[#0E7A43]"
            }`}
          >
            <span className="text-base leading-none">{country.flag}</span>
            <span className="text-gray-700">{country.dialCode}</span>
            <svg
              className={`ml-auto h-3.5 w-3.5 text-gray-400 transition-transform ${dropdownOpen ? "rotate-180" : ""}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {dropdownOpen && (
            <div className="absolute z-50 mt-1 w-72 rounded-xl border border-gray-200 bg-white shadow-lg" style={{ colorScheme: "light" }}>
              {/* Search input */}
              <div className="p-2 border-b border-gray-100 bg-white rounded-t-xl">
                <input
                  ref={searchRef}
                  type="text"
                  placeholder={t("users.search_country")}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-white text-gray-900 px-3 py-2 text-sm placeholder-gray-400 focus:outline-none focus:ring-1 focus:border-[#0E7A43] focus:ring-[#0E7A43]"
                  style={{ colorScheme: "light" }}
                />
              </div>
              {/* Country list */}
              <ul
                className="max-h-56 overflow-y-auto py-1 bg-white rounded-b-xl"
                style={{
                  scrollbarColor: "#C6D2CA transparent",
                  scrollbarWidth: "thin",
                }}
              >
                {filtered.length === 0 ? (
                  <li className="px-3 py-2 text-sm text-gray-400">{t("users.no_results")}</li>
                ) : (
                  filtered.map((c) => (
                    <li key={c.code}>
                      <button
                        type="button"
                        onClick={() => {
                          onCountryChange(c);
                          setDropdownOpen(false);
                          setSearch("");
                        }}
                        className={`flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-[#EAF6EF] ${
                          c.code === country.code ? "bg-[#EAF6EF] font-medium" : ""
                        }`}
                      >
                        <span className="text-base leading-none">{c.flag}</span>
                        <span className="flex-1 text-left text-gray-700 truncate">{c.name}</span>
                        <span className="text-gray-400">{c.dialCode}</span>
                      </button>
                    </li>
                  ))
                )}
              </ul>
            </div>
          )}
        </div>

        <FieldIconWrap icon={<PhoneFieldIcon />} error={!!error} className="min-w-0 flex-1">
        <input
          type="text"
          id={inputId}
          data-focus-target
          disabled={disabled}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={error ? errorId : undefined}
          inputMode="numeric"
          pattern="[0-9]*"
          placeholder={placeholder}
          value={phoneValue}
          onChange={handleChange}
          maxLength={maxLen}
          className={`w-full rounded-2xl border px-4 ps-10 py-2.5 text-sm bg-white focus:outline-none focus:ring-1 ${
            error
              ? "border-red-400 focus:border-red-500 focus:ring-red-500"
              : "border-gray-200 focus:border-[#0E7A43] focus:ring-[#0E7A43]"
          }`}
        />
        </FieldIconWrap>
      </div>
      {error && <p id={errorId} role="alert" className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
};

export default PhoneInput;