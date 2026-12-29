import { body, param, query } from "express-validator";

export const createIndustrialAreaValidation = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Name is required")
    .isLength({ max: 150 })
    .withMessage("Name must be at most 150 characters"),
  body("city")
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage("City must be at most 100 characters"),
  body("country")
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage("Country must be at most 100 characters"),
];

export const updateIndustrialAreaValidation = [
  body("name")
    .optional()
    .trim()
    .isLength({ min: 1, max: 150 })
    .withMessage("Name must be between 1 and 150 characters"),
  body("city")
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage("City must be at most 100 characters"),
  body("country")
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage("Country must be at most 100 characters"),
];

export const industrialAreaIdParamValidation = [
  param("industrialAreaId")
    .isMongoId()
    .withMessage("industrialAreaId must be a valid Mongo ObjectId"),
];

export const listIndustrialAreasValidation = [
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("page must be a positive integer"),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("limit must be between 1 and 100"),
  query("search").optional().trim().isLength({ max: 200 }),
];