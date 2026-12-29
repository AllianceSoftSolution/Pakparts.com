import express from "express";
import { authenticate, authorize } from "../../middlewares/auth.middleware.js";
import { ROLES } from "../../utils/roles.js";
import { createShop, getMerchantShopDetail } from "../shops/shop.controller.js";
import { validateRequest } from "../../middlewares/validate.middleware.js";
import { createShopValidation } from "../../validators/shop.validator.js";
import {
  createOrFindModel,
  createOrFindYear,
  toggleModelStatus,
  toggleYearStatus,
  updateYearImage,
} from "./merchantModels.controller.js";
import { uploadImageMulter } from "../../middlewares/cloudinaryUpload.middleware.js";

const router = express.Router();

router.use(authenticate, authorize(ROLES.MERCHANT));

router.post("/shops", createShopValidation, validateRequest, createShop);

// Merchant: get full shop detail for management (includes inactive + images)
router.get("/shops/:shopId", getMerchantShopDetail);

// Merchant creates/finds a car model (upsert by name+brand)
router.post("/models", createOrFindModel);

// Merchant creates/finds a year (upsert by year+model)
router.post("/years", createOrFindYear);

// Toggle model active/inactive
router.patch("/models/:modelId/status", toggleModelStatus);

// Toggle year active/inactive
router.patch("/years/:yearId/status", toggleYearStatus);

// Upload/replace year photo
router.patch("/years/:yearId/image", uploadImageMulter.single("image"), updateYearImage);

export default router;
