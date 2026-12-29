import { param } from "express-validator";

export const merchantIdParamValidation = [
  param("merchantId")
    .isMongoId()
    .withMessage("merchantId must be a valid Mongo ObjectId"),
];

export const userIdParamValidation = [
  param("userId")
    .isMongoId()
    .withMessage("userId must be a valid Mongo ObjectId"),
];

export const merchantShopDocsParamValidation = [
  param("merchantId")
    .isMongoId()
    .withMessage("merchantId must be a valid Mongo ObjectId"),
  param("shopId")
    .isMongoId()
    .withMessage("shopId must be a valid Mongo ObjectId"),
];