// modules/shops/shop.routes.js
import express from "express";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { validateRequest } from "../../middlewares/validate.middleware.js";

import {
  createShop,
  getNearbyShops,
  getMyShops,
  getShopById,
  updateShop,
  deleteShop,
  getPopularShops,
  listShops,
  getShopsByBrand, 
  getAreasByBrand,   
} from "./shop.controller.js";

import {
  trackButtonClick,
  getShopAnalytics,
} from "./shopAnalytics.controller.js";

import {
  createShopValidation,
  updateShopValidation,
  shopIdParamValidation,
  nearbyShopsValidation,
  listShopsValidation
} from "../../validators/shop.validator.js";
import { uploadMerchantDocs } from "../../middlewares/upload.middleware.js";

const router = express.Router();

/**
 * Public routes
 */

// ✅ List all shops with optional filters
// GET /api/shops?page=&limit=&search=&brandId=&industrialAreaId=&status=

router.get("/", listShopsValidation, validateRequest, listShops);
router.get("/popular", getPopularShops);
router.get("/nearby", nearbyShopsValidation, validateRequest, getNearbyShops);
router.get("/by-brand", getShopsByBrand);
router.get("/areas", getAreasByBrand);
router.get("/me", authenticate, getMyShops);
router.get("/:shopId", shopIdParamValidation, validateRequest, getShopById);


/**
 * Merchant routes
 */

router.post("/", authenticate, createShopValidation, validateRequest, createShop);

router.patch(
  "/:shopId",
  authenticate,
  updateShopValidation,
  uploadMerchantDocs,
  validateRequest,
  updateShop
);

router.delete(
  "/:shopId",
  authenticate,
  shopIdParamValidation,
  validateRequest,
  deleteShop
);

/**
 * Analytics - PUBLIC ENDPOINTS ONLY
 * Admin analytics are in admin.routes.js
 */

// Track button clicks (public - no auth required)
// POST /api/shops/:shopId/analytics/track
router.post(
  "/:shopId/analytics/track",
  shopIdParamValidation,
  validateRequest,
  trackButtonClick
);

// 📊 Get analytics for a shop (optional auth - MUST come last)
// GET /api/shops/:shopId/analytics
router.get(
  "/:shopId/analytics",
  shopIdParamValidation,
  validateRequest,
  getShopAnalytics
);

export default router;