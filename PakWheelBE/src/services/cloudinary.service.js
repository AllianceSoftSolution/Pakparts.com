// src/services/cloudinary.service.js
import cloudinary from '../config/cloudinary.js';
import streamifier from 'streamifier';

/**
 * Folder structure in Cloudinary:
 * - spare-parts/shops/{shopId}/front-photo
 * - spare-parts/shops/{shopId}/documents
 * - spare-parts/users/{userId}/avatar
 * - spare-parts/brands/{brandId}/logo
 * - spare-parts/merchants/{merchantId}/documents
 * - spare-parts/general
 */

const CLOUDINARY_FOLDERS = {
  SHOP_PHOTOS: 'spare-parts/shops',
  USER_AVATARS: 'spare-parts/users',
  BRAND_LOGOS: 'spare-parts/brands',
  MERCHANT_DOCS: 'spare-parts/merchants',
  GENERAL: 'spare-parts/general',
};

/**
 * Get resource type based on file mimetype
 */
const getResourceType = (mimetype) => {
  if (mimetype.startsWith('image/')) return 'image';
  if (mimetype.startsWith('video/')) return 'video';
  return 'raw'; // For PDFs, docs, etc.
};

/**
 * Get file format from mimetype
 */
const getFormatFromMimetype = (mimetype) => {
  const formats = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/gif': 'gif',
    'image/webp': 'webp',
    'image/svg+xml': 'svg',
    'application/pdf': 'pdf',
    'application/msword': 'doc',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
    'text/csv': 'csv',
    'application/vnd.ms-excel': 'xls',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  };
  return formats[mimetype] || 'unknown';
};

/**
 * Upload file buffer to Cloudinary
 * @param {Buffer} buffer - File buffer
 * @param {Object} options - Upload options
 * @returns {Promise<Object>} Cloudinary upload result
 */
export const uploadToCloudinary = (buffer, options = {}) => {
  return new Promise((resolve, reject) => {
    const {
      folder = CLOUDINARY_FOLDERS.GENERAL,
      resourceType = 'auto',
      publicId = null,
      transformation = null,
      tags = [],
    } = options;

    const uploadOptions = {
      folder,
      resource_type: resourceType,
      tags: ['spare-parts', ...tags],
      ...(publicId && { public_id: publicId }),
      ...(transformation && { transformation }),
    };

    const uploadStream = cloudinary.uploader.upload_stream(
      uploadOptions,
      (error, result) => {
        if (error) {
          console.error('Cloudinary upload error:', error);
          reject(error);
        } else {
          resolve(result);
        }
      }
    );

    streamifier.createReadStream(buffer).pipe(uploadStream);
  });
};

/**
 * Upload image with optimization
 */
export const uploadImage = async (buffer, options = {}) => {
  const {
    folder = CLOUDINARY_FOLDERS.GENERAL,
    width = 1200,
    height = 1200,
    crop = 'limit',
    quality = 'auto',
    format = 'auto',
    publicId = null,
    tags = [],
  } = options;

  const transformation = [
    { width, height, crop },
    { quality },
    { fetch_format: format },
  ];

  return uploadToCloudinary(buffer, {
    folder,
    resourceType: 'image',
    publicId,
    transformation,
    tags: ['image', ...tags],
  });
};

/**
 * Upload document (PDF, DOC, etc.)
 */
export const uploadDocument = async (buffer, options = {}) => {
  const {
    folder = CLOUDINARY_FOLDERS.GENERAL,
    publicId = null,
    tags = [],
  } = options;

  return uploadToCloudinary(buffer, {
    folder,
    resourceType: 'raw',
    publicId,
    tags: ['document', ...tags],
  });
};

/**
 * Upload any file (auto-detect type)
 */
