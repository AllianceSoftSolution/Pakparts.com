// modules/auth/auth.controller.js
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User, { INCLUDE_HIDDEN } from "../users/user.model.js";
import Shop from "../shops/shop.model.js";
import Brand from "../brands/brands.model.js";
import IndustrialArea from "../industrial-area/industrialArea.model.js";
import CarModel from "../models/carModel.model.js";
import Year from "../years/year.model.js";
import { ROLES } from "../../utils/roles.js";
import { uploadToCloudinary } from "../../services/cloudinary.service.js";
import {
  SHOP_DOC_CATEGORIES,
  MAX_FILES_PER_DOC_CATEGORY,
  readCategoryUrlsFromBody,
  categoryWriteFields,
  getShopDocumentMap,
} from "../../utils/shopDocuments.js";
import { sendOtpEmail } from "../../services/email.service.js";
import { notifyAdmins } from "../admin-notifications/adminNotification.service.js";


const JWT_SECRET = process.env.JWT_SECRET || "change_me";
const JWT_EXPIRES_IN = "7d";

const createToken = (user) => {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
};

/**
 * Helper to convert array of string IDs to ObjectIds
 */
const toObjectIdArray = (arr) =>
  (arr || []).filter(Boolean).map((id) => new mongoose.Types.ObjectId(id));

/**
 * Parse location from request (handles both string and object)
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

  if (!loc || typeof loc !== "object") {
    return { error: "Location is required. Please pick the shop location." };
  }

  // Accept numbers or numeric strings (multipart clients send strings)
  const toNum = (v) =>
    typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  const lat = toNum(loc.lat);
  const lng = toNum(loc.lng);

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return { error: "Location coordinates are invalid." };
  }
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return { error: "Latitude must be between -90 and 90 and longitude between -180 and 180." };
  }

  return { loc: { ...loc, lat, lng } };
};

/**
 * Parse an id list sent as array, JSON string, comma string or single id.
 */
const parseIdList = (value) => {
  if (value === undefined || value === null || value === "") return [];
  let v = value;
  if (typeof v === "string") {
    const trimmed = v.trim();
    if (trimmed.startsWith("[")) {
      try {
        v = JSON.parse(trimmed);
      } catch {
        v = trimmed;
      }
    }
    if (typeof v === "string") v = v.split(",");
  }
  if (!Array.isArray(v)) v = [v];
  return [...new Set(v.map((x) => String(x ?? "").trim()).filter(Boolean))];
};

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === id;

/**
 * Send a 4xx with a top-level message plus a field -> message map.
 */
const fieldError = (res, status, errors) => {
  const message = Object.values(errors)[0] || "Validation error";
  return res.status(status).json({ message, errors });
};

const SHOP_STATUSES = ["pending", "active", "suspended", "rejected"];
const DOC_STATUSES = ["verified", "unverified"];

