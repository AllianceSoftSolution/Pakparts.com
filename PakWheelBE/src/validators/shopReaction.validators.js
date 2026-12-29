import { body, param } from "express-validator";

export const shopIdParamValidation = [
  param("shopId").isMongoId().withMessage("Invalid shopId"),
];

export const reactToShopValidation = [
  ...shopIdParamValidation,
  body("type")
    .notEmpty()
    .withMessage("type is required")
    .isIn(["like", "dislike"])
    .withMessage("type must be either like or dislike"),
];