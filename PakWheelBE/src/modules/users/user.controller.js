// // modules/users/user.controller.js
// import User from "./user.model.js";

// /**
//  * GET /api/users/me
//  * Get current logged-in user profile
//  */
// export const getMyProfile = async (req, res) => {
//   try {
//     const user = req.user;

//     if (!user) {
//       return res.status(401).json({ message: "Authentication required" });
//     }

//     // Get fresh user data from database
//     const userData = await User.findById(user._id).select("-passwordHash");

//     if (!userData) {
//       return res.status(404).json({ message: "User not found" });
//     }

//     res.json({
//       user: {
//         id: userData._id,
//         fullName: userData.fullName,
//         lastName: userData.lastName || "",
//         email: userData.email,
//         phone: userData.phone || "",
//         location: userData.location || "",
//         role: userData.role,
//         status: userData.status,
//         isEmailVerified: userData.isEmailVerified,
//         lastLoginAt: userData.lastLoginAt,
//         createdAt: userData.createdAt,
//         updatedAt: userData.updatedAt,
//       },
//     });
//   } catch (err) {
//     console.error("getMyProfile error:", err);
//     res.status(500).json({ message: "Server error" });
//   }
// };

// /**
//  * PATCH /api/users/me
//  * Update current logged-in user profile
//  */
// export const updateMyProfile = async (req, res) => {
//   try {
//     const user = req.user;

//     if (!user) {
//       return res.status(401).json({ message: "Authentication required" });
//     }

//     const { fullName, lastName, phone, location } = req.body;

//     // Find user
//     const userData = await User.findById(user._id);

//     if (!userData) {
//       return res.status(404).json({ message: "User not found" });
//     }

//     // Update fields (only allowed fields)
//     if (fullName !== undefined) {
//       userData.fullName = fullName.trim();
//     }
//     if (lastName !== undefined) {
//       userData.lastName = lastName.trim();
//     }
//     if (phone !== undefined) {
//       userData.phone = phone.trim();
//     }
//     if (location !== undefined) {
//       userData.location = location.trim();
//     }

//     await userData.save();

//     res.json({
//       message: "Profile updated successfully",
//       user: {
//         id: userData._id,
//         fullName: userData.fullName,
//         lastName: userData.lastName || "",
//         email: userData.email,
//         phone: userData.phone || "",
//         location: userData.location || "",
//         role: userData.role,
//         status: userData.status,
//         isEmailVerified: userData.isEmailVerified,
//         lastLoginAt: userData.lastLoginAt,
//         createdAt: userData.createdAt,
//         updatedAt: userData.updatedAt,
//       },
//     });
//   } catch (err) {
//     console.error("updateMyProfile error:", err);
//     res.status(500).json({ message: "Server error" });
//   }
// };

// /**
//  * PATCH /api/users/me/password
//  * Change password for current logged-in user
//  */
// export const changePassword = async (req, res) => {
//   try {
//     const user = req.user;

//     if (!user) {
//       return res.status(401).json({ message: "Authentication required" });
//     }

//     const { currentPassword, newPassword, confirmNewPassword } = req.body;

//     // Validate inputs
//     if (!currentPassword || !newPassword || !confirmNewPassword) {
//       return res.status(400).json({ message: "All fields are required" });
//     }

//     if (newPassword !== confirmNewPassword) {
//       return res.status(400).json({ message: "New passwords do not match" });
//     }

//     if (newPassword.length < 6) {
//       return res.status(400).json({ 
//         message: "New password must be at least 6 characters" 
//       });
//     }

//     // Get user with password
//     const userData = await User.findById(user._id).select("+passwordHash");

//     if (!userData) {
//       return res.status(404).json({ message: "User not found" });
//     }

//     // Verify current password
//     const isMatch = await userData.comparePassword(currentPassword);

//     if (!isMatch) {
//       return res.status(400).json({ message: "Current password is incorrect" });
//     }

//     // Hash new password and save
//     userData.passwordHash = await User.hashPassword(newPassword);
//     await userData.save();

//     res.json({ message: "Password changed successfully" });
//   } catch (err) {
//     console.error("changePassword error:", err);
//     res.status(500).json({ message: "Server error" });
//   }
// };

// /**
//  * DELETE /api/users/me
//  * Delete current user account (soft delete or hard delete)
//  */
// export const deleteMyAccount = async (req, res) => {
//   try {
//     const user = req.user;

//     if (!user) {
//       return res.status(401).json({ message: "Authentication required" });
//     }

//     const { password } = req.body;

//     if (!password) {
//       return res.status(400).json({ 
//         message: "Password is required to delete account" 
//       });
//     }

