// // modules/users/user.routes.js
// import express from "express";
// import { authenticate } from "../../middlewares/auth.middleware.js";
// import {
//   getMyProfile,
//   updateMyProfile,
//   changePassword,
//   deleteMyAccount,
// } from "./user.controller.js";
// import {
//   updateProfileValidation,
//   changePasswordValidation,
// } from "../../validators/user.validator.js";
// import { validateRequest } from "../../middlewares/validate.middleware.js";

// const router = express.Router();

// // All routes require authentication
// router.use(authenticate);

// // Get my profile
// router.get("/me", getMyProfile);

// // Update my profile
// router.patch("/me", updateProfileValidation, validateRequest, updateMyProfile);

// // Change password
// router.patch(
//   "/me/password",
//   changePasswordValidation,
//   validateRequest,
//   changePassword
// );

// // Delete account
// router.delete("/me", deleteMyAccount);

// export default router;


// src/modules/users/user.routes.js
import express from "express";
import { authenticate } from "../../middlewares/auth.middleware.js";
import {
  getMyProfile,
  updateMyProfile,
  updateAvatar,
  deleteAvatar,
  changePassword,
  deleteMyAccount,
} from "./user.controller.js";
import {
  changePasswordValidation,
} from "../../validators/user.validator.js";
import { validateRequest } from "../../middlewares/validate.middleware.js";
import { uploadUserAvatarMiddleware } from "../../middlewares/cloudinaryUpload.middleware.js";

const router = express.Router();

// All routes require authentication
router.use(authenticate);

/**
 * @route   GET /api/users/me
 * @desc    Get my profile
 * @access  Private
 */
router.get("/me", getMyProfile);

/**
 * @route   PATCH /api/users/me
 * @desc    Update my profile (including avatar)
 * @access  Private
 * @body    fullName, lastName, phone, location, avatar (file)
 * 
 * ✅ Note: Removed validation middleware - will validate in controller
 * Because multer needs to parse FormData first before validation can access req.body
 */
router.patch(
  "/me",
  uploadUserAvatarMiddleware,
  updateMyProfile  // ✅ Validation happens inside controller now
);

/**
 * @route   PATCH /api/users/me/avatar
 * @desc    Update avatar only
 * @access  Private
 * @body    avatar (file)
 */
router.patch("/me/avatar", uploadUserAvatarMiddleware, updateAvatar);

/**
 * @route   DELETE /api/users/me/avatar
 * @desc    Delete avatar
 * @access  Private
 */
router.delete("/me/avatar", deleteAvatar);

/**
 * @route   PATCH /api/users/me/password
 * @desc    Change password
 * @access  Private
 * @body    currentPassword, newPassword
 */
router.patch(
  "/me/password",
  changePasswordValidation,
  validateRequest,
  changePassword
);

/**
 * @route   DELETE /api/users/me
 * @desc    Delete my account
 * @access  Private
 */
router.delete("/me", deleteMyAccount);

export default router;