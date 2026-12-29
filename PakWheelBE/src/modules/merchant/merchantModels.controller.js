import CarModel from "../models/carModel.model.js";
import Year from "../years/year.model.js";
import { uploadToCloudinary } from "../../services/cloudinary.service.js";

/**
 * Merchant: Create or find a car model by name + brand.
 * POST /api/merchant/models
 * Body: { name, brandId }
 *
 * If a model with the same name (case-insensitive) already exists under
 * the given brand, the existing record is returned. Otherwise a new one
 * is created. This means the global CarModel catalogue is shared, but
 * any merchant can add missing models to it.
 */
export const createOrFindModel = async (req, res) => {
  try {
    const { name, brandId } = req.body;

    if (!name?.trim()) {
      return res.status(400).json({ message: "Model name is required" });
    }
    if (!brandId) {
      return res.status(400).json({ message: "Brand is required" });
    }

    const normalizedName = name.trim();
    // Escape regex special chars to avoid injection
    const escapedName = normalizedName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    // Case-insensitive lookup first
    let model = await CarModel.findOne({
      name: { $regex: new RegExp(`^${escapedName}$`, "i") },
      brand: brandId,
    }).populate("brand", "name image");

    if (!model) {
      try {
        model = await CarModel.create({
          name: normalizedName,
          brand: brandId,
          status: "active",
          createdBy: req.user._id,
        });
        await model.populate("brand", "name image");
      } catch (createErr) {
        // Handle race condition: another request created it between our find and create
        if (createErr.code === 11000) {
          model = await CarModel.findOne({
            name: { $regex: new RegExp(`^${escapedName}$`, "i") },
            brand: brandId,
          }).populate("brand", "name image");
          if (!model) {
            return res.status(500).json({ message: "Failed to create model" });
          }
        } else {
          throw createErr;
        }
      }
    }

    res.status(200).json({ model });
  } catch (err) {
    console.error("createOrFindModel error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * Merchant: Create or find a year by year number + model.
 * POST /api/merchant/years
 * Body: { year, modelId }
 *
 * Same upsert logic: if year already exists for that model, return it.
 */
export const createOrFindYear = async (req, res) => {
  try {
    const { year, modelId } = req.body;

    if (!year) {
      return res.status(400).json({ message: "Year is required" });
    }
    if (!modelId) {
      return res.status(400).json({ message: "Model is required" });
    }

    const yearNum = parseInt(year, 10);
    if (isNaN(yearNum) || yearNum < 1900 || yearNum > 2100) {
      return res.status(400).json({ message: "Year must be between 1900 and 2100" });
    }

    let yearDoc = await Year.findOne({ year: yearNum, model: modelId }).populate({
      path: "model",
      select: "name brand",
      populate: { path: "brand", select: "name" },
    });

    if (!yearDoc) {
      try {
        yearDoc = await Year.create({
          year: yearNum,
          model: modelId,
          status: "active",
          createdBy: req.user._id,
        });
        await yearDoc.populate({
          path: "model",
          select: "name brand",
          populate: { path: "brand", select: "name" },
        });
      } catch (createErr) {
        if (createErr.code === 11000) {
          yearDoc = await Year.findOne({ year: yearNum, model: modelId }).populate({
            path: "model",
            select: "name brand",
            populate: { path: "brand", select: "name" },
          });
          if (!yearDoc) {
            return res.status(500).json({ message: "Failed to create year" });
          }
        } else {
          throw createErr;
        }
      }
    }

    res.status(200).json({ year: yearDoc });
  } catch (err) {
    console.error("createOrFindYear error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * Merchant: Toggle a car model's status between active and inactive.
 * PATCH /api/merchant/models/:modelId/status
 */
export const toggleModelStatus = async (req, res) => {
  try {
    const { modelId } = req.params;
    const model = await CarModel.findById(modelId);
    if (!model) {
      return res.status(404).json({ message: "Model not found" });
    }
    model.status = model.status === "active" ? "inactive" : "active";
    await model.save();
    await model.populate("brand", "name image");
    res.status(200).json({ model });
  } catch (err) {
    console.error("toggleModelStatus error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * Merchant: Toggle a year's status between active and inactive.
 * PATCH /api/merchant/years/:yearId/status
 */
export const toggleYearStatus = async (req, res) => {
  try {
    const { yearId } = req.params;
    const yearDoc = await Year.findById(yearId);
    if (!yearDoc) {
      return res.status(404).json({ message: "Year not found" });
    }
    yearDoc.status = yearDoc.status === "active" ? "inactive" : "active";
    await yearDoc.save();
    res.status(200).json({ year: yearDoc });
  } catch (err) {
    console.error("toggleYearStatus error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * Merchant: Upload / replace a year's photo.
 * PATCH /api/merchant/years/:yearId/image
 * Multipart: field "image"
 */
export const updateYearImage = async (req, res) => {
  try {
    const { yearId } = req.params;
    if (!req.file) {
      return res.status(400).json({ message: "No image file provided" });
    }
    const yearDoc = await Year.findById(yearId);
    if (!yearDoc) {
      return res.status(404).json({ message: "Year not found" });
    }
    const result = await uploadToCloudinary(req.file.buffer, {
      folder: "spare-parts/years",
      resourceType: "image",
      tags: ["year-photo"],
    });
    yearDoc.image = result.secure_url;
    await yearDoc.save();
    res.status(200).json({ year: yearDoc });
  } catch (err) {
    console.error("updateYearImage error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
