// modules/shops/shop.controller.js
import mongoose from "mongoose";
import Shop from "./shop.model.js";
import { ROLES } from "../../utils/roles.js";
import User from "../users/user.model.js";
import { deleteFromCloudinary, extractPublicId } from "../../services/cloudinary.service.js";
import {
  SHOP_DOC_CATEGORIES,
  getAllShopDocumentUrls,
  getCategoryUrls,
  readCategoryUrlsFromBody,
  categoryWriteFields,
} from "../../utils/shopDocuments.js";
import { deleteShopDependents } from "../../utils/shopCascade.js";
import { notifyAdmins } from "../admin-notifications/adminNotification.service.js";

/**
 * Helpers
 */
const parseLocation = (location) => {
  let loc = location;

  if (typeof loc === "string") {
    try {
      loc = JSON.parse(loc);
    } catch {
      return { error: "Invalid location payload." };
    }
  }

  if (
    !loc ||
    typeof loc.lat !== "number" ||
    typeof loc.lng !== "number" ||
    Number.isNaN(loc.lat) ||
    Number.isNaN(loc.lng)
  ) {
    return { error: "Location coordinates are invalid." };
  }

  return { loc };
};

const toObjectIdArray = (arr) =>
  (arr || []).map((id) => new mongoose.Types.ObjectId(id));

/**
 * Helper: Delete Cloudinary file if it's a Cloudinary URL
 * @param {string} url - The file URL to check and delete
 * @returns {Promise<boolean>} - Whether deletion was attempted
 */
const deleteCloudinaryFile = async (url) => {
  if (!url || typeof url !== "string") return false;
  
  // Only delete if it's a Cloudinary URL
  if (!url.includes("cloudinary.com") && !url.includes("res.cloudinary.com")) {
    return false;
  }

  try {
    const publicId = extractPublicId(url);
    if (publicId) {
      await deleteFromCloudinary(publicId);
      console.log(`Deleted Cloudinary file: ${publicId}`);
      return true;
    }
  } catch (err) {
    console.error(`Failed to delete Cloudinary file: ${url}`, err.message);
  }
  return false;
};

/**
 * Helper: Delete all shop documents from Cloudinary
 * @param {Object} shop - Shop document with file URLs
 */
export const deleteShopCloudinaryFiles = async (shop) => {
  // every file of every category (single legacy fields + multi-file arrays)
  const filesToDelete = getAllShopDocumentUrls(shop);

  const deletePromises = filesToDelete.map(deleteCloudinaryFile);
  await Promise.allSettled(deletePromises);
};

/**
 * Merchant/Admin create shop
 * - Merchant creates for himself
 * - Admin creates for a specified merchant
 * 
 * Supports both:
 * - Pre-uploaded Cloudinary URLs (from Admin Panel)
 * - Legacy file paths (backward compatibility)
 */
