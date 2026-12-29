// // src/controllers/uploadController.js
// export const uploadSingleFile = (req, res) => {
//   if (!req.file) {
//     return res.status(400).json({ message: "File is required." });
//   }

//   const url = `/uploads/general/${req.file.filename}`; // this will be served statically
//   res.status(201).json({ url });
// };

// src/controllers/upload.controller.js
import {
  deleteFromCloudinary,
  extractPublicId,
  getOptimizedUrl,
  getThumbnailUrl,
} from '../../services/cloudinary.service.js';

/**
 * Upload single image
 * POST /api/upload/image
 */
export const uploadImage = async (req, res) => {
  try {
    if (!req.cloudinaryFiles?.image) {
      return res.status(400).json({
        success: false,
        message: 'No image file provided',
      });
    }

    const file = req.cloudinaryFiles.image;

    res.status(200).json({
      success: true,
      message: 'Image uploaded successfully',
      data: file,
    });
  } catch (error) {
    console.error('Upload image error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload image',
      error: error.message,
    });
  }
};

/**
 * Upload multiple images
 * POST /api/upload/images
 */
export const uploadImages = async (req, res) => {
  try {
    if (!req.cloudinaryFiles?.files || req.cloudinaryFiles.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No image files provided',
      });
    }

    const files = req.cloudinaryFiles.files;

    res.status(200).json({
      success: true,
      message: `${files.length} images uploaded successfully`,
      data: files,
    });
  } catch (error) {
    console.error('Upload images error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload images',
      error: error.message,
    });
  }
};

/**
 * Upload single document
 * POST /api/upload/document
 */
export const uploadDocument = async (req, res) => {
  try {
    if (!req.cloudinaryFiles?.document) {
      return res.status(400).json({
        success: false,
        message: 'No document file provided',
      });
    }

    const file = req.cloudinaryFiles.document;

    res.status(200).json({
      success: true,
      message: 'Document uploaded successfully',
      data: file,
    });
  } catch (error) {
    console.error('Upload document error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload document',
      error: error.message,
    });
  }
};

/**
 * Upload any file
 * POST /api/upload/file
 */
export const uploadFile = async (req, res) => {
  try {
    if (!req.cloudinaryFiles?.file) {
      return res.status(400).json({
        success: false,
        message: 'No file provided',
      });
    }

    const file = req.cloudinaryFiles.file;

    res.status(200).json({
      success: true,
      message: 'File uploaded successfully',
      data: file,
    });
  } catch (error) {
    console.error('Upload file error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload file',
      error: error.message,
    });
  }
};

/**
 * Upload multiple files
 * POST /api/upload/files
 */
export const uploadFiles = async (req, res) => {
  try {
    if (!req.cloudinaryFiles?.files || req.cloudinaryFiles.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No files provided',
      });
    }

    const files = req.cloudinaryFiles.files;

    res.status(200).json({
      success: true,
      message: `${files.length} files uploaded successfully`,
      data: files,
    });
  } catch (error) {
    console.error('Upload files error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload files',
      error: error.message,
    });
  }
};

/**
 * Delete a file
 * DELETE /api/upload/file
 */
export const deleteFile = async (req, res) => {
  try {
    const { url, publicId } = req.body;

    if (!url && !publicId) {
      return res.status(400).json({
        success: false,
        message: 'Please provide either url or publicId',
      });
    }

    const idToDelete = publicId || extractPublicId(url);

    if (!idToDelete) {
      return res.status(400).json({
        success: false,
        message: 'Could not extract public ID from URL',
      });
    }

    const result = await deleteFromCloudinary(idToDelete);

    res.status(200).json({
      success: true,
      message: 'File deleted successfully',
      data: result,
    });
  } catch (error) {
    console.error('Delete file error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete file',
      error: error.message,
    });
  }
};

/**
 * Get optimized URL
 * POST /api/upload/optimize
 */
export const getOptimizedImageUrl = async (req, res) => {
  try {
    const { url, width, height, crop, quality } = req.body;

    if (!url) {
      return res.status(400).json({
        success: false,
        message: 'Please provide image URL',
      });
    }

    const publicId = extractPublicId(url);

    if (!publicId) {
      return res.status(400).json({
        success: false,
        message: 'Could not extract public ID from URL',
      });
    }

    const optimizedUrl = getOptimizedUrl(publicId, {
      width: width || 800,
      height: height || 600,
      crop: crop || 'fill',
      quality: quality || 'auto',
    });

    const thumbnailUrl = getThumbnailUrl(publicId, 200);

    res.status(200).json({
      success: true,
      data: {
        original: url,
        optimized: optimizedUrl,
        thumbnail: thumbnailUrl,
      },
    });
  } catch (error) {
    console.error('Get optimized URL error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get optimized URL',
      error: error.message,
    });
  }
};

export default {
  uploadImage,
  uploadImages,
  uploadDocument,
  uploadFile,
  uploadFiles,
  deleteFile,
  getOptimizedImageUrl,
};