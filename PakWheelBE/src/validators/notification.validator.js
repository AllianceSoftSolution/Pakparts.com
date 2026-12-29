import { body, param, query } from "express-validator";

export const createNotificationValidation = [
  body("title")
    .trim()
    .notEmpty()
    .withMessage("Title is required")
    .isLength({ max: 150 })
    .withMessage("Title must be at most 150 characters"),
  body("body")
    .trim()
    .notEmpty()
    .withMessage("Description is required")
    .isLength({ max: 2000 })
    .withMessage("Description must be at most 2000 characters"),
  body("audience")
    .optional()
    .isIn(["all", "users", "merchants"])
    .withMessage("Audience must be one of: all, users, merchants"),
];

export const notificationIdParamValidation = [
  param("notificationId")
    .isMongoId()
    .withMessage("notificationId must be a valid Mongo ObjectId"),
];

export const listNotificationsValidation = [
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("page must be a positive integer"),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("limit must be between 1 and 100"),
  query("search").optional().trim().isLength({ max: 200 }),
  query("audience")
    .optional()
    .isIn(["all", "users", "merchants"])
    .withMessage("audience must be one of: all, users, merchants"),
];

export const bulkDeleteNotificationsValidation = [
  body("ids")
    .isArray({ min: 1, max: 100 })
    .withMessage("ids must be an array of 1 to 100 notification ids"),
  body("ids.*")
    .isMongoId()
    .withMessage("Each id must be a valid Mongo ObjectId"),
];

export const deleteAllNotificationsValidation = [
  body("confirm")
    .custom((v) => v === true)
    .withMessage("confirm: true is required"),
  body("search").optional({ values: "null" }).isString().trim().isLength({ max: 200 }),
  body("audience")
    .optional({ values: "falsy" })
    .isIn(["all", "users", "merchants"])
    .withMessage("audience must be one of: all, users, merchants"),
  body("createdBefore")
    .optional({ values: "falsy" })
    .isISO8601()
    .withMessage("createdBefore must be an ISO 8601 date"),
];