// POST /api/auth/register/user
export const registerUser = async (req, res) => {
  try {
    const { fullName, lastName, email, phone, location, password } = req.body;

    const exists = await User.findOne({ email }).setOptions(INCLUDE_HIDDEN);
    if (exists) {
      return res.status(409).json({ message: "Email already in use" });
    }

    const passwordHash = await User.hashPassword(password);

    const user = await User.create({
      fullName,
      lastName,
      email,
      phone,
      location,
      passwordHash,
      role: ROLES.USER,
      status: "active",
    });

    notifyAdmins("customer_registered", { userId: user._id, name: user.fullName || user.email });

    const token = createToken(user);

    res.status(201).json({
      message: "User registered successfully",
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
      token,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};


/**
 * Helper: Upload buffer to Cloudinary
 */
const uploadFileToCloudinary = async (file, folder) => {
  if (!file || !file.buffer) return "";
  
  try {
    const result = await uploadToCloudinary(file.buffer, {
      folder,
      resource_type: "auto", // auto-detect image/pdf
    });
    return result.secure_url;
  } catch (err) {
    console.error("Cloudinary upload error:", err);
    throw new Error(`Failed to upload ${file.fieldname}`);
  }
};

/**
 * Create the merchant user and their shop atomically.
 * Uses a MongoDB transaction (Atlas replica set); if transactions aren't
 * supported (e.g. a standalone local mongod) it falls back to sequential
 * writes and deletes the user again if the shop insert fails.
 */
const isTransactionUnsupported = (err) =>
  err?.code === 20 || // IllegalOperation: Transaction numbers are only allowed on a replica set
  /replica set|Transaction numbers|transactions are not supported/i.test(err?.message || "");

const createMerchantWithShop = async (userDoc, shopData) => {
  const session = await mongoose.startSession();
  try {
    let merchant;
    let shop;
    await session.withTransaction(async () => {
      [merchant] = await User.create([userDoc], { session });
      [shop] = await Shop.create([{ ...shopData, merchant: merchant._id }], { session });
    });
    return { merchant, shop };
  } catch (err) {
    if (!isTransactionUnsupported(err)) throw err;
  } finally {
    await session.endSession();
  }

  // Fallback: compensating rollback
  const merchant = await User.create(userDoc);
  try {
    const shop = await Shop.create({ ...shopData, merchant: merchant._id });
    return { merchant, shop };
  } catch (shopErr) {
    await User.findByIdAndDelete(merchant._id).catch(() => {});
    throw shopErr;
  }
};

export const registerMerchant = async (req, res) => {
  try {
    // Track uploaded files for rollback on error
    const uploadedUrls = [];

    const {
      // Owner Info
      fullName,
      email,
      phone,
      password,
      confirmPassword,

      // Shop Info
      shopName,
      businessType,
      shortShopDescription,
      shortDescription,
      industrialAreaName,
      fullAddress,

      // Brands & Industrial Areas
      brandIds,
      industrialAreaIds,
      brandId,
      industrialAreaId,
      modelIds,
      yearIds,

      // Contact phone
      contactPhone,

      // Documents as URLs (from Admin Panel - pre-uploaded) are read per
      // category below via readCategoryUrlsFromBody (string or array).

      // Admin Controls
      status,
      documentationStatus,
      isMostPopular,
    } = req.body;

    // Check if admin is creating
    const isAdminCreating = [ROLES.ADMIN, ROLES.SUB_ADMIN].includes(req.user?.role);

    // ==================== BASIC VALIDATION ====================
    // Collect every field error so the client can show them all at once.
    const errors = {};

    // Owner full name is optional; when given it must be 2-100 characters.
    const trimmedFullName = typeof fullName === "string" ? fullName.trim() : "";
    if (fullName != null && typeof fullName !== "string")
      errors.fullName = "Full name must be text.";
    else if (trimmedFullName && (trimmedFullName.length < 2 || trimmedFullName.length > 100))
      errors.fullName = "Full name must be 2-100 characters.";

    if (!email?.trim()) errors.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      errors.email = "Please enter a valid email address.";

    // Format enforced for the admin panel only (mobile has its own checks)
    // Owner phone is optional; when given (admin panel) it must be well-formed.
    const trimmedPhone = typeof phone === "string" ? phone.trim() : "";
    if (isAdminCreating && trimmedPhone && !/^\+?[0-9]{7,20}$/.test(trimmedPhone))
      errors.phone = "Phone must be 7-20 digits (optional leading +).";

    if (!password) errors.password = "Password is required.";
    else if (String(password).length < 6)
      errors.password = "Password must be at least 6 characters.";

    if (password && password !== confirmPassword)
      errors.confirmPassword = "Password and confirm password do not match.";

    if (!shopName?.trim()) errors.shopName = "Shop name is required.";
    else if (isAdminCreating && shopName.trim().length < 2 || shopName.trim().length > 200)
      errors.shopName = "Shop name must be 2-200 characters.";

    if (!businessType?.trim()) errors.businessType = "Business type is required.";

    if (typeof fullAddress !== "string" || !fullAddress.trim())
      errors.fullAddress = "Full address is required.";

    // Format enforced for the admin panel only (mobile has its own checks)
    // Shop contact phone is required. Older mobile builds that only send the
    // owner phone keep working: it is used as the contact phone fallback.
    const trimmedContactPhone =
      (typeof contactPhone === "string" ? contactPhone.trim() : "") || trimmedPhone;
    if (!trimmedContactPhone) errors.contactPhone = "Shop contact phone is required.";
    else if (isAdminCreating && !/^\+?[0-9]{7,20}$/.test(trimmedContactPhone))
      errors.contactPhone = "Contact phone must be 7-20 digits (optional leading +).";

    if (isAdminCreating) {
      if (status && !SHOP_STATUSES.includes(status))
        errors.status = `Status must be one of: ${SHOP_STATUSES.join(", ")}.`;
      if (documentationStatus && !DOC_STATUSES.includes(documentationStatus))
        errors.documentationStatus = `Documentation status must be one of: ${DOC_STATUSES.join(", ")}.`;
    }

    // Parse location
    const { loc, error: locError } = parseLocation(req.body.location);
    if (locError) errors.location = locError;

    // ==================== BRANDS / AREAS / MODELS / YEARS ====================
    let brandsArray = parseIdList(brandIds);
    if (!brandsArray.length && brandId) brandsArray = parseIdList(brandId);

    let areasArray = parseIdList(industrialAreaIds);
    if (!areasArray.length && industrialAreaId) areasArray = parseIdList(industrialAreaId);

    let modelsArray = parseIdList(modelIds);
    let yearsArray = parseIdList(yearIds);

    if (brandsArray.length < 1) errors.brandIds = "At least one brand is required.";
    else if (brandsArray.some((id) => !isValidId(id)))
      errors.brandIds = "One or more selected brands are invalid.";

    if (areasArray.some((id) => !isValidId(id)))
      errors.industrialAreaIds = "One or more selected industrial areas are invalid.";

    if (isAdminCreating) {
      if (modelsArray.some((id) => !isValidId(id)))
        errors.modelIds = "One or more selected models are invalid.";
      if (yearsArray.some((id) => !isValidId(id)))
        errors.yearIds = "One or more selected years are invalid.";
    } else {
      // Mobile clients: be lenient, just drop malformed ids
      modelsArray = modelsArray.filter(isValidId);
      yearsArray = yearsArray.filter(isValidId);
    }

    // Documents: report missing categories together with the other field
    // errors (nothing is uploaded yet at this point)
    for (const category of SHOP_DOC_CATEGORIES) {
      const hasUpload = Array.isArray(req.files?.[category.field]) && req.files[category.field].length > 0;
      if (!hasUpload && !readCategoryUrlsFromBody(req.body, category).urls.length)
        errors[category.field] = `${category.label} is required.`;
    }

    if (Object.keys(errors).length) return fieldError(res, 400, errors);

    // Check if email already exists
    const exists = await User.findOne({ 
      email: email?.toLowerCase?.()?.trim() 
    }).setOptions(INCLUDE_HIDDEN);
    if (exists) {
      return fieldError(res, 409, {
        email: "A user with this email already exists.",
      });
    }

    // Referenced records must exist
    const foundBrands = await Brand.countDocuments({ _id: { $in: brandsArray } });
    if (foundBrands !== brandsArray.length) {
      return fieldError(res, 400, {
        brandIds: "One or more selected brands no longer exist. Please reselect brands.",
      });
    }

    if (areasArray.length) {
      const foundAreas = await IndustrialArea.countDocuments({ _id: { $in: areasArray } });
      if (foundAreas !== areasArray.length) {
        return fieldError(res, 400, {
          industrialAreaIds: "One or more selected industrial areas no longer exist.",
        });
      }
    }

    // Models must exist and belong to one of the selected brands
    if (modelsArray.length) {
      const validModels = await CarModel.find({
        _id: { $in: modelsArray },
        brand: { $in: brandsArray },
      }).distinct("_id");
      const validSet = new Set(validModels.map(String));
      if (isAdminCreating && validSet.size !== modelsArray.length) {
        return fieldError(res, 400, {
          modelIds: "One or more selected models do not exist or do not belong to the selected brands.",
        });
      }
      modelsArray = modelsArray.filter((id) => validSet.has(id));
    }

    // Years must exist and belong to the selected models (or the selected brands' models)
    if (yearsArray.length) {
      const allowedModels = modelsArray.length
        ? modelsArray
        : await CarModel.find({ brand: { $in: brandsArray } }).distinct("_id");
      const validYears = await Year.find({
        _id: { $in: yearsArray },
        model: { $in: allowedModels },
      }).distinct("_id");
      const validSet = new Set(validYears.map(String));
      if (isAdminCreating && validSet.size !== yearsArray.length) {
        return fieldError(res, 400, {
          yearIds: "One or more selected years do not exist or do not belong to the selected models.",
        });
      }
      yearsArray = yearsArray.filter((id) => validSet.has(id));
    }

    // ==================== HANDLE DOCUMENTS ====================

    // Each category accepts one or more files: multipart uploads (mobile sends
    // one per category; up to MAX_FILES_PER_DOC_CATEGORY are accepted) or
    // pre-uploaded URLs from the admin panel as a string or an array.
    const tempMerchantId = new mongoose.Types.ObjectId().toString();
    const docUrls = {};
    const docErrors = {};

    try {
      for (const category of SHOP_DOC_CATEGORIES) {
        const uploads = Array.isArray(req.files?.[category.field]) ? req.files[category.field] : [];
        const folder =
          category.field === "shopFrontPhoto"
            ? `spare-parts/shops/${tempMerchantId}`
            : `spare-parts/merchants/${tempMerchantId}/documents`;

        const urls = [];
        for (const file of uploads) {
          const url = await uploadFileToCloudinary(file, folder);
          if (url) {
            uploadedUrls.push(url);
            urls.push(url);
          }
        }
        if (!urls.length) urls.push(...readCategoryUrlsFromBody(req.body, category).urls);

        if (!urls.length) docErrors[category.field] = `${category.label} is required.`;
        else if (urls.length > MAX_FILES_PER_DOC_CATEGORY)
          docErrors[category.field] = `A maximum of ${MAX_FILES_PER_DOC_CATEGORY} files is allowed for ${category.label}.`;
        else if (urls.some((u) => u.length > 500 || !/^https?:\/\//i.test(u)))
          docErrors[category.field] = `${category.label} contains an invalid file URL.`;
        docUrls[category.field] = urls;
      }
    } catch (uploadError) {
      // Rollback: Delete any files that were uploaded
      await rollbackCloudinaryUploads(uploadedUrls);
      return res.status(400).json({ message: uploadError.message || "Failed to upload documents." });
    }

    // ✅ VALIDATE DOCUMENTS - Required for BOTH Admin and Public
    if (Object.keys(docErrors).length) {
      await rollbackCloudinaryUploads(uploadedUrls);
      return fieldError(res, 400, docErrors);
    }

    // ==================== CREATE USER ====================

    let merchant;
    let shop;

    try {
      const passwordHash = await User.hashPassword(password);
      const userStatus = isAdminCreating && status ? status : "pending";

      const userDoc = {
        fullName: trimmedFullName,
        email: email?.toLowerCase?.()?.trim(),
        phone: trimmedPhone,
        passwordHash,
        role: ROLES.MERCHANT,
        status: userStatus,
      };

      // ==================== CREATE SHOP ====================

      const shopStatus = isAdminCreating && status ? status : "pending";
      const shopDocStatus = isAdminCreating && documentationStatus
        ? documentationStatus
        : "unverified";
      const shopIsMostPopular = isAdminCreating ? !!isMostPopular : false;

      const description = shortDescription || shortShopDescription || "";

      // Parse location if it's a string (from FormData)
      let locationData = req.body.location;
      if (typeof locationData === "string") {
        try {
          locationData = JSON.parse(locationData);
        } catch {
          // Already parsed above, use loc
        }
      }

      const shopData = {
        shopName: shopName?.trim(),
        businessType: businessType?.trim(),
        shortDescription: description?.trim(),
        industrialAreaName: industrialAreaName?.trim() || "",
        fullAddress: fullAddress?.trim() || "",
        contactPhone: trimmedContactPhone,
        location: {
          type: "Point",
          coordinates: [loc.lng, loc.lat],
          formattedAddress: loc.formattedAddress || "",
        },
        ...SHOP_DOC_CATEGORIES.reduce(
          (acc, category) => ({ ...acc, ...categoryWriteFields(category, docUrls[category.field]) }),
          {}
        ),
        status: shopStatus,
        documentationStatus: shopDocStatus,
        isMostPopular: shopIsMostPopular,
      };

      if (brandsArray.length > 0) {
        shopData.brands = toObjectIdArray(brandsArray);
      }

      if (areasArray.length > 0) {
        shopData.industrialAreas = toObjectIdArray(areasArray);
      }

      if (modelsArray.length > 0) {
        shopData.models = toObjectIdArray(modelsArray);
      }

      if (yearsArray.length > 0) {
        shopData.years = toObjectIdArray(yearsArray);
      }

      // Owner (merchant) + shop are created together: in a transaction when the
      // cluster supports it, otherwise with a compensating delete (see helper).
      ({ merchant, shop } = await createMerchantWithShop(userDoc, shopData));

    } catch (dbError) {
      // Rollback: Delete uploaded Cloudinary files
      await rollbackCloudinaryUploads(uploadedUrls);
      
      // Rollback: Delete created user if shop creation failed
      if (merchant && !shop) {
        await User.findByIdAndDelete(merchant._id);
      }
      
      throw dbError;
    }

    if (!isAdminCreating) {
      notifyAdmins("merchant_registered", {
        merchantId: merchant._id,
        shopId: shop._id,
        name: merchant.fullName || merchant.email,
        shopName: shop.shopName,
      });
    }

    // ==================== RESPONSE ====================

    res.status(201).json({
      message: isAdminCreating
        ? "Merchant created successfully."
        : "Merchant registered successfully. Awaiting admin approval.",
      user: {
        id: merchant._id,
        fullName: merchant.fullName,
        email: merchant.email,
        phone: merchant.phone,
        role: merchant.role,
        status: merchant.status,
      },
      shop: {
        id: shop._id,
        shopName: shop.shopName,
        status: shop.status,
        documentationStatus: shop.documentationStatus,
        tradeLicense: shop.tradeLicense,
        nationalId: shop.nationalId,
        shopFrontPhoto: shop.shopFrontPhoto,
        documents: getShopDocumentMap(shop),
      },
    });
  } catch (err) {
    console.error("registerMerchant error:", err);

    if (err.code === 11000) {
      const field = Object.keys(err.keyValue || {})[0] || "email";
      return fieldError(res, 409, {
        [field]: field === "email"
          ? "A user with this email already exists."
          : `${field} already exists.`,
      });
    }

    if (err.name === "ValidationError") {
      const errors = {};
      for (const [path, e] of Object.entries(err.errors)) errors[path] = e.message;
      return fieldError(res, 400, errors);
    }

    if (err.name === "CastError") {
      return fieldError(res, 400, { [err.path || "id"]: `Invalid value for ${err.path || "id"}.` });
    }

    res.status(500).json({ message: "Something went wrong while creating the merchant. Please try again." });
  }
};

/**
 * Helper: Rollback Cloudinary uploads on error
 */
const rollbackCloudinaryUploads = async (urls) => {
  if (!urls || urls.length === 0) return;

  for (const url of urls) {
    try {
      if (url && url.includes("cloudinary.com")) {
        const publicId = extractPublicId(url);
        if (publicId) {
          await deleteFromCloudinary(publicId);
          console.log(`Rollback: Deleted ${publicId}`);
        }
      }
    } catch (err) {
      console.error(`Rollback failed for ${url}:`, err.message);
    }
  }
};


// POST /api/auth/login (Admin/User/Merchant)
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).setOptions(INCLUDE_HIDDEN).select("+passwordHash");
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const passwordOk = await user.comparePassword(password);
    if (!passwordOk) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (user.role === ROLES.MERCHANT && user.status !== "active") {
      return res.status(403).json({
        message: `Merchant account is ${user.status}. Please contact support.`,
      });
    }

    if (user.role === ROLES.USER && user.status === "suspended") {
      return res.status(403).json({ message: "Your account has been suspended. Please contact support." });
    }

    // Update last login timestamp
    user.lastLoginAt = new Date();
    await user.save({ validateBeforeSave: false });

    const token = createToken(user);

    res.json({
      message: "Logged in",
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        status: user.status,
      },
      token,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// POST /api/auth/google (for Admin Panel)
export const googleAuth = async (req, res) => {
  try {
    const { googleId, email, fullName, avatar, isEmailVerified } = req.body;

    // Validate required fields
    if (!email || !googleId) {
      return res.status(400).json({
        success: false,
        message: "Google ID and email are required.",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Find existing user by email
    let user = await User.findOne({ email: normalizedEmail }).setOptions(INCLUDE_HIDDEN);

    if (!user) {
      // No account found - don't allow new registration via Google for admin panel
      return res.status(403).json({
        success: false,
        message: "No account found with this email. Please contact administrator.",
      });
    }

    // Check if user is admin or sub-admin
    if (![ROLES.ADMIN, ROLES.SUB_ADMIN].includes(user.role)) {
      return res.status(403).json({
        success: false,
        message: "Only admin users can access this admin panel.",
      });
    }

    // Check account status
    if (user.status === "suspended") {
      return res.status(403).json({
        success: false,
        message: "Your account has been suspended. Please contact support.",
      });
    }

    if (user.status === "rejected") {
      return res.status(403).json({
        success: false,
        message: "Your account has been rejected. Please contact support.",
      });
    }

    // Update user info if needed
    if (avatar && !user.avatar) {
      user.avatar = avatar;
    }
    if (!user.isEmailVerified && isEmailVerified) {
      user.isEmailVerified = true;
    }
    user.lastLoginAt = new Date();
    await user.save({ validateBeforeSave: false });

    // Generate token
    const token = createToken(user);

    res.json({
      success: true,
      message: "Google login successful",
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        status: user.status,
        avatar: user.avatar,
        isEmailVerified: user.isEmailVerified,
        lastLoginAt: user.lastLoginAt,
      },
      token,
    });
  } catch (err) {
    console.error("googleAuth error:", err);
    res.status(500).json({
      success: false,
      message: "Google authentication failed. Please try again.",
    });
  }
};

// POST /api/auth/mobile/google  — for mobile app users & merchants
export const mobileGoogleAuth = async (req, res) => {
  try {
    const { googleId, email, fullName, avatar } = req.body;

    if (!googleId || !email) {
      return res.status(400).json({ message: "Google ID and email are required." });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Try to find by googleId first, then fall back to email
    let user = await User.findOne({ $or: [{ googleId }, { email: normalizedEmail }] }).setOptions(INCLUDE_HIDDEN);

    if (!user) {
      // New user — register automatically via Google
      const placeholderHash = await User.hashPassword(googleId + JWT_SECRET);
      user = await User.create({
        fullName: fullName?.trim() || normalizedEmail.split("@")[0],
        email: normalizedEmail,
        googleId,
        avatar: avatar || null,
        role: ROLES.USER,
        status: "active",
        isEmailVerified: true,
        passwordHash: placeholderHash,
      });
      notifyAdmins("customer_registered", { userId: user._id, name: user.fullName || user.email });
    } else {
      // Existing user — link Google ID if not already linked
      if (!user.googleId) user.googleId = googleId;
      if (avatar && !user.avatar) user.avatar = avatar;
      if (!user.isEmailVerified) user.isEmailVerified = true;
      user.lastLoginAt = new Date();
      await user.save({ validateBeforeSave: false });
    }

    if (user.status === "suspended") {
      return res.status(403).json({ message: "Your account has been suspended. Please contact support." });
    }

    const token = createToken(user);

    res.json({
      message: "Google login successful",
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        status: user.status,
        avatar: user.avatar,
      },
      token,
    });
  } catch (err) {
    console.error("mobileGoogleAuth error:", err);
    if (err.code === 11000) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }
    res.status(500).json({ message: "Google authentication failed. Please try again." });
  }
};

// POST /api/auth/mobile/apple  — for iOS Apple Sign-In
export const mobileAppleAuth = async (req, res) => {
  try {
    const { appleId, email, fullName } = req.body;

    if (!appleId) {
      return res.status(400).json({ message: "Apple ID is required." });
    }

    // Try to find by appleId first, then fall back to email
    let user = await User.findOne({ appleId }).setOptions(INCLUDE_HIDDEN);

    if (!user && email) {
      user = await User.findOne({ email: email.toLowerCase().trim() }).setOptions(INCLUDE_HIDDEN);
    }

    if (!user) {
      // First time Apple sign-in — email is provided by Apple only on first auth
      if (!email) {
        return res.status(400).json({
          message: "Email is required for first-time Apple Sign-In. Please try again.",
        });
      }
      const normalizedEmail = email.toLowerCase().trim();
      const placeholderHash = await User.hashPassword(appleId + JWT_SECRET);
      user = await User.create({
        fullName: fullName?.trim() || normalizedEmail.split("@")[0],
        email: normalizedEmail,
        appleId,
        role: ROLES.USER,
        status: "active",
        isEmailVerified: true,
        passwordHash: placeholderHash,
      });
      notifyAdmins("customer_registered", { userId: user._id, name: user.fullName || user.email });
    } else {
      // Link Apple ID if not already set
      if (!user.appleId) user.appleId = appleId;
      user.lastLoginAt = new Date();
      await user.save({ validateBeforeSave: false });
    }

    if (user.status === "suspended") {
      return res.status(403).json({ message: "Your account has been suspended. Please contact support." });
    }

    const token = createToken(user);

    res.json({
      message: "Apple login successful",
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        status: user.status,
        avatar: user.avatar || null,
      },
      token,
    });
  } catch (err) {
    console.error("mobileAppleAuth error:", err);
    if (err.code === 11000) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }
    res.status(500).json({ message: "Apple authentication failed. Please try again." });
  }
};

// ─── Forgot Password / OTP Flow ─────────────────────────────────────────────

const generateOtp = () =>
  Math.floor(100000 + Math.random() * 900000).toString();

/**
 * POST /api/auth/forgot-password
 * Sends a 6-digit OTP to the user's email
 */
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required." });

    const user = await User.findOne({ email: email.toLowerCase().trim() }).setOptions(INCLUDE_HIDDEN);
    // Always return success to avoid email enumeration
    if (!user) {
      return res.json({ message: "If that email exists, an OTP has been sent." });
    }

    const otp = generateOtp();
    const expiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    user.passwordResetOtp = otp;
    user.passwordResetOtpExpiry = expiry;
    await user.save({ validateBeforeSave: false });

    await sendOtpEmail(user.email, otp);

    res.json({ message: "OTP sent to your email." });
  } catch (err) {
    console.error("forgotPassword error:", err);
    res.status(500).json({ message: "Failed to send OTP. Please try again." });
  }
};

/**
 * POST /api/auth/verify-otp
 * Verifies the OTP is correct and not expired
 */
export const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ message: "Email and OTP are required." });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).setOptions(INCLUDE_HIDDEN)
      .select("+passwordResetOtp +passwordResetOtpExpiry");

    if (!user || !user.passwordResetOtp) {
      return res.status(400).json({ message: "Invalid or expired OTP." });
    }

    if (user.passwordResetOtp !== otp) {
      return res.status(400).json({ message: "Incorrect OTP. Please try again." });
    }

    if (new Date() > user.passwordResetOtpExpiry) {
      return res.status(400).json({ message: "OTP has expired. Please request a new one." });
    }

    res.json({ message: "OTP verified successfully." });
  } catch (err) {
    console.error("verifyOtp error:", err);
    res.status(500).json({ message: "OTP verification failed. Please try again." });
  }
};

