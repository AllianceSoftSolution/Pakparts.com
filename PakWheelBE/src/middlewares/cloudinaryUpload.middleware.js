// src/middlewares/cloudinaryUpload.middleware.js
import multer from 'multer';
import {
  uploadFile,
  uploadImage,
  uploadDocument,
  uploadShopPhoto,
  uploadUserAvatar,
  uploadBrandLogo,
  uploadMerchantDocument,
  deleteFromCloudinary,
  extractPublicId,
} from '../services/cloudinary.service.js';

// ═══════════════════════════════════════════════════════════
// MULTER CONFIGURATION (Memory Storage for Cloudinary)
// ═══════════════════════════════════════════════════════════

// Store files in memory (buffer) instead of disk
const memoryStorage = multer.memoryStorage();

// Allowed file types
const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/svg+xml',
];

const ALLOWED_DOCUMENT_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/csv',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

const ALLOWED_ALL_TYPES = [...ALLOWED_IMAGE_TYPES, ...ALLOWED_DOCUMENT_TYPES];

// File filter factory
const createFileFilter = (allowedTypes) => (req, file, cb) => {
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new Error(
        `Invalid file type: ${file.mimetype}. Allowed types: ${allowedTypes.join(', ')}`
      ),
      false
    );
  }
};

// ═══════════════════════════════════════════════════════════
// MULTER INSTANCES
// ═══════════════════════════════════════════════════════════

// For images only
export const uploadImageMulter = multer({
  storage: memoryStorage,
  fileFilter: createFileFilter(ALLOWED_IMAGE_TYPES),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
});

// For documents only
export const uploadDocumentMulter = multer({
  storage: memoryStorage,
  fileFilter: createFileFilter(ALLOWED_DOCUMENT_TYPES),
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB
});

// For any file type
export const uploadAnyMulter = multer({
  storage: memoryStorage,
  fileFilter: createFileFilter(ALLOWED_ALL_TYPES),
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB
});

// ═══════════════════════════════════════════════════════════
// CLOUDINARY UPLOAD MIDDLEWARE FACTORY
// ═══════════════════════════════════════════════════════════

/**
 * Process uploaded files and upload to Cloudinary
 * Attaches Cloudinary URLs to req.cloudinaryFiles
 */
export const processCloudinaryUpload = (uploadType = 'general') => {
  return async (req, res, next) => {
    try {
      // Skip if no files
      if (!req.file && !req.files) {
        return next();
      }

      req.cloudinaryFiles = {};

      // Handle single file upload (req.file)
      if (req.file) {
        const result = await uploadFileToCloudinary(req.file, uploadType, req);
        req.cloudinaryFiles[req.file.fieldname] = result;
      }

      // Handle multiple files upload (req.files)
      if (req.files) {
        // req.files can be an object (from .fields()) or array (from .array())
        if (Array.isArray(req.files)) {
          // From .array()
          const results = await Promise.all(
            req.files.map((file) => uploadFileToCloudinary(file, uploadType, req))
          );
          req.cloudinaryFiles.files = results;
        } else {
          // From .fields() - object with field names as keys
          for (const fieldName of Object.keys(req.files)) {
            const files = req.files[fieldName];
            if (files && files.length > 0) {
              if (files.length === 1) {
                req.cloudinaryFiles[fieldName] = await uploadFileToCloudinary(
                  files[0],
                  uploadType,
                  req
                );
              } else {
                req.cloudinaryFiles[fieldName] = await Promise.all(
                  files.map((file) => uploadFileToCloudinary(file, uploadType, req))
                );
              }
            }
          }
        }
      }

      next();
    } catch (error) {
      console.error('Cloudinary upload middleware error:', error);
      return res.status(500).json({
        success: false,
        message: 'File upload failed',
        error: error.message,
      });
    }
  };
};

/**
 * Helper to upload a single file based on type
 */
const uploadFileToCloudinary = async (file, uploadType, req) => {
  const { buffer, mimetype, originalname } = file;

  let result;

  switch (uploadType) {
    case 'shop-photo':
      const shopId = req.params.shopId || req.body.shopId || 'temp';
      result = await uploadShopPhoto(buffer, shopId, 'front');
      break;

    case 'user-avatar':
      const userId = req.params.userId || req.user?.id || 'temp';
      result = await uploadUserAvatar(buffer, userId);
      break;

    case 'brand-logo':
      const brandId = req.params.brandId || req.body.brandId || 'temp';
      result = await uploadBrandLogo(buffer, brandId);
      break;

    case 'merchant-doc':
      const merchantId = req.params.merchantId || req.user?.id || 'temp';
      const docType = file.fieldname || 'document';
      result = await uploadMerchantDocument(buffer, merchantId, docType);
      break;

    case 'image':
      result = await uploadImage(buffer, { tags: ['uploaded'] });
      break;

    case 'document':
      result = await uploadDocument(buffer, { tags: ['uploaded'] });
      break;

    default:
      result = await uploadFile(file, { tags: ['uploaded'] });
  }

  return {
    url: result.secure_url,
    publicId: result.public_id,
    format: result.format,
    size: result.bytes,
    width: result.width || null,
    height: result.height || null,
    resourceType: result.resource_type,
    originalName: originalname,
  };
};

