// src/components/dashboard/LoadingSpinner.jsx

import React from "react";

const LoadingSpinner = ({ size = "default", text = "Loading..." }) => {
  const sizeClasses = {
    small: "h-5 w-5",
    default: "h-8 w-8",
    large: "h-12 w-12",
  };

  return (
    <div className="flex flex-col items-center justify-center py-12">
      {/* Animated Spinner */}
      <div className="relative">
        {/* Outer ring */}
        <div
          className={`${sizeClasses[size]} animate-spin rounded-full border-4 border-gray-200 border-t-emerald-600`}
        />
        
        {/* Inner pulse */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="h-2 w-2 animate-pulse rounded-full bg-emerald-600" />
        </div>
      </div>

      {/* Loading text */}
      {text && (
        <p className="mt-4 text-sm font-medium text-gray-500 animate-pulse">
          {text}
        </p>
      )}
    </div>
  );
};

// Full page loader variant
export const FullPageLoader = () => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/80 backdrop-blur-sm">
    <div className="flex flex-col items-center">
      {/* Fancy multi-ring spinner */}
      <div className="relative h-16 w-16">
        <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-emerald-600" />
        <div
          className="absolute inset-2 animate-spin rounded-full border-4 border-transparent border-t-emerald-400"
          style={{ animationDirection: "reverse", animationDuration: "1.5s" }}
        />
        <div
          className="absolute inset-4 animate-spin rounded-full border-4 border-transparent border-t-emerald-300"
          style={{ animationDuration: "2s" }}
        />
      </div>
      <p className="mt-4 text-sm font-semibold text-gray-700">
        Loading Dashboard...
      </p>
    </div>
  </div>
);

// Skeleton loader for stat cards
export const StatCardSkeleton = () => (
  <div className="flex flex-col justify-between rounded-3xl border border-gray-200 bg-white px-6 py-5 shadow-sm animate-pulse">
    <div className="flex items-start justify-between">
      <div className="h-4 w-24 rounded bg-gray-200" />
    </div>
    <div className="mt-4 h-8 w-20 rounded bg-gray-200" />
  </div>
);

export default LoadingSpinner;