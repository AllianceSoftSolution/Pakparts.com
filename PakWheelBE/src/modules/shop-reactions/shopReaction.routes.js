import express from "express";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { validateRequest } from "../../middlewares/validate.middleware.js";

import { reactToShop, getMyShopReaction } from "./shopReaction.controller.js";
import {
  reactToShopValidation,
  shopIdParamValidation,
} from "../../validators/shopReaction.validators.js";

const router = express.Router();

// user reacts (toggle/switch)
router.post(
  "/:shopId",
  authenticate,
  reactToShopValidation,
  validateRequest,
  reactToShop
);

// get current user reaction
router.get(
  "/:shopId/me",
  authenticate,
  shopIdParamValidation,
  validateRequest,
  getMyShopReaction
);

export default router;