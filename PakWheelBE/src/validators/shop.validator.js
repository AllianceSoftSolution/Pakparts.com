// modules/shops/shop.validators.js
import { body, param, query } from "express-validator";

const parseMaybeJson = (value) => {
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return null;
    }
  }
  return value;
};

export const shopIdParamValidation = [
  param("shopId").isMongoId().withMessage("Invalid shopId"),
];

export const createShopValidation = [
  body("shopName")
    .trim()
    .notEmpty()
    .withMessage("Shop name is required")
    .isLength({ min: 2, max: 200 }),

  body("businessType")
    .trim()
    .notEmpty()
    .withMessage("Business type is required")
    .isLength({ max: 100 }),

  body("shortShopDescription").optional().trim().isLength({ max: 500 }),
  body("shortDescription").optional().trim().isLength({ max: 500 }),

  body("contactPhone")
    .optional()
    .trim()
    .isLength({ min: 7, max: 20 })
    .withMessage("Contact phone must be between 7 and 20 characters")
    .matches(/^\+?[0-9]+$/)
    .withMessage("Contact phone must contain only digits (optional leading +)"),
  body("industrialAreaName").optional().trim().isLength({ max: 200 }),
  body("fullAddress").optional().trim().isLength({ max: 300 }),

  // ✅ REQUIRED: brandIds[] min 1
  body("brandIds")
    .isArray({ min: 1 })
    .withMessage("brandIds must be an array with at least 1 brand id"),
  body("brandIds.*")
    .isMongoId()
    .withMessage("Each brandIds item must be a valid MongoId"),

  // ✅ OPTIONAL: industrialAreaIds[]
  body("industrialAreaIds")
    .optional()
    .isArray()
    .withMessage("industrialAreaIds must be an array"),
  body("industrialAreaIds.*")
    .optional()
    .isMongoId()
    .withMessage("Each industrialAreaIds item must be a valid MongoId"),

  // ✅ location can be object or JSON string
  body("location")
    .custom((value) => {
      const loc = parseMaybeJson(value);
      if (!loc) throw new Error("Invalid location payload");

      if (typeof loc.lat !== "number" || typeof loc.lng !== "number") {
        throw new Error("location.lat and location.lng must be numbers");
      }
      return true;
    })
    .withMessage("Invalid location"),

  body("tradeLicense").optional().trim().isLength({ max: 500 }),
  body("nationalId").optional().trim().isLength({ max: 500 }),
  body("shopFrontPhoto").optional().trim().isLength({ max: 500 }),
  ...["tradeLicenseFiles", "nationalIdFiles", "shopFrontPhotoFiles"].flatMap((f) => [
    body(f).optional().isArray({ max: 5 }).withMessage(`${f} must be an array of at most 5 URLs`),
    body(`${f}.*`).isString().trim().isLength({ min: 1, max: 500 }).withMessage(`${f} contains an invalid URL`),
  ]),
];

export const updateShopValidation = [
  ...shopIdParamValidation,

  body("shopName").optional().trim().isLength({ min: 2, max: 200 }),
  body("businessType").optional().trim().isLength({ max: 100 }),

  body("shortShopDescription").optional().trim().isLength({ max: 500 }),
  body("shortDescription").optional().trim().isLength({ max: 500 }),

  body("contactPhone")
    .optional()
    .trim()
    .isLength({ min: 7, max: 20 })
    .withMessage("Contact phone must be between 7 and 20 characters")
    .matches(/^\+?[0-9]+$/)
    .withMessage("Contact phone must contain only digits (optional leading +)"),
  body("industrialAreaName").optional().trim().isLength({ max: 200 }),
  body("fullAddress").optional().trim().isLength({ max: 300 }),

  // if brandIds provided => must be array min 1
  body("brandIds")
    .optional()
    .isArray({ min: 1 })
    .withMessage("brandIds must be an array with at least 1 brand id"),
  body("brandIds.*")
    .optional()
    .isMongoId()
    .withMessage("Each brandIds item must be a valid MongoId"),

  body("industrialAreaIds")
    .optional()
    .isArray()
    .withMessage("industrialAreaIds must be an array"),
  body("industrialAreaIds.*")
    .optional()
    .isMongoId()
    .withMessage("Each industrialAreaIds item must be a valid MongoId"),

  body("location")
    .optional()
    .custom((value) => {
      const loc = parseMaybeJson(value);
      if (!loc) throw new Error("Invalid location payload");
      if (typeof loc.lat !== "number" || typeof loc.lng !== "number") {
        throw new Error("location.lat and location.lng must be numbers");
      }
      return true;
    }),

  body("tradeLicense").optional().trim().isLength({ max: 500 }),
  body("nationalId").optional().trim().isLength({ max: 500 }),
  body("shopFrontPhoto").optional().trim().isLength({ max: 500 }),
  ...["tradeLicenseFiles", "nationalIdFiles", "shopFrontPhotoFiles"].flatMap((f) => [
    body(f).optional().isArray({ max: 5 }).withMessage(`${f} must be an array of at most 5 URLs`),
    body(`${f}.*`).isString().trim().isLength({ min: 1, max: 500 }).withMessage(`${f} contains an invalid URL`),
  ]),

  // ✅ ADD VALIDATION FOR ADMIN FIELDS
  body("status")
    .optional()
    .isIn(["pending", "active", "suspended", "rejected"])
    .withMessage("status must be one of: pending, active, suspended, rejected"),

  body("documentationStatus")
    .optional()
    .isIn(["verified", "unverified"])
    .withMessage("documentationStatus must be either 'verified' or 'unverified'"),

  body("isMostPopular")
    .optional()
    .custom((value) => {
      // Accept boolean or string "true"/"false"
      if (typeof value === "boolean") return true;
      if (String(value).toLowerCase() === "true" || String(value).toLowerCase() === "false") return true;
      throw new Error("isMostPopular must be a boolean or 'true'/'false' string");
    }),
];

export const nearbyShopsValidation = [
  query("lat").isFloat().withMessage("lat is required and must be a number"),
  query("lng").isFloat().withMessage("lng is required and must be a number"),

  query("maxDistanceKm").optional().isFloat({ min: 1 }).withMessage("maxDistanceKm must be a number"),
  query("page").optional().isInt({ min: 1 }).withMessage("page must be an integer >= 1"),
  query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("limit must be between 1 and 100"),

  query("brandId").optional().isMongoId().withMessage("brandId must be a valid MongoId"),
  query("industrialAreaId").optional().isMongoId().withMessage("industrialAreaId must be a valid MongoId"),
];

export const listShopsValidation = [
  query("page").optional().isInt({ min: 1 }).withMessage("page must be >= 1"),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("limit must be between 1 and 100"),

  query("search").optional().isString().isLength({ max: 200 }),

  query("brandId").optional().isMongoId().withMessage("brandId must be a valid MongoId"),
  query("industrialAreaId")
    .optional()
    .isMongoId()
    .withMessage("industrialAreaId must be a valid MongoId"),

  // optional status control
  query("status")
    .optional()
    .isIn(["active", "pending", "suspended", "rejected", "all"])
    .withMessage("status must be one of active|pending|suspended|rejected|all"),

  query("sortBy").optional().isIn(["createdAt", "likesCount", "reviewCount"]).withMessage("Invalid sortBy"),
  query("sortOrder").optional().isIn(["asc", "desc"]).withMessage("sortOrder must be asc|desc"),
];