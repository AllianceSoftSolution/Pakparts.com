import { body, param } from "express-validator";

const parseYearNum = (value) => {
  const n = parseInt(value, 10);
  if (Number.isNaN(n) || n < 1900 || n > 2100) return null;
  return n;
};

export const createYearValidation = [
  body().custom((_, { req }) => {
    const { year, years } = req.body;
    const hasSingle =
      year !== undefined && year !== null && String(year).trim() !== "";
    const hasMany = Array.isArray(years) && years.length > 0;

    if (!hasSingle && !hasMany) {
      throw new Error("Year is required");
    }

    if (hasMany) {
      for (const item of years) {
        if (parseYearNum(item) === null) {
          throw new Error("Each year must be between 1900 and 2100");
        }
      }
    } else if (parseYearNum(year) === null) {
      throw new Error("Year must be between 1900 and 2100");
    }

    return true;
  }),
  body("model")
    .notEmpty()
    .withMessage("Model is required")
    .isMongoId()
    .withMessage("Model must be a valid ID"),
  body("status")
    .optional()
    .isIn(["active", "inactive"])
    .withMessage("Status must be active or inactive"),
];

export const updateYearValidation = [
  body("year")
    .optional()
    .custom((val) => {
      if (val === undefined || val === null || val === "") return true;
      if (parseYearNum(val) === null) {
        throw new Error("Year must be between 1900 and 2100");
      }
      return true;
    }),
  body("model")
    .optional()
    .isMongoId()
    .withMessage("Model must be a valid ID"),
  body("status")
    .optional()
    .isIn(["active", "inactive"])
    .withMessage("Status must be active or inactive"),
];

export const yearIdParamValidation = [
  param("yearId")
    .isMongoId()
    .withMessage("yearId must be a valid Mongo ObjectId"),
];

// =================== BULK CREATE ===================

export const BULK_YEAR_ENTRIES_MAX = 50;

/**
 * POST /api/admin/years/bulk
 * Body: { brand?, entries: [{ model, years: [2020, 2021], image?, status? }], dryRun? }
 * Per-entry checks live in normalizeBulkYearEntries so errors can be
 * reported per row (index).
 */
export const bulkCreateYearValidation = [
  body("brand")
    .optional({ values: "falsy" })
    .isMongoId()
    .withMessage("Brand must be a valid ID"),
  body("entries")
    .isArray({ min: 1, max: BULK_YEAR_ENTRIES_MAX })
    .withMessage(`Entries must be a list of 1 to ${BULK_YEAR_ENTRIES_MAX} items`),
  body("dryRun")
    .optional()
    .isBoolean()
    .withMessage("dryRun must be a boolean"),
];

const OBJECT_ID_RE = /^[a-f\d]{24}$/i;

/**
 * Normalise and validate a batch of { model, years[] } entries (pure, no DB).
 * Returns { items, errors } where errors = [{ index, field, message }].
 * The same model may only appear in one row; duplicate years inside a row
 * are collapsed.
 */
export const normalizeBulkYearEntries = (entries = []) => {
  const items = [];
  const errors = [];
  const seenModels = new Map(); // model id -> first index

  entries.forEach((entry, index) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      errors.push({ index, field: "model", message: "Invalid entry" });
      items.push(null);
      return;
    }

    const model = typeof entry.model === "string" ? entry.model.trim().toLowerCase() : "";
    if (!model) {
      errors.push({ index, field: "model", message: "Model is required" });
    } else if (!OBJECT_ID_RE.test(model)) {
      errors.push({ index, field: "model", message: "Model must be a valid ID" });
    } else if (seenModels.has(model)) {
      errors.push({
        index,
        field: "model",
        message: `This model is already used in row ${seenModels.get(model) + 1}`,
      });
    } else {
      seenModels.set(model, index);
    }

    const hasSingle =
      entry.year !== undefined && entry.year !== null && String(entry.year).trim() !== "";
    const rawYears = Array.isArray(entry.years) ? entry.years : hasSingle ? [entry.year] : [];
    let yearNums = [];
    if (!rawYears.length) {
      errors.push({ index, field: "years", message: "Select at least one year" });
    } else {
      const parsed = rawYears.map(parseYearNum);
      if (parsed.some((n) => n === null)) {
        errors.push({ index, field: "years", message: "Each year must be between 1900 and 2100" });
      } else {
        yearNums = [...new Set(parsed)].sort((a, b) => b - a);
      }
    }

    const rawImage = entry.image === undefined || entry.image === null ? "" : entry.image;
    const image = typeof rawImage === "string" ? rawImage.trim() : "";
    if (typeof rawImage !== "string") {
      errors.push({ index, field: "image", message: "Image must be a URL string" });
    } else if (image.length > 500) {
      errors.push({ index, field: "image", message: "Image must be at most 500 characters" });
    }

    const status =
      entry.status === undefined || entry.status === null || entry.status === ""
        ? "active"
        : entry.status;
    if (!["active", "inactive"].includes(status)) {
      errors.push({ index, field: "status", message: "Status must be active or inactive" });
    }

    items.push({ model, years: yearNums, image, status });
  });

  return { items, errors };
};
