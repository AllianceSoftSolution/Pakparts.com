// // validators/user.validator.js
// import { body } from "express-validator";

// export const updateProfileValidation = [
//   body("fullName")
//     .optional()
//     .trim()
//     .isLength({ min: 2, max: 100 })
//     .withMessage("Full name must be 2-100 characters"),

//   body("lastName")
//     .optional()
//     .trim()
//     .isLength({ max: 100 })
//     .withMessage("Last name max 100 characters"),

//   body("phone")
//     .optional()
//     .trim()
//     .isLength({ max: 20 })
//     .withMessage("Phone max 20 characters"),

//   body("location")
//     .optional()
//     .trim()
//     .isLength({ max: 200 })
//     .withMessage("Location max 200 characters"),
// ];

// export const changePasswordValidation = [
//   body("currentPassword")
//     .notEmpty()
//     .withMessage("Current password is required"),

//   body("newPassword")
//     .notEmpty()
//     .withMessage("New password is required")
//     .isLength({ min: 6, max: 128 })
//     .withMessage("New password must be 6-128 characters"),

//   body("confirmNewPassword")
//     .notEmpty()
//     .withMessage("Confirm password is required")
//     .custom((value, { req }) => {
//       if (value !== req.body.newPassword) {
//         throw new Error("Passwords do not match");
//       }
//       return true;
//     }),
// ];

// src/validators/user.validator.js
import { body } from "express-validator";

export const updateProfileValidation = [
  body("fullName")
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage("Full name must be between 2 and 50 characters"),

  body("lastName")
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage("Last name must not exceed 50 characters"),

  body("phone")
    .optional()
    .trim()
    .isLength({ min: 7, max: 20 })
    .withMessage("Phone must be between 7 and 20 characters")
    .matches(/^\+?[0-9]+$/)
    .withMessage("Phone must contain only digits (optional leading +)"),

  body("location")
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage("Location must not exceed 200 characters"),
];

export const changePasswordValidation = [
  body("currentPassword")
    .notEmpty()
    .withMessage("Current password is required"),

  body("newPassword")
    .notEmpty()
    .withMessage("New password is required")
    .isLength({ min: 6 })
    .withMessage("New password must be at least 6 characters"),
];

export default {
  updateProfileValidation,
  changePasswordValidation,
};