export const createShop = async (req, res) => {
  try {
    const actor = req.user;

    // Admin OR Merchant can create
    if (![ROLES.MERCHANT, ROLES.ADMIN, ROLES.SUB_ADMIN].includes(actor.role)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const {
      merchantId, // Required when admin creates
      shopName,
      businessType,
      shortShopDescription,
      shortDescription,
      fullAddress,
      industrialAreaName,
      contactPhone,
      location,
      brandIds,
      industrialAreaIds,
      modelIds,
      yearIds,

      // Document URLs (pre-uploaded to Cloudinary)
      tradeLicense,
      nationalId,
      shopFrontPhoto,

      // Admin-only optional controls
      status,
      documentationStatus,
      isMostPopular,
    } = req.body;

    // Resolve owner merchant
    let ownerMerchantId = null;

    if (actor.role === ROLES.MERCHANT) {
      // Merchant creates for himself only
      // ✅ ALLOW pending merchants to create shops (they'll need admin approval)
      // if (actor.status && actor.status !== "active") {
      //   return res.status(403).json({
      //     message: `Merchant account is ${actor.status}. Cannot create shops.`,
      //   });
      // }
      ownerMerchantId = actor._id;
    } else if ([ROLES.ADMIN, ROLES.SUB_ADMIN].includes(actor.role)) {
      // Admin must specify merchantId
      if (!merchantId) {
        return res.status(400).json({ 
          message: "merchantId is required for admin shop creation." 
        });
      }

      const merchantUser = await User.findById(merchantId).select("role status");
      if (!merchantUser) {
        return res.status(404).json({ message: "Selected merchant not found." });
      }
      if (merchantUser.role !== ROLES.MERCHANT) {
        return res.status(400).json({ 
          message: "Selected owner must be a merchant." 
        });
      }

      ownerMerchantId = merchantUser._id;
    }

    // Location parse
    const { loc, error } = parseLocation(location);
    if (error) return res.status(400).json({ message: error });

    // Brands required (min 1)
    const brandsArray = Array.isArray(brandIds) ? brandIds : [];
    if (brandsArray.length < 1) {
      return res.status(400).json({ 
        message: "At least one brand is required." 
      });
    }

    // Validate required documents for admin
    // (each category accepts a single URL or an array of URLs)
    const createDocUrls = Object.fromEntries(
      SHOP_DOC_CATEGORIES.map((c) => [c.field, readCategoryUrlsFromBody(req.body, c).urls])
    );
    if ([ROLES.ADMIN, ROLES.SUB_ADMIN].includes(actor.role)) {
      for (const c of SHOP_DOC_CATEGORIES) {
        if (!createDocUrls[c.field].length) {
          return res.status(400).json({ message: `${c.label} is required.` });
        }
      }
    }

    // Admin-only fields (merchants cannot set these)
    const finalStatus =
      [ROLES.ADMIN, ROLES.SUB_ADMIN].includes(actor.role) && status ? status : "pending";

    const finalDocStatus =
      [ROLES.ADMIN, ROLES.SUB_ADMIN].includes(actor.role) && documentationStatus
        ? documentationStatus
        : "unverified";

    const finalMostPopular =
      [ROLES.ADMIN, ROLES.SUB_ADMIN].includes(actor.role) ? !!isMostPopular : false;

    const shop = await Shop.create({
      merchant: ownerMerchantId,

      brands: toObjectIdArray(brandsArray),
      industrialAreas: Array.isArray(industrialAreaIds)
        ? toObjectIdArray(industrialAreaIds)
        : [],
      models: Array.isArray(modelIds)
        ? toObjectIdArray(modelIds)
        : [],
      years: Array.isArray(yearIds)
        ? toObjectIdArray(yearIds)
        : [],

      shopName,
      businessType,
      shortDescription: shortShopDescription ?? shortDescription ?? "",

      contactPhone: contactPhone ?? "",
      industrialAreaName: industrialAreaName ?? "",
      fullAddress: fullAddress ?? "",

      location: {
        type: "Point",
        coordinates: [loc.lng, loc.lat],
        formattedAddress: loc.formattedAddress,
      },

      // Document URLs (Cloudinary or legacy paths)
      ...SHOP_DOC_CATEGORIES.reduce(
        (acc, c) => ({ ...acc, ...categoryWriteFields(c, createDocUrls[c.field]) }),
        {}
      ),

      status: finalStatus,
      documentationStatus: finalDocStatus,
      isMostPopular: finalMostPopular,
    });

    if (actor.role === ROLES.MERCHANT) {
      notifyAdmins("shop_created", {
        merchantId: shop.merchant,
        shopId: shop._id,
        name: actor.fullName || actor.email,
        shopName: shop.shopName,
      });
    }

    return res.status(201).json({ message: "Shop created", shop });
  } catch (err) {
    console.error("createShop error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * Merchant: list his shops
 * GET /api/shops/me
 */
export const getMyShops = async (req, res) => {
  try {
    const user = req.user;

    if (user.role !== ROLES.MERCHANT) {
      return res.status(403).json({ 
        message: "Only merchants can view their shops" 
      });
    }

    const shops = await Shop.find({ merchant: user._id })
      .sort({ createdAt: -1 })
      .populate("brands", "name slug logo")
      .populate("industrialAreas", "name")
      .populate("models", "name brand status image")
      .populate("years", "year model status image");

    return res.json({ data: shops });
  } catch (err) {
    console.error("getMyShops error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * Public shop details
 * GET /api/shops/:shopId
 */
export const getShopById = async (req, res) => {
  try {
    const { shopId } = req.params;

    const shop = await Shop.findById(shopId)
      .populate("merchant", "fullName email avatar")
      .populate("brands", "name slug logo")
      .populate("industrialAreas", "name")
      .populate({ path: "models", match: { status: "active" }, select: "name brand image" })
      .populate({ path: "years", match: { status: "active" }, select: "year model image" });

    if (!shop) return res.status(404).json({ message: "Shop not found" });

    return res.json({ data: shop });
  } catch (err) {
    console.error("getShopById error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * Merchant: Full shop detail for management (no status filter, includes images)
 * GET /api/merchant/shops/:shopId
 */
export const getMerchantShopDetail = async (req, res) => {
  try {
    const { shopId } = req.params;

    const shop = await Shop.findOne({ _id: shopId, merchant: req.user._id })
      .populate("brands", "name slug logo")
      .populate("industrialAreas", "name")
      .populate({ path: "models", select: "name brand status image", populate: { path: "brand", select: "name image" } })
      .populate({ path: "years", select: "year model status image" });

    if (!shop) return res.status(404).json({ message: "Shop not found" });

    return res.json({ data: shop });
  } catch (err) {
    console.error("getMerchantShopDetail error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

// Save the shop and its owner account together: a transaction where the
// deployment supports it (Atlas), otherwise sequential writes with the owner
// restored if the shop save fails.
const isTransactionUnsupported = (err) =>
  err?.code === 20 ||
  /replica set|Transaction numbers|transactions are not supported/i.test(err?.message || "");

const saveShopWithOwner = async (shop, ownerDoc) => {
  const session = await mongoose.startSession();
  try {
    let saved;
    await session.withTransaction(async () => {
      await ownerDoc.save({ session });
      saved = await shop.save({ session });
    });
    return saved;
  } catch (err) {
    if (!isTransactionUnsupported(err)) throw err;
  } finally {
    await session.endSession();
  }

  const original = await User.findById(ownerDoc._id).select("+passwordHash").lean();
  await ownerDoc.save();
  try {
    return await shop.save();
  } catch (shopErr) {
    if (original) {
      const { _id, ...rest } = original;
      await User.replaceOne({ _id }, { _id, ...rest }).catch(() => {});
    }
    throw shopErr;
  }
};

export const updateShop = async (req, res) => {
  try {
    const user = req.user;
    const { shopId } = req.params;

    // 1. Debugging Logs (Check your terminal)
    console.log("UpdateShop User Role:", user.role);
    console.log("Request Body:", req.body);

    // Normalize Role for comparison (handle 'Admin', 'admin', 'ADMIN')
    const isAdmin = user.role.toLowerCase() === "admin";
    const isMerchant = user.role.toLowerCase() === "merchant";

    // Allow Merchant or Admin
    if (!isMerchant && !isAdmin) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const shop = await Shop.findById(shopId);
    if (!shop) return res.status(404).json({ message: "Shop not found" });

    // Merchant check
    if (isMerchant) {
      if (shop.merchant.toString() !== user._id.toString()) {
        return res.status(403).json({ message: "You are not allowed to update this shop" });
      }
    }

    console.log(req.body,'req.body')

    // Destructure body
    const {
      merchantId,
      shopName,
      businessType,
      shortShopDescription,
      shortDescription,
      fullAddress,
      industrialAreaName,
      contactPhone,
      location,
      brandIds,
      industrialAreaIds,
      modelIds,
      yearIds,
      tradeLicense,
      nationalId,
      shopFrontPhoto,
      status,             // <--- Check if this exists in logs
      documentationStatus,
      isMostPopular,
    } = req.body;


    let ownerDoc = null;
    let ownerUpdate = null;

    // --- Admin panel: required fields ---
    // The admin edit form always sends the full shop, so a blank required field
    // is a real error (not "leave unchanged"). Mobile merchants keep the old,
    // lenient behaviour where blank values are ignored.
    if (isAdmin) {
      const errors = {};
      const blank = (v) => v == null || String(v).trim() === "";
      const has = (k) => Object.prototype.hasOwnProperty.call(req.body, k);

      if (has("merchantId")) {
        if (blank(merchantId)) errors.merchantId = "Merchant is required.";
        else if (!mongoose.Types.ObjectId.isValid(String(merchantId)))
          errors.merchantId = "Selected merchant is invalid.";
      }
      if (has("shopName")) {
        if (blank(shopName)) errors.shopName = "Shop name is required.";
        else if (String(shopName).trim().length < 2 || String(shopName).trim().length > 200)
          errors.shopName = "Shop name must be 2-200 characters.";
      }
      if (has("businessType") && blank(businessType))
        errors.businessType = "Business type is required.";
      if (has("contactPhone")) {
        if (blank(contactPhone)) errors.contactPhone = "Shop contact phone is required.";
        else if (!/^\+?[0-9]{7,20}$/.test(String(contactPhone).trim()))
          errors.contactPhone = "Contact phone must be 7-20 digits (optional leading +).";
      }
      if (has("fullAddress") && blank(fullAddress))
        errors.fullAddress = "Full address is required.";
      if (has("location")) {
        const { error: locErr } = parseLocation(location);
        if (locErr) errors.location = locErr;
      }
      // Multipart sends one "brandIds" entry per brand; none at all means empty.
      const brandList = brandIds == null ? [] : (Array.isArray(brandIds) ? brandIds : [brandIds]).filter((b) => !blank(b));
      if (has("shopName") && !brandList.length) errors.brandIds = "At least one brand is required.";
      // A category that already has files cannot be emptied
      for (const category of SHOP_DOC_CATEGORIES) {
        const { provided, urls } = readCategoryUrlsFromBody(req.body, category);
        if (provided && !urls.length && getCategoryUrls(shop, category).length)
          errors[category.field] = `${category.label} is required.`;
      }

      // Owner account (admin only). Sent as one JSON "owner" field so it never
      // collides with the flat fields older mobile builds send.
      if (has("owner")) {
        let owner = req.body.owner;
        if (typeof owner === "string") {
          try { owner = JSON.parse(owner); } catch { owner = null; }
        }
        if (!owner || typeof owner !== "object") {
          errors.ownerEmail = "Invalid owner payload.";
        } else {
          const targetOwnerId =
            !blank(merchantId) && mongoose.Types.ObjectId.isValid(String(merchantId))
              ? String(merchantId)
              : String(shop.merchant);
          ownerDoc = await User.findById(targetOwnerId).select("+passwordHash");
          if (!ownerDoc) errors.merchantId = "Owner account not found.";

          const oName = typeof owner.fullName === "string" ? owner.fullName.trim() : "";
          if (oName && (oName.length < 2 || oName.length > 100))
            errors.ownerFullName = "Full name must be 2-100 characters.";

          const oEmail = typeof owner.email === "string" ? owner.email.trim().toLowerCase() : "";
          if (!oEmail) errors.ownerEmail = "Email is required.";
          else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(oEmail))
            errors.ownerEmail = "Please enter a valid email address.";

          const oPhone = typeof owner.phone === "string" ? owner.phone.trim() : "";
          if (oPhone && !/^\+?[0-9]{7,20}$/.test(oPhone))
            errors.ownerPhone = "Phone must be 7-20 digits (optional leading +).";

          const oPass = owner.password == null ? "" : String(owner.password);
          const oConfirm = owner.confirmPassword == null ? "" : String(owner.confirmPassword);
          if (oPass && oPass.length < 6) errors.ownerPassword = "Password must be at least 6 characters.";
          if ((oPass || oConfirm) && oPass !== oConfirm)
            errors.ownerConfirmPassword = "Password and confirm password do not match.";

          ownerUpdate = { fullName: oName, email: oEmail, phone: oPhone, password: oPass };
        }
      }

      if (Object.keys(errors).length) {
        return res.status(400).json({ message: Object.values(errors)[0], errors });
      }

      if (ownerDoc && ownerUpdate) {
        const taken = await User.findOne({ email: ownerUpdate.email, _id: { $ne: ownerDoc._id } }).select("_id").lean();
        if (taken) {
          const msg = "A user with this email already exists.";
          return res.status(409).json({ message: msg, errors: { ownerEmail: msg } });
        }
        ownerDoc.fullName = ownerUpdate.fullName;
        ownerDoc.email = ownerUpdate.email;
        ownerDoc.phone = ownerUpdate.phone;
        if (ownerUpdate.password) ownerDoc.passwordHash = await User.hashPassword(ownerUpdate.password);
      }
    }

    // --- Admin: Change Owner ---
    if (isAdmin && merchantId) {
      const merchantUser = await User.findById(merchantId);
      if (merchantUser && merchantUser.role === "merchant") {
        shop.merchant = merchantUser._id;
      }
    }

    // --- Basic Updates ---
    if (shopName) shop.shopName = shopName;
    if (businessType) shop.businessType = businessType;
    if (shortShopDescription || shortDescription) {
      shop.shortDescription = shortShopDescription ?? shortDescription;
    }
    if (contactPhone) shop.contactPhone = contactPhone;
    if (industrialAreaName) shop.industrialAreaName = industrialAreaName;
    if (fullAddress) shop.fullAddress = fullAddress;

    // --- Arrays ---
    if (brandIds) {
       // Ensure array even if single value sent from FormData
       const bIds = Array.isArray(brandIds) ? brandIds : [brandIds]; 
       shop.brands = toObjectIdArray(bIds);
    }
    if (industrialAreaIds) {
       const iIds = Array.isArray(industrialAreaIds) ? industrialAreaIds : [industrialAreaIds];
       shop.industrialAreas = toObjectIdArray(iIds);
    }
    if (modelIds) {
       const mIds = Array.isArray(modelIds) ? modelIds : [modelIds];
       shop.models = toObjectIdArray(mIds);
    }
    if (yearIds) {
       const yIds = Array.isArray(yearIds) ? yearIds : [yearIds];
       shop.years = toObjectIdArray(yIds);
    }

    // --- Location ---
    if (location) {
      const { loc, error } = parseLocation(location);
      if (!error) {
        shop.location = {
          type: "Point",
          coordinates: [loc.lng, loc.lat],
          formattedAddress: loc.formattedAddress,
        };
      }
    }

    // --- Documents ---
    // Each category accepts a single URL (mobile / legacy) or an array (admin,
    // multi-file). A provided non-empty list replaces the category; removed
    // Cloudinary files are deleted only after the shop saves successfully.
    const replacedFiles = [];
    const uploadedDocCategories = [];
    for (const category of SHOP_DOC_CATEGORIES) {
      const { provided, urls } = readCategoryUrlsFromBody(req.body, category);
      if (!provided || !urls.length) continue;
      if (urls.length > 5) {
        return res.status(400).json({ message: `A maximum of 5 files is allowed for ${category.label}.` });
      }
      const previous = getCategoryUrls(shop, category);
      if (urls.some((u) => !previous.includes(u))) uploadedDocCategories.push(category.field);
      replacedFiles.push(...previous.filter((u) => !urls.includes(u)));
      const fields = categoryWriteFields(category, urls);
      shop[category.field] = fields[category.field];
      shop[category.filesField] = fields[category.filesField];
    }

    // --- STATUS UPDATES (Fixed Logic) ---
    if (status !== undefined) {
      const normalizedStatus = String(status).toLowerCase().trim();
      // Only admin can change shop status
      if (isAdmin && ["pending", "active", "suspended", "rejected"].includes(normalizedStatus)) {
        console.log(`✅ Admin updating shop status from "${shop.status}" to "${normalizedStatus}"`);
        shop.status = normalizedStatus;
      } else if (isMerchant && normalizedStatus === "pending") {
        // Merchant can only reset to pending
        shop.status = "pending";
        shop.documentationStatus = "unverified";
      }
    }

    // --- Admin Extra Fields ---
    if (isAdmin) {
      if (documentationStatus !== undefined) {
        const normalizedDocStatus = String(documentationStatus).toLowerCase().trim();
        if (["verified", "unverified"].includes(normalizedDocStatus)) {
          shop.documentationStatus = normalizedDocStatus;
        }
      }
      if (isMostPopular !== undefined) {
        // Handle "true"/"false" strings from FormData
        shop.isMostPopular = String(isMostPopular) === "true" || isMostPopular === true;
      }
    }

    console.log("📝 Before Save - Shop Status:", shop.status);
    console.log("📝 Before Save - Documentation Status:", shop.documentationStatus);
    console.log("📝 Before Save - Is Most Popular:", shop.isMostPopular);

    try {
      const savedShop = ownerDoc && ownerUpdate ? await saveShopWithOwner(shop, ownerDoc) : await shop.save();
      if (replacedFiles.length) {
        await Promise.allSettled(replacedFiles.map(deleteCloudinaryFile));
      }
      console.log("✅ After Save - Saved Shop Status:", savedShop.status);
      
      // ✅ SYNC MERCHANT STATUS WITH SHOP STATUS (Admin only)
      if (isAdmin && status !== undefined) {
        const normalizedStatus = String(status).toLowerCase().trim();
        console.log(`🔄 Syncing merchant status to match shop status: ${normalizedStatus}`);
        
        let merchantStatusToSet = "pending";
        if (normalizedStatus === "active") {
          merchantStatusToSet = "active";
        } else if (normalizedStatus === "suspended") {
          merchantStatusToSet = "suspended";
        } else if (normalizedStatus === "rejected") {
          merchantStatusToSet = "rejected";
        }
        
        await User.findByIdAndUpdate(
          savedShop.merchant,
          { status: merchantStatusToSet },
          { new: true }
        );
        console.log(`✅ Merchant status updated to: ${merchantStatusToSet}`);
      }
      
      if (isMerchant && uploadedDocCategories.length) {
        notifyAdmins("documents_uploaded", {
          merchantId: savedShop.merchant,
          shopId: savedShop._id,
          name: user.fullName || user.email,
          shopName: savedShop.shopName,
          categories: uploadedDocCategories,
        });
      }

      // Populate for response
      await savedShop.populate("brands", "name slug logo");
      await savedShop.populate("industrialAreas", "name");
      await savedShop.populate("models", "name brand status image");
      await savedShop.populate("years", "year model status image");
      await savedShop.populate("merchant", "fullName email");

      return res.json({ 
        message: "Shop updated successfully", 
        shop: savedShop 
      });
    } catch (saveError) {
      if (saveError?.code === 11000 && /email/i.test(JSON.stringify(saveError.keyPattern || saveError.message))) {
        const msg = "A user with this email already exists.";
        return res.status(409).json({ message: msg, errors: { ownerEmail: msg } });
      }
      console.error("❌ Mongoose Save Error:", saveError);
      return res.status(400).json({ 
        message: saveError.message || "Failed to save shop" 
      });
    }

    // await shop.save();

    // return res.json({ message: "Shop updated", shop });
  } catch (err) {
    console.error("updateShop error:", err);
    // Return the actual error message to help debug Mongoose validation errors
    return res.status(500).json({ message: err.message || "Server error" });
  }
};

/**
 * Merchant/Admin: delete shop
 * DELETE /api/shops/:shopId
 * 
 * - Merchant can delete their own shops
 * - Admin can delete any shop
 * - Automatically deletes all Cloudinary files
 */
export const deleteShop = async (req, res) => {
  try {
    const user = req.user;
    const { shopId } = req.params;

    // Allow Merchant or Admin
    if (![ROLES.MERCHANT, ROLES.ADMIN, ROLES.SUB_ADMIN].includes(user.role)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const shop = await Shop.findById(shopId);
    if (!shop) return res.status(404).json({ message: "Shop not found" });

    // Merchant can only delete their own shops
    if (user.role === ROLES.MERCHANT) {
      if (shop.merchant.toString() !== user._id.toString()) {
        return res.status(403).json({ 
          message: "You are not allowed to delete this shop" 
        });
      }
    }

    // Store merchant ID before deleting shop
    const merchantId = shop.merchant;

    // Delete all Cloudinary files associated with this shop
    await deleteShopCloudinaryFiles(shop);

    // Delete the shop from database
    await Shop.findByIdAndDelete(shopId);

    // Remove records tied to the shop (analytics, reviews, reactions) so they
    // don't linger as orphans. A failure here must not fail the delete itself.
    try {
      await deleteShopDependents(shop._id);
    } catch (depErr) {
      console.error(`deleteShop: failed to delete dependents of shop ${shopId}:`, depErr);
    }

    // Delete the merchant user account attached to this shop
    // (their JWT will automatically become invalid since the user record no longer exists)
    const merchant = await User.findById(merchantId);
    if (merchant && merchant.role === ROLES.MERCHANT) {
      // Delete merchant's Cloudinary avatar if present
      if (merchant.avatar && merchant.avatar.includes("cloudinary.com")) {
        await deleteCloudinaryFile(merchant.avatar);
      }
      await User.findByIdAndDelete(merchantId);
      console.log(`Merchant user ${merchantId} deleted along with shop ${shopId}`);
    }

    return res.json({ message: "Shop deleted successfully" });
  } catch (err) {
    console.error("deleteShop error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * Public: nearby shops (geo)
 * GET /api/shops/nearby?lat=&lng=&maxDistanceKm=&brandId=&industrialAreaId=&page=&limit=
 */
export const getNearbyShops = async (req, res) => {
  try {
    const { lat, lng, brandId, industrialAreaId } = req.query;

    const userLat = parseFloat(lat);
    const userLng = parseFloat(lng);

    if (Number.isNaN(userLat) || Number.isNaN(userLng)) {
      return res.status(400).json({
        message: "lat and lng query params are required and must be numbers.",
      });
    }

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
    const skip = (page - 1) * limit;
    const maxDistanceKm = parseFloat(req.query.maxDistanceKm) || 50;

    const query = { status: "active" };

    if (brandId) query.brands = new mongoose.Types.ObjectId(brandId);
    if (industrialAreaId) query.industrialAreas = new mongoose.Types.ObjectId(industrialAreaId);

    const pipeline = [
      {
        $geoNear: {
          near: { type: "Point", coordinates: [userLng, userLat] },
          distanceField: "distanceMeters",
          key: "location",
          spherical: true,
          maxDistance: maxDistanceKm * 1000,
          query,
        },
      },
      { $sort: { distanceMeters: 1 } },
      {
        $facet: {
          data: [
            { $skip: skip },
            { $limit: limit },

            // Lookup merchant
            {
              $lookup: {
                from: "users",
                localField: "merchant",
                foreignField: "_id",
                as: "merchant",
              },
            },
            { $unwind: { path: "$merchant", preserveNullAndEmptyArrays: true } },

            // Lookup brands
            {
              $lookup: {
                from: "brands",
                localField: "brands",
                foreignField: "_id",
                as: "brands",
              },
            },

            // Lookup industrialAreas
            {
              $lookup: {
                from: "industrialareas",
                localField: "industrialAreas",
                foreignField: "_id",
                as: "industrialAreas",
              },
            },

            // Project with formatted objects
            {
              $project: {
                shopName: 1,
                businessType: 1,
                shortDescription: 1,
                fullAddress: 1,
                industrialAreaName: 1,
                likesCount: 1,
                dislikesCount: 1,
                reviewCount: 1,
                avgAmenitiesRating: 1,
                avgCommunicationRating: 1,
                avgValueForMoneyRating: 1,
                avgHygieneRating: 1,
                shopFrontPhoto: 1,
                location: 1,
                createdAt: 1,
                contactPhone: 1,
                documentationStatus: 1,
                distanceMeters: 1,

                merchant: {
                  _id: "$merchant._id",
                  fullName: "$merchant.fullName",
                  avatar: "$merchant.avatar",
                },

                brands: {
                  $map: {
                    input: "$brands",
                    as: "brand",
                    in: {
                      _id: "$$brand._id",
                      name: "$$brand.name",
                      slug: "$$brand.slug",
                      logo: "$$brand.logo",
                      image: "$$brand.image",
                    },
                  },
                },

                industrialAreas: {
                  $map: {
                    input: "$industrialAreas",
                    as: "area",
                    in: {
                      _id: "$$area._id",
                      name: "$$area.name",
                      slug: "$$area.slug",
                    },
                  },
                },
              },
            },
          ],
          total: [{ $count: "count" }],
        },
      },
    ];

    const [result] = await Shop.aggregate(pipeline);
    const data = result?.data || [];
    const totalCount = result?.total?.[0]?.count || 0;
    const totalPages = Math.max(Math.ceil(totalCount / limit), 1);

    const shops = data.map((doc) => ({
      id: doc._id,
      shopName: doc.shopName,
      businessType: doc.businessType,
      shortDescription: doc.shortDescription,
      fullAddress: doc.fullAddress,
      industrialAreaName: doc.industrialAreaName,
      brands: doc.brands || [],              // ✅ Full brand objects
      industrialAreas: doc.industrialAreas || [], // ✅ Full area objects
      likesCount: doc.likesCount || 0,
      dislikesCount: doc.dislikesCount || 0,
      reviewCount: doc.reviewCount || 0,
      avgAmenitiesRating: doc.avgAmenitiesRating || 0,
      avgCommunicationRating: doc.avgCommunicationRating || 0,
      avgValueForMoneyRating: doc.avgValueForMoneyRating || 0,
      avgHygieneRating: doc.avgHygieneRating || 0,
      shopFrontPhoto: doc.shopFrontPhoto,
      contactPhone: doc.contactPhone,
      documentationStatus: doc.documentationStatus,
      isVerified: doc.documentationStatus === "verified",
      distanceKm: doc.distanceMeters / 1000,
      location: doc.location,
      merchant: doc.merchant || null,
      createdAt: doc.createdAt,
    }));

    return res.json({
      data: shops,
      meta: {
        page,
        limit,
        total: totalCount,
        totalPages,
        hasNextPage: page < totalPages,
      },
    });
  } catch (err) {
    console.error("getNearbyShops error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * GET /api/shops/popular?limit=10
 */
export const getPopularShops = async (req, res) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);

    const shops = await Shop.find({
      isMostPopular: true,
      status: "active",
    })
      .select(
        "shopName documentationStatus contactPhone shopFrontPhoto likesCount dislikesCount reviewCount avgAmenitiesRating avgCommunicationRating avgValueForMoneyRating avgHygieneRating location createdAt"
      )
      .sort({ likesCount: -1, createdAt: -1 })
      .limit(limit)
      .lean();

    // Public list: short CDN cache + background refresh (see listActiveBrands).
    if (!req.headers.authorization) res.set("Cache-Control", "public, max-age=0, s-maxage=60, stale-while-revalidate=600");
    return res.json({ data: shops });
  } catch (err) {
    console.error("getPopularShops error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * GET /api/shops
 * List all shops with filters
 */
export const listShops = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search = "",
      brandId,
      industrialAreaId,
      modelId,
      yearId,
      status = "active",
      sortBy = "createdAt",
      sortOrder = "desc",
    } = req.query;

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 100);
    const skip = (pageNum - 1) * limitNum;

    const query = {};

    if (status && status !== "all") {
      query.status = status;
    }

    const s = String(search || "").trim();
    if (s) {
      const regex = new RegExp(s, "i");
      // Also allow searching by merchant (owner) fullName
      const merchantIds = await User.find({ role: "merchant", fullName: regex }).select("_id");
      const merchantIdArray = Array.isArray(merchantIds) ? merchantIds.map((m) => m._id) : [];

      query.$or = [
        { shopName: regex },
        { businessType: regex },
        { industrialAreaName: regex },
        { fullAddress: regex },
      ];

      if (merchantIdArray.length > 0) {
        query.$or.push({ merchant: { $in: merchantIdArray } });
      }
    }

    if (brandId) {
      query.brands = new mongoose.Types.ObjectId(brandId);
    }

    if (industrialAreaId) {
      query.industrialAreas = new mongoose.Types.ObjectId(industrialAreaId);
    }

    if (modelId) {
      query.models = new mongoose.Types.ObjectId(modelId);
    }

    if (yearId) {
      query.years = new mongoose.Types.ObjectId(yearId);
    }

    const sort = {
      [sortBy]: sortOrder === "asc" ? 1 : -1,
    };

    const [items, total] = await Promise.all([
      Shop.find(query)
        .sort(sort)
        .skip(skip)
        .limit(limitNum)
        .populate("merchant", "fullName avatar")
        .populate("brands", "name slug image logo")
        .populate("industrialAreas", "name")
        .populate({ path: "models", match: { status: "active" }, select: "name brand image" })
        .populate({ path: "years", match: { status: "active" }, select: "year model image" })
        .select(
          "merchant documentationStatus contactPhone shopName businessType shortDescription fullAddress industrialAreaName brands industrialAreas likesCount dislikesCount reviewCount avgAmenitiesRating avgCommunicationRating avgValueForMoneyRating avgHygieneRating shopFrontPhoto tradeLicense nationalId status isMostPopular createdAt"
        ),
      Shop.countDocuments(query),
    ]);

    const totalPages = Math.max(Math.ceil(total / limitNum), 1);

    return res.json({
      data: items,
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages,
        hasNextPage: pageNum < totalPages,
      },
    });
  } catch (err) {
    console.error("listShops error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * GET /api/shops/areas?brandId=
 * Get distinct industrial area names for a brand
 */
export const getAreasByBrand = async (req, res) => {
  try {
    const { brandId } = req.query;

    if (!brandId || !mongoose.isValidObjectId(brandId)) {
      return res.status(400).json({ 
        message: "brandId is required and must be a valid id." 
      });
    }

    const areas = await Shop.distinct("industrialAreaName", {
      status: "active",
      brands: new mongoose.Types.ObjectId(brandId),
      industrialAreaName: { $exists: true, $ne: "" },
    });

    const cleaned = (areas || [])
      .map((x) => String(x || "").trim())
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b));

    return res.json({ data: cleaned });
  } catch (err) {
    console.error("getAreasByBrand error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * GET /api/shops/by-brand
 * Get shops filtered by brand for FilterResultScreen
 */

/**
 * GET /api/shops/by-brand
 * Get shops filtered by brand for FilterResultScreen
 */
export const getShopsByBrand = async (req, res) => {
  try {
    const {
      brandId,
      modelId,
      yearId,
      sort = "distance",
      area,
      industrialAreaId,
      lat,
      lng,
    } = req.query;

    if (!brandId || !mongoose.isValidObjectId(brandId)) {
      return res.status(400).json({
        message: "brandId is required and must be a valid id.",
      });
    }

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const skip = (page - 1) * limit;

    const sortKey = String(sort || "distance").toLowerCase();

    const match = {
      status: "active",
      brands: new mongoose.Types.ObjectId(brandId),
    };

    if (modelId && mongoose.isValidObjectId(modelId)) {
      match.models = new mongoose.Types.ObjectId(modelId);
    }
    if (yearId && mongoose.isValidObjectId(yearId)) {
      match.years = new mongoose.Types.ObjectId(yearId);
    }

    if (industrialAreaId && mongoose.isValidObjectId(industrialAreaId)) {
      match.industrialAreas = new mongoose.Types.ObjectId(industrialAreaId);
    } else if (area) {
      match.industrialAreaName = new RegExp(`^${String(area).trim()}$`, "i");
    }

    const userLat = lat !== undefined ? parseFloat(lat) : NaN;
    const userLng = lng !== undefined ? parseFloat(lng) : NaN;
    const hasGeo = !Number.isNaN(userLat) && !Number.isNaN(userLng);

    const ratingExpr = {
      $avg: [
        "$avgAmenitiesRating",
        "$avgCommunicationRating",
        "$avgValueForMoneyRating",
        "$avgHygieneRating",
      ],
    };

    const pipeline = [];

    if (hasGeo) {
      pipeline.push({
        $geoNear: {
          near: { type: "Point", coordinates: [userLng, userLat] },
          distanceField: "distanceMeters",
          key: "location",
          spherical: true,
          query: match,
        },
      });
    } else {
      pipeline.push({ $match: match });
    }

    // Add computed fields
    pipeline.push({
      $addFields: {
        overallRating: ratingExpr,
        isVerified: { $eq: ["$documentationStatus", "verified"] },
        distanceKm: hasGeo ? { $divide: ["$distanceMeters", 1000] } : null,
      },
    });

    // Sorting
    if (sortKey === "rating") {
      pipeline.push({
        $sort: {
          overallRating: -1,
          likesCount: -1,
          createdAt: -1,
        },
      });
    } else {
      pipeline.push({
        $sort: hasGeo
          ? { distanceMeters: 1, likesCount: -1, createdAt: -1 }
          : { createdAt: -1 },
      });
    }

    // Facet with lookups
    pipeline.push({
      $facet: {
        data: [
          { $skip: skip },
          { $limit: limit },

          // Lookup merchant
          {
            $lookup: {
              from: "users",
              localField: "merchant",
              foreignField: "_id",
              as: "merchant",
            },
          },
          { $unwind: { path: "$merchant", preserveNullAndEmptyArrays: true } },

          // Lookup brands
          {
            $lookup: {
              from: "brands",
              localField: "brands",
              foreignField: "_id",
              as: "brands",
            },
          },

          // Lookup industrialAreas
          {
            $lookup: {
              from: "industrialareas",
              localField: "industrialAreas",
              foreignField: "_id",
              as: "industrialAreas",
            },
          },

          // Project
          {
            $project: {
              shopName: 1,
              businessType: 1,
              shortDescription: 1,
              fullAddress: 1,
              industrialAreaName: 1,
              shopFrontPhoto: 1,
              contactPhone: 1,
              isVerified: 1,
              documentationStatus: 1,
              overallRating: 1,
              likesCount: 1,
              dislikesCount: 1,
              reviewCount: 1,
              distanceKm: 1,
              distanceMeters: 1,
              location: 1,
              createdAt: 1,

              merchant: {
                _id: "$merchant._id",
                fullName: "$merchant.fullName",
                avatar: "$merchant.avatar",
              },

              brands: {
                $map: {
                  input: "$brands",
                  as: "brand",
                  in: {
                    _id: "$$brand._id",
                    name: "$$brand.name",
                    slug: "$$brand.slug",
                    logo: "$$brand.logo",
                    image: "$$brand.image",
                  },
                },
              },

              industrialAreas: {
                $map: {
                  input: "$industrialAreas",
                  as: "area",
                  in: {
                    _id: "$$area._id",
                    name: "$$area.name",
                    slug: "$$area.slug",
                  },
                },
              },
            },
          },
        ],
        total: [{ $count: "count" }],
      },
    });

    const [result] = await Shop.aggregate(pipeline);
    const data = result?.data || [];
    const totalCount = result?.total?.[0]?.count || 0;
    const totalPages = Math.max(Math.ceil(totalCount / limit), 1);
    const hasNextPage = page < totalPages;

    const items = data.map((doc) => ({
      id: doc._id,
      shopName: doc.shopName,
      businessType: doc.businessType,
      shortDescription: doc.shortDescription,
      fullAddress: doc.fullAddress,
      industrialAreaName: doc.industrialAreaName,
      shopFrontPhoto: doc.shopFrontPhoto,
      contactPhone: doc.contactPhone,
      isVerified: !!doc.isVerified,
      documentationStatus: doc.documentationStatus,
      overallRating: doc.overallRating || 0,
      likesCount: doc.likesCount || 0,
      dislikesCount: doc.dislikesCount || 0,
      reviewCount: doc.reviewCount || 0,
      distanceKm: typeof doc.distanceKm === "number" ? doc.distanceKm : null,
      location: doc.location,
      brands: doc.brands || [],              // ✅ Full brand objects
      industrialAreas: doc.industrialAreas || [], // ✅ Full area objects
      merchant: doc.merchant || null,
      createdAt: doc.createdAt,
    }));

    return res.json({
      data: items,
      meta: {
        page,
        limit,
        total: totalCount,
        totalPages,
        hasNextPage,
      },
    });
  } catch (err) {
    console.error("getShopsByBrand error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};
