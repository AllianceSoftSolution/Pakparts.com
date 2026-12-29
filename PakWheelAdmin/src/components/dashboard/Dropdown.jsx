// src/components/dashboard/Dropdown.jsx

import React, { useState, useRef, useEffect } from "react";

const ChevronDown = ({ isOpen }) => (
  <svg
    className={`h-4 w-4 text-gray-500 transition-transform duration-200 ${
      isOpen ? "rotate-180" : ""
    }`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
  >
    <path d="M6 9l6 6 6-6" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const CheckIcon = () => (
  <svg
    className="h-4 w-4 text-emerald-600"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
  >
    <path d="M5 13l4 4L19 7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Dropdown = ({
  label,
  options,
  value,
  onChange,
  placeholder = "Select option",
  icon = null,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Get display label for selected value
  const selectedOption = options.find((opt) => opt.value === value);
  const displayLabel = selectedOption?.label || placeholder;

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Label (optional) */}
      {label && (
        <label className="mb-1.5 block text-xs font-medium text-gray-700">
          {label}
        </label>
      )}

      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`
          flex min-w-[140px] items-center justify-between gap-2 rounded-2xl border 
          bg-[#F5F8F6] px-4 py-2.5 text-left text-sm font-medium shadow-sm 
          transition-all duration-200 hover:bg-gray-100
          ${isOpen ? "border-emerald-300 ring-2 ring-emerald-100" : "border-gray-200"}
        `}
      >
        <div className="flex items-center gap-2">
          {icon && <span className="text-gray-500">{icon}</span>}
          <span className="text-gray-700">{displayLabel}</span>
        </div>
        <ChevronDown isOpen={isOpen} />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute left-0 z-50 mt-2 w-full min-w-[180px] origin-top-left animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="rounded-2xl border border-gray-200 bg-white py-1 shadow-lg ring-1 ring-black ring-opacity-5">
            {options.map((option) => (
              <button
                key={option.value}
                onClick={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
                className={`
                  flex w-full items-center justify-between px-4 py-2.5 text-left text-sm
                  transition-colors duration-150
                  ${
                    value === option.value
                      ? "bg-emerald-50 text-emerald-700"
                      : "text-gray-700 hover:bg-gray-50"
                  }
                `}
              >
                <span className="font-medium">{option.label}</span>
                {value === option.value && <CheckIcon />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Dropdown;