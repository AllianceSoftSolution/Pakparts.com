import express from "express";
import {
  login,
  registerUser,
  registerMerchant,
  googleAuth,
  mobileGoogleAuth,
  mobileAppleAuth,
  forgotPassword,
  verifyOtp,
  resetPassword,
  updatePushToken,
  clearPushToken,
} from "./auth.controller.js";
import { validateRequest } from "../../middlewares/validate.middleware.js";
import {
  loginValidation,
  registerUserValidation,
  registerMerchantValidation,
  googleAuthValidation,
} from "../../validators/auth.validator.js";
import { uploadMerchantDocs } from "../../middlewares/upload.middleware.js";
import { authenticate, optionalAuthenticate } from "../../middlewares/auth.middleware.js";
import multer from "multer";
const router = express.Router();

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max per file
  },
  fileFilter: (req, file, cb) => {
    // Accept images and PDFs
    const allowedMimes = [
      "image/jpeg",
      "image/png",
      "image/gif",
      "image/webp",
      "application/pdf",
    ];
    
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Invalid file type: ${file.mimetype}`), false);
    }
  },
});

// Merchant document fields
const merchantDocsUpload = upload.fields([
  { name: "tradeLicense", maxCount: 5 },
  { name: "nationalId", maxCount: 5 },
  { name: "shopFrontPhoto", maxCount: 5 },
]);

router.post(
  "/register/merchant",
  optionalAuthenticate,
  merchantDocsUpload,
  registerMerchant
);

router.post(
  "/register/user",
  registerUserValidation,
  validateRequest,
  registerUser
);

/**
 * Register Merchant
 * 
 * Supports two modes:
 * 1. Mobile App: multipart/form-data with file uploads
 * 2. Admin Panel: JSON with pre-uploaded file URLs
 * 
 * optionalAuthenticate: Checks for admin token but doesn't require it
 */
router.post(
  "/register/merchant",
  optionalAuthenticate,        // Check if admin is creating
  uploadMerchantDocs,          // Handle file uploads (if any)
  registerMerchantValidation,
  validateRequest,
  registerMerchant
);

router.post("/login", loginValidation, validateRequest, login);

// router.post("/google", googleAuthValidation, validateRequest, googleAuth);
router.post("/google", googleAuthValidation, validateRequest, googleAuth);

// Mobile Social Auth (Google + Apple)
router.post("/mobile/google", mobileGoogleAuth);
router.post("/mobile/apple", mobileAppleAuth);

// OTP-based password reset
router.post("/forgot-password", forgotPassword);
router.post("/verify-otp", verifyOtp);
router.post("/reset-password", resetPassword);

// Store/update Expo push token for the logged-in user
router.post('/push-token', authenticate, updatePushToken);
router.delete('/push-token', authenticate, clearPushToken);

export default router;