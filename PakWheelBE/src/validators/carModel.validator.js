import { body, param, query } from "express-validator";

export const createCarModelValidation = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Name is required")
    .isLength({ max: 100 })
    .withMessage("Name must be at most 100 characters"),
  body("brand")
    .notEmpty()
    .withMessage("Brand is required")
    .isMongoId()
    .withMessage("Brand must be a valid ID"),
  body("description")
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage("Description must be at most 500 characters"),
  body("image")
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage("Image must be at most 500 characters"),
  body("status")
    .optional()
    .isIn(["active", "inactive"])
    .withMessage("Status must be active or inactive"),
];

export const updateCarModelValidation = [
  body("name")
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage("Name must be between 1 and 100 characters"),
  body("brand")
    .optional()
    .isMongoId()
    .withMessage("Brand must be a valid ID"),
  body("description")
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage("Description must be at most 500 characters"),
  body("image")
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage("Image must be at most 500 characters"),
  body("status")
    .optional()
    .isIn(["active", "inactive"])
    .withMessage("Status must be active or inactive"),
];

export const modelIdParamValidation = [
  param("modelId")
    .isMongoId()
    .withMessage("modelId must be a valid Mongo ObjectId"),
];

// =================== BULK CREATE ===================

export const BULK_MODELS_MAX = 50;

/**
 * POST /api/admin/models/bulk
 * Body: { brand, models: [{ name, description?, image?, status? }], dryRun? }
 * Per-item checks live in normalizeBulkModelEntries so errors can be
 * reported per row (index) instead of as one flat list.
 */
export const bulkCreateCarModelValidation = [
  body("brand")
    .notEmpty()
    .withMessage("Brand is required")
    .isMongoId()
    .withMessage("Brand must be a valid ID"),
  body("models")
    .isArray({ min: 1, max: BULK_MODELS_MAX })
    .withMessage(`Models must be a list of 1 to ${BULK_MODELS_MAX} items`),
  body("dryRun")
    .optional()
    .isBoolean()
    .withMessage("dryRun must be a boolean"),
];

const optionalText = (value) =>
  value === undefined || value === null ? "" : value;

/**
 * Normalise and validate a batch of model entries (pure, no DB access).
 * Returns { items, errors } where errors = [{ index, field, message }].
 * Duplicate names inside the batch are detected case-insensitively.
 */
export const normalizeBulkModelEntries = (entries = []) => {
  const items = [];
  const errors = [];
  const seen = new Map(); // lowercased name -> first index

  entries.forEach((entry, index) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      errors.push({ index, field: "name", message: "Invalid model entry" });
      items.push(null);
      return;
    }

    const rawDescription = optionalText(entry.description);
    const rawImage = optionalText(entry.image);
    const name = typeof entry.name === "string" ? entry.name.trim() : "";
    const description = typeof rawDescription === "string" ? rawDescription.trim() : "";
    const image = typeof rawImage === "string" ? rawImage.trim() : "";
    const status =
      entry.status === undefined || entry.status === null || entry.status === ""
        ? "active"
        : entry.status;

    if (!name) {
      errors.push({ index, field: "name", message: "Model name is required" });
    } else if (name.length > 100) {
      errors.push({ index, field: "name", message: "Name must be at most 100 characters" });
    } else {
      const key = name.toLowerCase();
      if (seen.has(key)) {
        errors.push({
          index,
          field: "name",
          message: `Duplicate name in this list (same as row ${seen.get(key) + 1})`,
        });
      } else {
        seen.set(key, index);
      }
    }

    if (typeof rawDescription !== "string") {
      errors.push({ index, field: "description", message: "Description must be text" });
    } else if (description.length > 500) {
      errors.push({ index, field: "description", message: "Description must be at most 500 characters" });
    }

    if (typeof rawImage !== "string") {
      errors.push({ index, field: "image", message: "Image must be a URL string" });
    } else if (image.length > 500) {
      errors.push({ index, field: "image", message: "Image must be at most 500 characters" });
    }

    if (!["active", "inactive"].includes(status)) {
      errors.push({ index, field: "status", message: "Status must be active or inactive" });
    }

    items.push({ name, description, image, status });
  });

  return { items, errors };
};
