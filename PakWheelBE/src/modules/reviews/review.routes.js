// modules/reviews/review.routes.js
import express from "express";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { validateRequest } from "../../middlewares/validate.middleware.js";

import {
  createReview,
  listShopReviews,
  updateReview,
  deleteReview,
  getMyShopReview,
} from "./review.controller.js";

import {
  createReviewValidation,
  shopIdParamValidation,
  listShopReviewsValidation,
  updateReviewValidation,
  reviewIdParamValidation,
} from "../../validators/review.validators.js";

const router = express.Router();

// Create review (logged-in user only)
router.post("/", authenticate, validateRequest, createReview);

// Has the logged-in user reviewed this shop? (used to suppress review reminders)
router.get("/shop/:shopId/mine", authenticate, getMyShopReview);

// List reviews of a shop (public)
router.get(
  "/shop/:shopId",
  shopIdParamValidation,
  listShopReviewsValidation,
  validateRequest,
  listShopReviews
);

// Update review (owner only)
router.patch(
  "/:reviewId",
  authenticate,
  updateReviewValidation,
  validateRequest,
  updateReview
);

// Delete review (admin OR owner)
router.delete(
  "/:reviewId",
  authenticate,
  reviewIdParamValidation,
  validateRequest,
  deleteReview
);

export default router;