import mongoose from "mongoose";
import CarModel from "./carModel.model.js";
import Brand from "../brands/brands.model.js";
import { deleteFromCloudinary, extractPublicId } from "../../services/cloudinary.service.js";
import { BULK_MODELS_MAX, normalizeBulkModelEntries } from "../../validators/carModel.validator.js";
import { buildListSort } from "../../utils/listSort.js";

/**
 * Helper: Delete Cloudinary file if it's a Cloudinary URL
 */
const deleteCloudinaryFile = async (url) => {
  if (!url || typeof url !== "string") return false;
  if (!url.includes("cloudinary.com") && !url.includes("res.cloudinary.com")) {
    return false;
  }
  try {
    const publicId = extractPublicId(url);
    if (publicId) {
      await deleteFromCloudinary(publicId);
      return true;
    }
  } catch (err) {
    console.error(`Failed to delete Cloudinary file: ${url}`, err.message);
  }
  return false;
};

/**
 * ADMIN: Create model
 * POST /api/admin/models
 */
export const createCarModel = async (req, res) => {
  try {
    const { name, brand, description, image, status } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Model name is required" });
    }
    if (!brand) {
      return res.status(400).json({ message: "Brand is required" });
    }

    const normalizedName = name.trim();

    const existing = await CarModel.findOne({ name: normalizedName, brand });
    if (existing) {
      return res.status(409).json({ message: "Model name already exists for this brand" });
    }

    const carModel = await CarModel.create({
      name: normalizedName,
      brand,
      description: description?.trim() || "",
      image: image || "",
      status: status || "active",
      createdBy: req.user ? req.user._id : null,
    });

    res.status(201).json({ message: "Model created", model: carModel });
  } catch (err) {
    console.error("createCarModel error:", err);
    if (err.code === 11000) {
      return res.status(409).json({ message: "Model name already exists for this brand" });
    }
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * Helper: map an insertMany(ordered:false) failure to per-item errors.
 * Returns null when the error is not a bulk write error.
 */
const mapInsertManyFailure = (err) => {
  if (!Array.isArray(err?.writeErrors)) return null;
  return {
    insertedDocs: Array.isArray(err.insertedDocs) ? err.insertedDocs : [],
    writeErrors: err.writeErrors.map((we) => ({
      index: we.index ?? we.err?.index,
      code: we.code ?? we.err?.code,
    })),
  };
};

/**
 * ADMIN: Bulk create models under one brand
 * POST /api/admin/models/bulk
 * Body: { brand, models: [{ name, description?, image?, status? }], dryRun? }
 *
 * All-or-nothing validation: if any entry is invalid, duplicated within the
 * batch, or already exists for the brand (same exact-name rule as single
 * create), nothing is created and per-item errors are returned:
 *   { message, errors: [{ index, field, message }] }
 * With dryRun=true the same checks run but nothing is written (the admin
 * panel uses this before uploading images).
 */
export const bulkCreateCarModels = async (req, res) => {
  try {
    const { brand, models, dryRun } = req.body;

    if (!brand) {
      return res.status(400).json({ message: "Brand is required" });
    }
    if (!Array.isArray(models) || !models.length) {
      return res.status(400).json({ message: "At least one model is required" });
    }
    if (models.length > BULK_MODELS_MAX) {
      return res.status(400).json({ message: `You can add at most ${BULK_MODELS_MAX} models at once` });
    }

    const { items, errors } = normalizeBulkModelEntries(models);
    if (errors.length) {
      return res.status(400).json({ message: "Some models are invalid", errors });
    }

    const brandExists = await Brand.exists({ _id: brand });
    if (!brandExists) {
      return res.status(404).json({ message: "Brand not found" });
    }

    // Same uniqueness rule as single create: exact name within the brand
    const existing = await CarModel.find({
      brand,
      name: { $in: items.map((item) => item.name) },
    }).select("name");
    const existingNames = new Set(existing.map((doc) => doc.name));
    const duplicateErrors = items.flatMap((item, index) =>
      existingNames.has(item.name)
        ? [{ index, field: "name", message: "Model name already exists for this brand" }]
        : []
    );
    if (duplicateErrors.length) {
      return res.status(409).json({
        message:
          duplicateErrors.length === 1
            ? "Model name already exists for this brand"
            : `${duplicateErrors.length} model names already exist for this brand`,
        errors: duplicateErrors,
      });
    }

    if (dryRun === true || dryRun === "true") {
      return res.json({ message: "Validation passed", valid: true, count: items.length });
    }

    const docs = items.map((item) => ({
      ...item,
      brand,
      createdBy: req.user ? req.user._id : null,
    }));

    let created = [];
    let writeErrors = [];
    try {
      created = await CarModel.insertMany(docs, { ordered: false });
    } catch (err) {
      // e.g. a concurrent request created one of the names in the meantime
      const failure = mapInsertManyFailure(err);
      if (!failure) throw err;
      created = failure.insertedDocs;
      writeErrors = failure.writeErrors.map(({ index, code }) => ({
        index,
        field: "name",
        message: code === 11000 ? "Model name already exists for this brand" : "Failed to create model",
      }));
    }

    if (!created.length) {
      return res.status(409).json({ message: "No models were created", errors: writeErrors });
    }

    const message = writeErrors.length
      ? `Created ${created.length} model(s), ${writeErrors.length} failed`
      : created.length === 1
        ? "Model created"
        : `${created.length} models created`;

    res.status(201).json({ message, count: created.length, models: created, errors: writeErrors });
  } catch (err) {
    console.error("bulkCreateCarModels error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * ADMIN: List models (optionally filter by status, brand, search)
 * GET /api/admin/models?status=active|inactive&brand=xxx&search=xxx
 */
export const getCarModels = async (req, res) => {
  try {
    const { status, brand, search, page = 1, limit = 50 } = req.query;

    const filter = {};

    if (status && ["active", "inactive"].includes(status)) {
      filter.status = status;
    }

    // brand accepts a single id or a comma-separated list (?brand=id1,id2)
    if (brand) {
      const brandIds = String(brand).split(",").map((s) => s.trim()).filter(Boolean);
      const invalid = brandIds.filter((id) => !mongoose.Types.ObjectId.isValid(id));
      if (invalid.length) {
        return res.status(400).json({ message: `Invalid brand id: ${invalid.join(", ")}` });
      }
      filter.brand = brandIds.length === 1 ? brandIds[0] : { $in: brandIds };
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      filter.$or = [{ name: regex }, { description: regex }];
    }

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 100);
    const skip = (pageNum - 1) * limitNum;

    const [models, total] = await Promise.all([
      CarModel.find(filter)
        .sort(buildListSort(req.query, { name: "name", status: "status", createdAt: "createdAt" }, { createdAt: -1 }))
        .skip(skip)
        .limit(limitNum)
        .populate("brand", "name")
        .populate("createdBy", "fullName email"),
      CarModel.countDocuments(filter),
    ]);

    const totalPages = Math.max(Math.ceil(total / limitNum), 1);

    res.json({
      models,
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages,
        hasNextPage: pageNum < totalPages,
      },
    });
  } catch (err) {
    console.error("getCarModels error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * ADMIN: Get single model
 * GET /api/admin/models/:modelId
 */
export const getCarModel = async (req, res) => {
  try {
    const { modelId } = req.params;

    const carModel = await CarModel.findById(modelId)
      .populate("brand", "name")
      .populate("createdBy", "fullName email");

    if (!carModel) {
      return res.status(404).json({ message: "Model not found" });
    }

    res.json({ model: carModel });
  } catch (err) {
    console.error("getCarModel error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * ADMIN: Update model
 * PATCH /api/admin/models/:modelId
 */
export const updateCarModel = async (req, res) => {
  try {
    const { modelId } = req.params;
    const { name, brand, description, image, status } = req.body;

    const carModel = await CarModel.findById(modelId);
    if (!carModel) {
      return res.status(404).json({ message: "Model not found" });
    }

    // Check for duplicate name within the same brand
    const checkBrand = brand || carModel.brand;
    if (name !== undefined && (name.trim() !== carModel.name || (brand && brand !== String(carModel.brand)))) {
      const existing = await CarModel.findOne({
        name: name.trim(),
        brand: checkBrand,
        _id: { $ne: modelId },
      });
      if (existing) {
        return res.status(409).json({ message: "Model name already exists for this brand" });
      }
      carModel.name = name.trim();
    }

    if (brand !== undefined) {
      carModel.brand = brand;
    }

    if (description !== undefined) {
      carModel.description = description.trim();
    }

    if (image !== undefined && image !== carModel.image) {
      if (carModel.image) {
        await deleteCloudinaryFile(carModel.image);
      }
      carModel.image = image;
    }

    if (status !== undefined && ["active", "inactive"].includes(status)) {
      carModel.status = status;
    }

    await carModel.save();

    res.json({ message: "Model updated", model: carModel });
  } catch (err) {
    console.error("updateCarModel error:", err);
    if (err.code === 11000) {
      return res.status(409).json({ message: "Model name already exists for this brand" });
    }
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * ADMIN: Delete model
 * DELETE /api/admin/models/:modelId
 */
export const deleteCarModel = async (req, res) => {
  try {
    const { modelId } = req.params;

    const carModel = await CarModel.findByIdAndDelete(modelId);
    if (!carModel) {
      return res.status(404).json({ message: "Model not found" });
    }

    if (carModel.image) {
      await deleteCloudinaryFile(carModel.image);
    }

    res.json({ message: "Model deleted" });
  } catch (err) {
    console.error("deleteCarModel error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * PUBLIC: List active models (for dropdowns, filter by brand)
 * GET /api/models?brand=xxx
 */
export const listActiveCarModels = async (req, res) => {
  try {
    const { brand } = req.query;
    const filter = { status: "active" };

    if (brand) {
      filter.brand = brand;
    }

    const models = await CarModel.find(filter)
      .sort({ name: 1 })
      .populate("brand", "name");

    res.json({ models });
  } catch (err) {
    console.error("listActiveCarModels error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
