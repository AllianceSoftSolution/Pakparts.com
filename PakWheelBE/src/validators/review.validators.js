// modules/reviews/review.validators.js
import { body, param, query } from "express-validator";

export const createReviewValidation = [
  body("shopId").isMongoId().withMessage("shopId must be a valid MongoId"),

  body("ratings").notEmpty().withMessage("ratings are required"),

  body("ratings.amenities")
    .isInt({ min: 1, max: 5 })
    .withMessage("ratings.amenities must be between 1 and 5"),
  body("ratings.communication")
    .isInt({ min: 1, max: 5 })
    .withMessage("ratings.communication must be between 1 and 5"),
  body("ratings.valueForMoney")
    .isInt({ min: 1, max: 5 })
    .withMessage("ratings.valueForMoney must be between 1 and 5"),
  body("ratings.hygiene")
    .isInt({ min: 1, max: 5 })
    .withMessage("ratings.hygiene must be between 1 and 5"),

  body("reviewDetail").optional().trim().isLength({ max: 2000 }),
];

export const shopIdParamValidation = [
  param("shopId").isMongoId().withMessage("Invalid shopId"),
];

export const reviewIdParamValidation = [
  param("reviewId").isMongoId().withMessage("Invalid reviewId"),
];

export const listShopReviewsValidation = [
  query("page").optional().isInt({ min: 1 }).withMessage("page must be >= 1"),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage("limit must be between 1 and 50"),
];

export const updateReviewValidation = [
  ...reviewIdParamValidation,

  body("ratings").optional(),

  body("ratings.amenities")
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage("ratings.amenities must be between 1 and 5"),
  body("ratings.communication")
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage("ratings.communication must be between 1 and 5"),
  body("ratings.valueForMoney")
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage("ratings.valueForMoney must be between 1 and 5"),
  body("ratings.hygiene")
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage("ratings.hygiene must be between 1 and 5"),

  body("reviewDetail").optional().trim().isLength({ max: 2000 }),
];