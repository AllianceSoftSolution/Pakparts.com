import { useCallback, useState } from "react";

/** Sort state helper: cycles none -> asc -> desc -> none (server default). */
export const useListSort = (onChange) => {
  const [sort, setSort] = useState({ sortBy: "", sortOrder: "" });
  const toggle = useCallback(
    (field) => {
      setSort((prev) => {
        let next;
        if (prev.sortBy !== field) next = { sortBy: field, sortOrder: "asc" };
        else if (prev.sortOrder === "asc") next = { sortBy: field, sortOrder: "desc" };
        else next = { sortBy: "", sortOrder: "" };
        return next;
      });
      onChange?.();
    },
    [onChange]
  );
  const set = useCallback(
    (sortBy, sortOrder) => {
      setSort(sortBy ? { sortBy, sortOrder: sortOrder === "desc" ? "desc" : "asc" } : { sortBy: "", sortOrder: "" });
      onChange?.();
    },
    [onChange]
  );
  return { ...sort, toggle, set };
};

export const applySortParams = (params, sort) => {
  if (sort?.sortBy) {
    params.set("sortBy", sort.sortBy);
    params.set("sortOrder", sort.sortOrder || "asc");
  }
  return params;
};