//     // Get user with password
//     const userData = await User.findById(user._id).select("+passwordHash");

//     if (!userData) {
//       return res.status(404).json({ message: "User not found" });
//     }

//     // Verify password
//     const isMatch = await userData.comparePassword(password);

//     if (!isMatch) {
//       return res.status(400).json({ message: "Password is incorrect" });
//     }

//     // Option 1: Soft delete (mark as deleted)
//     // userData.status = "deleted";
//     // userData.email = `deleted_${Date.now()}_${userData.email}`;
//     // await userData.save();

//     // Option 2: Hard delete
//     await User.findByIdAndDelete(user._id);

//     res.json({ message: "Account deleted successfully" });
//   } catch (err) {
//     console.error("deleteMyAccount error:", err);
//     res.status(500).json({ message: "Server error" });
//   }
// };



// src/modules/users/user.controller.js
import User, { INCLUDE_HIDDEN } from "./user.model.js";
import Shop from "../shops/shop.model.js";
import { ROLES } from "../../utils/roles.js";
import { deleteShopCloudinaryFiles } from "../shops/shop.controller.js";
import { recalcShopRatings } from "../reviews/review.controller.js";
import { deleteShopDependents, deleteUserActivity, runInTransaction } from "../../utils/shopCascade.js";
import {
  deleteFromCloudinary,
} from "../../services/cloudinary.service.js";

/**
 * Validate profile update data
 */
const validateProfileUpdate = (data) => {
  const errors = [];

  if (data.fullName !== undefined) {
    const fullName = String(data.fullName || "").trim();
    if (fullName.length < 2) {
      errors.push("Full name must be at least 2 characters");
    }
    if (fullName.length > 50) {
      errors.push("Full name must not exceed 50 characters");
    }
  }

  if (data.lastName !== undefined) {
    const lastName = String(data.lastName || "").trim();
    if (lastName.length > 50) {
      errors.push("Last name must not exceed 50 characters");
    }
  }

  if (data.phone !== undefined) {
    const phone = String(data.phone || "").trim();
    if (phone && !/^\+?[0-9]+$/.test(phone)) {
      errors.push("Phone must contain only digits (optional leading +)");
    }
    if (phone && (phone.length < 7 || phone.length > 20)) {
      errors.push("Phone must be between 7 and 20 characters");
    }
  }

  if (data.location !== undefined) {
    const location = String(data.location || "").trim();
    if (location.length > 200) {
      errors.push("Location must not exceed 200 characters");
    }
  }

  return errors;
};

/**
 * Get my profile
 * GET /api/users/me
 */
export const getMyProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).setOptions(INCLUDE_HIDDEN).select("-passwordHash");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    console.error("Get profile error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to get profile",
      error: error.message,
    });
  }
};

/**
 * Update my profile
 * PATCH /api/users/me
 */
export const updateMyProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { fullName, lastName, phone, location } = req.body;

    // ✅ Validate input
    const validationErrors = validateProfileUpdate(req.body);
    if (validationErrors.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Validation error",
        errors: validationErrors,
      });
    }

    // Build update object
    const updateData = {};
    
    if (fullName !== undefined && fullName !== null) {
      updateData.fullName = String(fullName).trim();
    }
    if (lastName !== undefined && lastName !== null) {
      updateData.lastName = String(lastName).trim();
    }
    if (phone !== undefined && phone !== null) {
      updateData.phone = String(phone).trim();
    }
    if (location !== undefined && location !== null) {
      updateData.location = String(location).trim();
    }

    // ✅ Handle avatar upload from Cloudinary middleware
    if (req.cloudinaryFiles?.avatar) {
      const user = await User.findById(userId).setOptions(INCLUDE_HIDDEN);

      // Delete old avatar from Cloudinary if exists
      if (user?.avatarPublicId) {
        try {
          await deleteFromCloudinary(user.avatarPublicId);
          console.log("Old avatar deleted:", user.avatarPublicId);
        } catch (deleteError) {
          console.error("Failed to delete old avatar:", deleteError);
        }
      }

      // Set new avatar URL and public ID
      updateData.avatar = req.cloudinaryFiles.avatar.url;
      updateData.avatarPublicId = req.cloudinaryFiles.avatar.publicId;
    }

    // Check if there's anything to update
    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields to update",
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $set: updateData },
      { new: true, runValidators: true }
    ).setOptions(INCLUDE_HIDDEN).select("-passwordHash");

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: updatedUser,
    });
  } catch (error) {
    console.error("Update profile error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update profile",
      error: error.message,
    });
  }
};

/**
 * Update avatar only
 * PATCH /api/users/me/avatar
 */