// ═══════════════════════════════════════════════════════════
// PRE-CONFIGURED MIDDLEWARE COMBINATIONS
// ═══════════════════════════════════════════════════════════

/**
 * Upload single shop photo
 * Usage: router.post('/shop/:shopId/photo', uploadShopPhotoMiddleware, controller)
 */
export const uploadShopPhotoMiddleware = [
  uploadImageMulter.single('shopFrontPhoto'),
  processCloudinaryUpload('shop-photo'),
];

/**
 * Upload user avatar
 * Usage: router.post('/user/avatar', uploadUserAvatarMiddleware, controller)
 */

export const uploadUserAvatarMiddleware = [
  uploadImageMulter.single('avatar'),  // Field name must be 'avatar'
  processCloudinaryUpload('user-avatar'),
];

/**
 * Upload brand logo
 * Usage: router.post('/brand/:brandId/logo', uploadBrandLogoMiddleware, controller)
 */
export const uploadBrandLogoMiddleware = [
  uploadImageMulter.single('logo'),
  processCloudinaryUpload('brand-logo'),
];

/**
 * Upload merchant documents (trade license, national ID, shop photo)
 * Usage: router.post('/merchant/documents', uploadMerchantDocsMiddleware, controller)
 */
export const uploadMerchantDocsMiddleware = [
  uploadAnyMulter.fields([
    { name: 'tradeLicense', maxCount: 1 },
    { name: 'nationalId', maxCount: 1 },
    { name: 'shopFrontPhoto', maxCount: 1 },
  ]),
  processCloudinaryUpload('merchant-doc'),
];

/**
 * Upload single image
 * Usage: router.post('/upload/image', uploadSingleImageMiddleware, controller)
 */
export const uploadSingleImageMiddleware = [
  uploadImageMulter.single('image'),
  processCloudinaryUpload('image'),
];

/**
 * Upload multiple images
 * Usage: router.post('/upload/images', uploadMultipleImagesMiddleware, controller)
 */
export const uploadMultipleImagesMiddleware = [
  uploadImageMulter.array('images', 10),
  processCloudinaryUpload('image'),
];

/**
 * Upload single document
 * Usage: router.post('/upload/document', uploadSingleDocumentMiddleware, controller)
 */
export const uploadSingleDocumentMiddleware = [
  uploadDocumentMulter.single('document'),
  processCloudinaryUpload('document'),
];

/**
 * Upload any single file
 * Usage: router.post('/upload/file', uploadSingleFileMiddleware, controller)
 */
export const uploadSingleFileMiddleware = [
  uploadAnyMulter.single('file'),
  processCloudinaryUpload('general'),
];

/**
 * Upload any multiple files
 * Usage: router.post('/upload/files', uploadMultipleFilesMiddleware, controller)
 */
export const uploadMultipleFilesMiddleware = [
  uploadAnyMulter.array('files', 10),
  processCloudinaryUpload('general'),
];

// ═══════════════════════════════════════════════════════════
// UTILITY MIDDLEWARE
// ═══════════════════════════════════════════════════════════

/**
 * Delete old file from Cloudinary when updating
 * Usage: router.put('/shop/:shopId/photo', deleteOldFileMiddleware('shopFrontPhoto'), uploadShopPhotoMiddleware, controller)
 */
export const deleteOldFileMiddleware = (fieldName) => {
  return async (req, res, next) => {
    try {
      // Get the old URL from the database (you need to fetch it based on your logic)
      const oldUrl = req.body[`old${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)}`];
      
      if (oldUrl && oldUrl.includes('cloudinary')) {
        const publicId = extractPublicId(oldUrl);
        if (publicId) {
          await deleteFromCloudinary(publicId);
          console.log(`Deleted old file: ${publicId}`);
        }
      }
      
      next();
    } catch (error) {
      console.error('Error deleting old file:', error);
      // Don't fail the request, just continue
      next();
    }
  };
};

export default {
  uploadImageMulter,
  uploadDocumentMulter,
  uploadAnyMulter,
  processCloudinaryUpload,
  uploadShopPhotoMiddleware,
  uploadUserAvatarMiddleware,
  uploadBrandLogoMiddleware,
  uploadMerchantDocsMiddleware,
  uploadSingleImageMiddleware,
  uploadMultipleImagesMiddleware,
  uploadSingleDocumentMiddleware,
  uploadSingleFileMiddleware,
  uploadMultipleFilesMiddleware,
  deleteOldFileMiddleware,
};