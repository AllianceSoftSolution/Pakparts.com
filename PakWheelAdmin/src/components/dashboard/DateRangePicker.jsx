// src/components/dashboard/DateRangePicker.jsx

import React, { useState, useRef, useEffect } from "react";

const CalendarIcon = () => (
  <svg
    className="h-4 w-4 text-gray-500"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
  >
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" strokeWidth="1.5" />
    <line x1="16" y1="2" x2="16" y2="6" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="8" y1="2" x2="8" y2="6" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="3" y1="10" x2="21" y2="10" strokeWidth="1.5" />
  </svg>
);

const ChevronLeft = () => (
  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
    <path d="M15 18l-6-6 6-6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ChevronRight = () => (
  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
    <path d="M9 18l6-6-6-6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const DateRangePicker = ({ startDate, endDate, onChange, onClose }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selecting, setSelecting] = useState("start"); // "start" or "end"
  const [tempStart, setTempStart] = useState(startDate);
  const [tempEnd, setTempEnd] = useState(endDate);
  const pickerRef = useRef(null);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Get days in month
  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDay = firstDay.getDay();

    const days = [];
    
    // Previous month days
    for (let i = 0; i < startingDay; i++) {
      const prevDate = new Date(year, month, -startingDay + i + 1);
      days.push({ date: prevDate, isCurrentMonth: false });
    }
    
    // Current month days
    for (let i = 1; i <= daysInMonth; i++) {
      days.push({ date: new Date(year, month, i), isCurrentMonth: true });
    }
    
    // Next month days
    const remaining = 42 - days.length;
    for (let i = 1; i <= remaining; i++) {
      days.push({ date: new Date(year, month + 1, i), isCurrentMonth: false });
    }

    return days;
  };

  // Format date for display
  const formatDate = (date) => {
    if (!date) return "";
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  // Check if date is in range
  const isInRange = (date) => {
    if (!tempStart || !tempEnd) return false;
    return date >= tempStart && date <= tempEnd;
  };

  // Check if date is start or end
  const isStartDate = (date) => tempStart && date.toDateString() === tempStart.toDateString();
  const isEndDate = (date) => tempEnd && date.toDateString() === tempEnd.toDateString();

  // Handle date click
  const handleDateClick = (date) => {
    if (selecting === "start") {
      setTempStart(date);
      setTempEnd(null);
      setSelecting("end");
    } else {
      if (date < tempStart) {
        setTempStart(date);
        setTempEnd(null);
      } else {
        setTempEnd(date);
        setSelecting("start");
      }
    }
  };

  // Apply selection
  const handleApply = () => {
    if (tempStart && tempEnd) {
      onChange({ start: tempStart, end: tempEnd });
      setIsOpen(false);
    }
  };

  // Cancel and reset
  const handleCancel = () => {
    setTempStart(startDate);
    setTempEnd(endDate);
    setIsOpen(false);
  };

  // Navigate months
  const prevMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
  const nextMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));

  const displayText = startDate && endDate
    ? `${formatDate(startDate)} - ${formatDate(endDate)}`
    : "Select date range";

  return (
    <div className="relative" ref={pickerRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`
          flex min-w-[220px] items-center justify-between gap-2 rounded-2xl border 
          bg-[#F5F8F6] px-4 py-2.5 text-left text-sm font-medium shadow-sm 
          transition-all duration-200 hover:bg-gray-100
          ${isOpen ? "border-emerald-300 ring-2 ring-emerald-100" : "border-gray-200"}
        `}
      >
        <div className="flex items-center gap-2">
          <CalendarIcon />
          <span className="text-gray-700">{displayText}</span>
        </div>
      </button>

      {/* Calendar Popup */}
      {isOpen && (
        <div className="absolute left-0 z-50 mt-2 origin-top-left animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xl">
            {/* Selection indicator */}
            <div className="mb-4 flex gap-2">
              <div
                className={`flex-1 rounded-xl px-3 py-2 text-center text-xs font-medium transition-colors ${
                  selecting === "start"
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                Start: {tempStart ? formatDate(tempStart) : "Select"}
              </div>
              <div
                className={`flex-1 rounded-xl px-3 py-2 text-center text-xs font-medium transition-colors ${
                  selecting === "end"
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                End: {tempEnd ? formatDate(tempEnd) : "Select"}
              </div>
            </div>

            {/* Month Navigation */}
            <div className="mb-4 flex items-center justify-between">
              <button
                onClick={prevMonth}
                className="rounded-lg p-1 hover:bg-gray-100"
              >
                <ChevronLeft />
              </button>
              <span className="text-sm font-semibold text-gray-900">
                {MONTHS[currentMonth.getMonth()]} {currentMonth.getFullYear()}
              </span>
              <button
                onClick={nextMonth}
                className="rounded-lg p-1 hover:bg-gray-100"
              >
                <ChevronRight />
              </button>
            </div>

            {/* Day Headers */}
            <div className="mb-2 grid grid-cols-7 gap-1">
              {DAYS.map((day) => (
                <div
                  key={day}
                  className="py-1 text-center text-xs font-medium text-gray-500"
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-1">
              {getDaysInMonth(currentMonth).map(({ date, isCurrentMonth }, idx) => {
                const isStart = isStartDate(date);
                const isEnd = isEndDate(date);
                const inRange = isInRange(date);
                const isToday = date.toDateString() === new Date().toDateString();

                return (
                  <button
                    key={idx}
                    onClick={() => handleDateClick(date)}
                    disabled={!isCurrentMonth}
                    className={`
                      relative h-8 w-8 rounded-lg text-xs font-medium transition-all
                      ${!isCurrentMonth ? "text-gray-300" : "text-gray-700 hover:bg-gray-100"}
                      ${isStart || isEnd ? "bg-emerald-600 text-white hover:bg-emerald-700" : ""}
                      ${inRange && !isStart && !isEnd ? "bg-emerald-100 text-emerald-700" : ""}
                      ${isToday && !isStart && !isEnd ? "ring-1 ring-emerald-300" : ""}
                    `}
                  >
                    {date.getDate()}
                  </button>
                );
              })}
            </div>

            {/* Action Buttons */}
            <div className="mt-4 flex gap-2">
              <button
                onClick={handleCancel}
                className="flex-1 rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleApply}
                disabled={!tempStart || !tempEnd}
                className="flex-1 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DateRangePicker;