export const updateAvatar = async (req, res) => {
  try {
    const userId = req.user.id;

    // Check if file was uploaded
    if (!req.cloudinaryFiles?.avatar) {
      return res.status(400).json({
        success: false,
        message: "No avatar image provided",
      });
    }

    const user = await User.findById(userId).setOptions(INCLUDE_HIDDEN);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Delete old avatar from Cloudinary if exists
    if (user.avatarPublicId) {
      try {
        await deleteFromCloudinary(user.avatarPublicId);
        console.log("Old avatar deleted:", user.avatarPublicId);
      } catch (deleteError) {
        console.error("Failed to delete old avatar:", deleteError);
      }
    }

    // Update with new avatar
    user.avatar = req.cloudinaryFiles.avatar.url;
    user.avatarPublicId = req.cloudinaryFiles.avatar.publicId;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Avatar updated successfully",
      data: {
        avatar: user.avatar,
        avatarPublicId: user.avatarPublicId,
      },
    });
  } catch (error) {
    console.error("Update avatar error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update avatar",
      error: error.message,
    });
  }
};

/**
 * Delete avatar
 * DELETE /api/users/me/avatar
 */
export const deleteAvatar = async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await User.findById(userId).setOptions(INCLUDE_HIDDEN);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (!user.avatar) {
      return res.status(400).json({
        success: false,
        message: "No avatar to delete",
      });
    }

    // Delete from Cloudinary
    if (user.avatarPublicId) {
      try {
        await deleteFromCloudinary(user.avatarPublicId);
        console.log("Avatar deleted from Cloudinary:", user.avatarPublicId);
      } catch (deleteError) {
        console.error("Failed to delete from Cloudinary:", deleteError);
      }
    }

    // Remove from database
    user.avatar = null;
    user.avatarPublicId = null;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Avatar deleted successfully",
    });
  } catch (error) {
    console.error("Delete avatar error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete avatar",
      error: error.message,
    });
  }
};

/**
 * Change password
 * PATCH /api/users/me/password
 */
export const changePassword = async (req, res) => {
  try {
    const userId = req.user.id;
    const { currentPassword, newPassword } = req.body;

    // Get user with password
    const user = await User.findById(userId).setOptions(INCLUDE_HIDDEN).select("+passwordHash");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Verify current password
    const isMatch = await user.comparePassword(currentPassword);

    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect",
      });
    }

    // Hash new password
    user.passwordHash = await User.hashPassword(newPassword);
    await user.save();

    res.status(200).json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (error) {
    console.error("Change password error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to change password",
      error: error.message,
    });
  }
};

/**
 * Delete my account
 * DELETE /api/users/me
 */
export const deleteMyAccount = async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await User.findById(userId).setOptions(INCLUDE_HIDDEN);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Delete avatar from Cloudinary if exists
    if (user.avatarPublicId) {
      try {
        await deleteFromCloudinary(user.avatarPublicId);
      } catch (deleteError) {
        console.error("Failed to delete avatar:", deleteError);
      }
    }

    // Delete the user together with what belongs to them (one transaction
    // when supported, sequential otherwise):
    // - merchant: their shop(s) + shop analytics/reviews/reactions/inbox entries
    // - customer: their reviews and reactions (shop counters kept consistent)
    const isMerchant = user.role === ROLES.MERCHANT;
    const shops = isMerchant ? await Shop.find({ merchant: user._id }).lean() : [];
    const shopIds = shops.map((s) => s._id);
    const outcome = await runInTransaction(async (session) => {
      const opts = session ? { session } : {};
      let activity = null;
      if (isMerchant && shopIds.length) {
        await Shop.deleteMany({ _id: { $in: shopIds } }, opts);
        await deleteShopDependents(shopIds, { session });
      }
      if (!isMerchant) activity = await deleteUserActivity(user._id, { session });
      await User.deleteOne({ _id: user._id }, opts).setOptions(INCLUDE_HIDDEN);
      return { activity };
    });

    // After the DB commit: files and derived ratings (failures only logged)
    if (shops.length) {
      await Promise.allSettled(shops.map((s) => deleteShopCloudinaryFiles(s)));
    }
    const affected = outcome?.activity?.affectedShopIds || [];
    await Promise.allSettled(affected.map((id) => recalcShopRatings(id)));

    res.status(200).json({
      success: true,
      message: "Account deleted successfully",
    });
  } catch (error) {
    console.error("Delete account error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete account",
      error: error.message,
    });
  }
};

export default {
  getMyProfile,
  updateMyProfile,
  updateAvatar,
  deleteAvatar,
  changePassword,
  deleteMyAccount,
};