/**
 * POST /api/auth/reset-password
 * Resets the password after OTP is verified
 */
export const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) {
      return res.status(400).json({ message: "Email, OTP, and new password are required." });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ message: "Password must be at least 8 characters." });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).setOptions(INCLUDE_HIDDEN)
      .select("+passwordResetOtp +passwordResetOtpExpiry +passwordHash");

    if (!user || !user.passwordResetOtp) {
      return res.status(400).json({ message: "Invalid or expired OTP." });
    }

    if (user.passwordResetOtp !== otp) {
      return res.status(400).json({ message: "Incorrect OTP." });
    }

    if (new Date() > user.passwordResetOtpExpiry) {
      return res.status(400).json({ message: "OTP has expired. Please request a new one." });
    }

    user.passwordHash = await User.hashPassword(newPassword);
    user.passwordResetOtp = null;
    user.passwordResetOtpExpiry = null;
    await user.save({ validateBeforeSave: false });

    res.json({ message: "Password reset successfully." });
  } catch (err) {
    console.error("resetPassword error:", err);
    res.status(500).json({ message: "Password reset failed. Please try again." });
  }
};

/**
 * DELETE /api/auth/push-token  { expoPushToken? }
 * Called by the app on logout so this device stops receiving the account's pushes.
 * With a token in the body, only clears it if it still matches (another device may own the account's current token).
 */
