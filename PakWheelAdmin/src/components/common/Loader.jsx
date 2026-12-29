import React from "react";
import { useTranslation } from "react-i18next";

const sizeMap = {
  sm: "h-5 w-5 border-2",
  md: "h-10 w-10 border-4",
  lg: "h-14 w-14 border-4",
};

const Loader = ({
  size = "md",
  text,
  overlay = false,
  className = "",
}) => {
  const { t } = useTranslation();
  const label = text === false ? "" : (text || t("common.loading"));

  const spinner = (
    <div className={`flex flex-col items-center justify-center gap-3 ${overlay ? "" : "py-12"} ${className}`}>
      <div
        className={`${sizeMap[size] || sizeMap.md} animate-spin rounded-full border-gray-200 border-t-[#0E7A43]`}
      />
      {label ? (
        <p className="text-sm font-medium text-gray-500">{label}</p>
      ) : null}
    </div>
  );

  if (overlay) {
    return (
      <div className="absolute inset-0 z-20 flex items-center justify-center rounded-[inherit] bg-white/80 backdrop-blur-[1px]">
        {spinner}
      </div>
    );
  }

  return spinner;
};

export const TableLoader = ({ text }) => (
  <div className="mt-6 rounded-3xl border border-gray-200 bg-white px-6 shadow-sm">
    <Loader text={text} />
  </div>
);

export default Loader;
