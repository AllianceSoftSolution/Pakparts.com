import { body } from "express-validator";

// Shared password rule (registration, reset, admin "set customer password").
export const PASSWORD_MIN = 6;
export const PASSWORD_MAX = 128;
export const passwordRule = (field) =>
  body(field)
    .isString()
    .isLength({ min: PASSWORD_MIN, max: PASSWORD_MAX })
    .withMessage(`Password must be between ${PASSWORD_MIN} and ${PASSWORD_MAX} characters long`);

const passwordValidator = passwordRule("password");

const emailValidator = body("email")
  .isEmail()
  .withMessage("Valid email is required")
  .normalizeEmail();

const phoneValidator = body("phone")
  .trim()
  .isLength({ min: 7, max: 20 })
  .withMessage("Phone must be between 7 and 20 characters")
  .matches(/^\+?[0-9]+$/)
  .withMessage("Phone must contain only digits (optional leading +)");

export const registerUserValidation = [
  body("fullName")
    .trim()
    .notEmpty()
    .withMessage("Full name is required")
    .isLength({ min: 2, max: 100 })
    .withMessage("Full name must be between 2 and 100 characters"),
  body("lastName").optional().trim().isLength({ max: 100 }),
  emailValidator,
  phoneValidator,
  body("location").optional().trim().isLength({ max: 200 }),
  passwordValidator,
  body("confirmPassword").custom((value, { req }) => {
    if (value !== req.body.password) {
      throw new Error("Passwords do not match");
    }
    return true;
  }),
];

export const registerMerchantValidation = [
  // ==================== OWNER INFO ====================
  // Full name and phone are optional for merchant registration.
  body("fullName")
    .optional({ values: "falsy" })
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("Full name must be 2-100 characters"),

  emailValidator,
  body("phone")
    .optional({ values: "falsy" })
    .trim()
    .isLength({ min: 7, max: 20 })
    .withMessage("Phone must be between 7 and 20 characters")
    .matches(/^\+?[0-9]+$/)
    .withMessage("Phone must contain only digits (optional leading +)"),
  passwordValidator,

  body("confirmPassword").custom((value, { req }) => {
    if (value !== req.body.password) {
      throw new Error("Passwords do not match");
    }
    return true;
  }),

  // ==================== SHOP INFO ====================
  body("shopName")
    .trim()
    .notEmpty()
    .withMessage("Shop name is required")
    .isLength({ min: 2, max: 200 })
    .withMessage("Shop name must be 2-200 characters"),

  body("businessType")
    .trim()
    .notEmpty()
    .withMessage("Business type is required")
    .isLength({ max: 100 })
    .withMessage("Business type max 100 characters"),

  // Support both field names for backward compatibility
  body("shortShopDescription")
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage("Description max 500 characters"),

  body("shortDescription")
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage("Description max 500 characters"),

  // ==================== BRANDS & AREAS (NEW) ====================
  // brandIds - array format (Admin Panel)
  body("brandIds")
    .optional()
    .isArray()
    .withMessage("brandIds must be an array"),

  body("brandIds.*")
    .optional()
    .isMongoId()
    .withMessage("Each brandIds item must be a valid MongoId"),

  // brandId - single format (Mobile App - backward compatibility)
  body("brandId")
    .optional()
    .isMongoId()
    .withMessage("brandId must be a valid MongoId"),

  // industrialAreaIds - array format (Admin Panel)
  body("industrialAreaIds")
    .optional()
    .isArray()
    .withMessage("industrialAreaIds must be an array"),

  body("industrialAreaIds.*")
    .optional()
    .isMongoId()
    .withMessage("Each industrialAreaIds item must be a valid MongoId"),

  // industrialAreaId - single format (Mobile App - backward compatibility)
  body("industrialAreaId")
    .optional()
    .isMongoId()
    .withMessage("industrialAreaId must be a valid MongoId"),

  // ==================== CONTACT & ADDRESS ====================
  body("contactPhone")
    .optional()
    .trim()
    .isLength({ max: 20 })
    .withMessage("Contact phone max 20 characters")
    .matches(/^\+?[0-9]+$/)
    .withMessage("Contact phone must contain only digits (optional leading +)"),

  body("industrialAreaName")
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage("Industrial area name max 200 characters"),

  body("fullAddress")
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage("Address max 300 characters"),

  // ==================== LOCATION ====================
  body("location")
    .notEmpty()
    .withMessage("Location is required")
    .custom((value) => {
      let loc = value;
      try {
        if (typeof value === "string") {
          loc = JSON.parse(value);
        }
      } catch (e) {
        throw new Error("Invalid location payload");
      }

      if (
        typeof loc.lat !== "number" ||
        Number.isNaN(loc.lat) ||
        typeof loc.lng !== "number" ||
        Number.isNaN(loc.lng)
      ) {
        throw new Error("Location coordinates are invalid");
      }
      return true;
    }),

  // ==================== DOCUMENTS ====================
  // These can be file uploads (multipart) or URLs (JSON)
  body("tradeLicense")
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage("Trade license path max 500 characters"),

  body("nationalId")
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage("National ID path max 500 characters"),

  body("shopFrontPhoto")
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage("Shop front photo path max 500 characters"),

  // ==================== ADMIN CONTROLS (NEW) ====================
  body("status")
    .optional()
    .isIn(["pending", "active", "suspended", "rejected"])
    .withMessage("Status must be pending, active, suspended, or rejected"),

  body("documentationStatus")
    .optional()
    .isIn(["verified", "unverified"])
    .withMessage("Documentation status must be verified or unverified"),

  body("isMostPopular")
    .optional()
    .isBoolean()
    .withMessage("isMostPopular must be a boolean"),
];

export const loginValidation = [
  emailValidator,
  body("password").notEmpty().withMessage("Password is required"),
];

export const googleAuthValidation = [
  body("googleId")
    .notEmpty()
    .withMessage("Google ID is required")
    .isString()
    .withMessage("Google ID must be a string"),

  body("email")
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email format")
    .normalizeEmail(),

  body("fullName")
    .optional()
    .isString()
    .withMessage("Full name must be a string")
    .trim(),

  body("avatar")
    .optional()
    .isURL()
    .withMessage("Avatar must be a valid URL"),

  body("isEmailVerified")
    .optional()
    .isBoolean()
    .withMessage("isEmailVerified must be a boolean"),
];
// PATCH /api/admin/customers/:customerId/password
export const adminSetCustomerPasswordValidation = [
  passwordRule("newPassword"),
  body("confirmPassword").custom((value, { req }) => {
    if (value !== req.body.newPassword) {
      throw new Error("Passwords do not match");
    }
    return true;
  }),
];