export const clearPushToken = async (req, res) => {
  try {
    const raw = req.body?.expoPushToken;
    const filter = { _id: req.user._id };
    if (typeof raw === 'string' && raw.trim()) filter.expoPushToken = raw.trim();
    const r = await User.updateOne(filter, { $set: { expoPushToken: null } }).setOptions(INCLUDE_HIDDEN);
    return res.json({ message: 'Push token cleared.', cleared: (r.modifiedCount || 0) > 0 });
  } catch (err) {
    console.error('clearPushToken error:', err?.message);
    return res.status(500).json({ message: 'Failed to clear push token.' });
  }
};

/**
 * POST /api/auth/push-token
 * Save Expo push token for the logged-in user
 */
export const updatePushToken = async (req, res) => {
  try {
    const { expoPushToken } = req.body;

    if (!expoPushToken || typeof expoPushToken !== 'string') {
      return res.status(400).json({ message: 'expoPushToken is required.' });
    }

    const normalized = expoPushToken.trim();
    const isExpoToken = /^(ExponentPushToken|ExpoPushToken)\[[^\]]+\]$/.test(normalized);
    if (!isExpoToken) {
      return res.status(400).json({ message: 'Invalid Expo push token format.' });
    }

    await User.findByIdAndUpdate(req.user._id, { expoPushToken: normalized }, { new: false }).setOptions(INCLUDE_HIDDEN);
    // One device token belongs to one account: when someone else logs in on the
    // same device, the previous account stops receiving that device's pushes.
    await User.updateMany(
      { expoPushToken: normalized, _id: { $ne: req.user._id } },
      { $set: { expoPushToken: null } }
    ).setOptions(INCLUDE_HIDDEN);
    return res.json({ message: 'Push token saved successfully.' });
  } catch (err) {
    console.error('updatePushToken error:', err);
    return res.status(500).json({ message: 'Failed to save push token.' });
  }
};