// // src/routes/uploadRoutes.js
// import express from "express";
// import uploadAny from "../../middlewares/upload.js";
// import { uploadSingleFile } from "./upload.controller.js";
// import { authenticate } from "../../middlewares/auth.middleware.js"; // if you want upload only for logged-in users

// const router = express.Router();

// // POST /api/upload/file  (field name: "file")
// router.post("/file", authenticate, uploadAny.single("file"), uploadSingleFile);

// export default router;


// src/routes/upload.routes.js
import express from 'express';
import {
  uploadImage,
  uploadImages,
  uploadDocument,
  uploadFile,
  uploadFiles,
  deleteFile,
  getOptimizedImageUrl,
} from '../uploadMedia/upload.controller.js';
import {
  uploadSingleImageMiddleware,
  uploadMultipleImagesMiddleware,
  uploadSingleDocumentMiddleware,
  uploadSingleFileMiddleware,
  uploadMultipleFilesMiddleware,
} from '../../middlewares/cloudinaryUpload.middleware.js';
import { authenticate } from '../../middlewares/auth.middleware.js';

const router = express.Router();

// ═══════════════════════════════════════════════════════════
// PUBLIC ROUTES (or add authenticate middleware for protected)
// ═══════════════════════════════════════════════════════════

/**
 * @route   POST /api/upload/image
 * @desc    Upload single image
 * @access  Public (add authenticate for protected)
 */
router.post('/image', uploadSingleImageMiddleware, uploadImage);

/**
 * @route   POST /api/upload/images
 * @desc    Upload multiple images (max 10)
 * @access  Public
 */
router.post('/images', uploadMultipleImagesMiddleware, uploadImages);

/**
 * @route   POST /api/upload/document
 * @desc    Upload single document (PDF, DOC, etc.)
 * @access  Public
 */
router.post('/document', uploadSingleDocumentMiddleware, uploadDocument);

/**
 * @route   POST /api/upload/file
 * @desc    Upload any single file
 * @access  Public
 */
router.post('/file', uploadSingleFileMiddleware, uploadFile);

/**
 * @route   POST /api/upload/files
 * @desc    Upload multiple files (max 10)
 * @access  Public
 */
router.post('/files', uploadMultipleFilesMiddleware, uploadFiles);

/**
 * @route   DELETE /api/upload/file
 * @desc    Delete a file from Cloudinary
 * @access  Protected
 */
router.delete('/file', authenticate, deleteFile);

/**
 * @route   POST /api/upload/optimize
 * @desc    Get optimized URL for an image
 * @access  Public
 */
router.post('/optimize', getOptimizedImageUrl);

export default router;