export const uploadFile = async (file, options = {}) => {
  const { buffer, mimetype, originalname } = file;
  const resourceType = getResourceType(mimetype);
  
  const {
    folder = CLOUDINARY_FOLDERS.GENERAL,
    publicId = null,
    tags = [],
  } = options;

  // For images, apply optimization
  if (resourceType === 'image') {
    return uploadImage(buffer, { folder, publicId, tags });
  }

  // For documents and other files
  return uploadToCloudinary(buffer, {
    folder,
    resourceType: resourceType === 'raw' ? 'raw' : 'auto',
    publicId,
    tags: [getFormatFromMimetype(mimetype), ...tags],
  });
};

/**
 * Upload shop photo
 */
export const uploadShopPhoto = async (buffer, shopId, photoType = 'front') => {
  return uploadImage(buffer, {
    folder: `${CLOUDINARY_FOLDERS.SHOP_PHOTOS}/${shopId}`,
    tags: ['shop', photoType],
    width: 1200,
    height: 800,
    crop: 'fill',
  });
};

/**
 * Upload user avatar
 */
export const uploadUserAvatar = async (buffer, userId) => {
  return uploadImage(buffer, {
    folder: `${CLOUDINARY_FOLDERS.USER_AVATARS}/${userId}`,
    tags: ['avatar', 'user'],
    width: 400,
    height: 400,
    crop: 'fill',
  });
};

/**
 * Upload brand logo
 */
export const uploadBrandLogo = async (buffer, brandId) => {
  return uploadImage(buffer, {
    folder: `${CLOUDINARY_FOLDERS.BRAND_LOGOS}/${brandId}`,
    tags: ['logo', 'brand'],
    width: 500,
    height: 500,
    crop: 'fit',
  });
};

/**
 * Upload merchant document
 */
export const uploadMerchantDocument = async (buffer, merchantId, docType) => {
  return uploadDocument(buffer, {
    folder: `${CLOUDINARY_FOLDERS.MERCHANT_DOCS}/${merchantId}`,
    tags: ['merchant', 'document', docType],
  });
};

/**
 * Delete file from Cloudinary
 */
export const deleteFromCloudinary = async (publicId, resourceType = 'image') => {
  try {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
    });
    return result;
  } catch (error) {
    console.error('Cloudinary delete error:', error);
    throw error;
  }
};

/**
 * Delete multiple files from Cloudinary
 */
export const deleteMultipleFromCloudinary = async (publicIds, resourceType = 'image') => {
  try {
    const result = await cloudinary.api.delete_resources(publicIds, {
      resource_type: resourceType,
    });
    return result;
  } catch (error) {
    console.error('Cloudinary bulk delete error:', error);
    throw error;
  }
};

/**
 * Extract public ID from Cloudinary URL
 */
export const extractPublicId = (url) => {
  if (!url || typeof url !== 'string') return null;
  
  try {
    // URL format: https://res.cloudinary.com/{cloud}/image/upload/v{version}/{public_id}.{format}
    const regex = /\/v\d+\/(.+)\.\w+$/;
    const match = url.match(regex);
    return match ? match[1] : null;
  } catch (error) {
    console.error('Error extracting public ID:', error);
    return null;
  }
};

/**
 * Get optimized URL for an image
 */
export const getOptimizedUrl = (publicId, options = {}) => {
  const {
    width = 800,
    height = 600,
    crop = 'fill',
    quality = 'auto',
    format = 'auto',
  } = options;

  return cloudinary.url(publicId, {
    transformation: [
      { width, height, crop },
      { quality },
      { fetch_format: format },
    ],
  });
};

/**
 * Get thumbnail URL for an image
 */
export const getThumbnailUrl = (publicId, size = 200) => {
  return cloudinary.url(publicId, {
    transformation: [
      { width: size, height: size, crop: 'fill' },
      { quality: 'auto' },
      { fetch_format: 'auto' },
    ],
  });
};



export default {
  uploadToCloudinary,
  uploadImage,
  uploadDocument,
  uploadFile,
  uploadShopPhoto,
  uploadUserAvatar,
  uploadBrandLogo,
  uploadMerchantDocument,
  deleteFromCloudinary,
  deleteMultipleFromCloudinary,
  extractPublicId,
  getOptimizedUrl,
  getThumbnailUrl,
  CLOUDINARY_FOLDERS,
};