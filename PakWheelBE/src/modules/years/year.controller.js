import Year from "./year.model.js";
import CarModel from "../models/carModel.model.js";
import mongoose from "mongoose";
import { deleteFromCloudinary, extractPublicId } from "../../services/cloudinary.service.js";
import { BULK_YEAR_ENTRIES_MAX, normalizeBulkYearEntries } from "../../validators/year.validator.js";
import { buildListSort } from "../../utils/listSort.js";

const deleteCloudinaryFile = async (url) => {
  if (!url || typeof url !== "string") return false;
  if (!url.includes("cloudinary.com") && !url.includes("res.cloudinary.com")) return false;
  try {
    const publicId = extractPublicId(url);
    if (publicId) { await deleteFromCloudinary(publicId); return true; }
  } catch (err) {
    console.error(`Failed to delete Cloudinary file: ${url}`, err.message);
  }
  return false;
};

/**
 * ADMIN: Create year (single `year` or bulk `years[]`)
 * POST /api/admin/years
 */
export const createYear = async (req, res) => {
  try {
    const { year, years, model, status, image } = req.body;

    if (!model) {
      return res.status(400).json({ message: "Model is required" });
    }

    const rawYears = Array.isArray(years)
      ? years
      : year !== undefined && year !== null && year !== ""
        ? [year]
        : [];

    if (!rawYears.length) {
      return res.status(400).json({ message: "Year is required" });
    }

    const yearNums = [...new Set(rawYears.map((y) => parseInt(y, 10)))];
    for (const yearNum of yearNums) {
      if (Number.isNaN(yearNum) || yearNum < 1900 || yearNum > 2100) {
        return res.status(400).json({ message: "Year must be between 1900 and 2100" });
      }
    }

    const existing = await Year.find({ model, year: { $in: yearNums } }).select("year");
    const existingSet = new Set(existing.map((doc) => doc.year));
    const toCreate = yearNums.filter((y) => !existingSet.has(y));
    const skipped = yearNums.filter((y) => existingSet.has(y));

    if (!toCreate.length) {
      return res.status(409).json({
        message: "Year already exists for this model",
        created: [],
        skipped,
      });
    }

    const createdDocs = await Year.insertMany(
      toCreate.map((yearNum) => ({
        year: yearNum,
        model,
        image: image || "",
        status: status || "active",
        createdBy: req.user ? req.user._id : null,
      }))
    );

    const message = skipped.length
      ? `Created ${createdDocs.length} year(s), skipped ${skipped.length} existing`
      : createdDocs.length === 1
        ? "Year created"
        : "Years created";

    res.status(201).json({
      message,
      year: createdDocs[0],
      years: createdDocs,
      created: createdDocs.map((doc) => doc.year),
      skipped,
    });
  } catch (err) {
    console.error("createYear error:", err);
    if (err.code === 11000) {
      return res.status(409).json({ message: "Year already exists for this model" });
    }
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * ADMIN: Bulk create years for several models in one request
 * POST /api/admin/years/bulk
 * Body: { brand?, entries: [{ model, years: [2020, 2021], image?, status? }], dryRun? }
 *
 * Invalid entries (missing/unknown model, model used twice, model not in
 * `brand`, no/invalid years) reject the whole batch with per-entry errors:
 *   { message, errors: [{ index, field, message }] }
 * Years that already exist for a model are skipped, like the single
 * POST /api/admin/years does. If nothing at all can be created -> 409.
 * With dryRun=true the same checks run but nothing is written.
 */
export const bulkCreateYears = async (req, res) => {
  try {
    const { brand, entries, dryRun } = req.body;

    if (!Array.isArray(entries) || !entries.length) {
      return res.status(400).json({ message: "At least one model with years is required" });
    }
    if (entries.length > BULK_YEAR_ENTRIES_MAX) {
      return res.status(400).json({ message: `You can add at most ${BULK_YEAR_ENTRIES_MAX} models at once` });
    }

    const { items, errors } = normalizeBulkYearEntries(entries);
    if (errors.length) {
      return res.status(400).json({ message: "Some entries are invalid", errors });
    }

    const modelIds = items.map((item) => item.model);
    const modelDocs = await CarModel.find({ _id: { $in: modelIds } }).select("_id brand");
    const modelMap = new Map(modelDocs.map((doc) => [String(doc._id), doc]));
    const modelErrors = [];
    items.forEach((item, index) => {
      const doc = modelMap.get(item.model);
      if (!doc) {
        modelErrors.push({ index, field: "model", message: "Model not found" });
      } else if (brand && String(doc.brand) !== String(brand)) {
        modelErrors.push({ index, field: "model", message: "Model does not belong to the selected brand" });
      }
    });
    if (modelErrors.length) {
      return res.status(400).json({ message: "Some entries are invalid", errors: modelErrors });
    }

    const existing = await Year.find({
      $or: items.map((item) => ({ model: item.model, year: { $in: item.years } })),
    }).select("model year");
    const existingKeys = new Set(existing.map((doc) => `${doc.model}:${doc.year}`));

    const results = items.map((item, index) => ({
      index,
      model: item.model,
      toCreate: item.years.filter((y) => !existingKeys.has(`${item.model}:${y}`)),
      skipped: item.years.filter((y) => existingKeys.has(`${item.model}:${y}`)),
    }));
    const totalToCreate = results.reduce((sum, r) => sum + r.toCreate.length, 0);
    const totalSkipped = results.reduce((sum, r) => sum + r.skipped.length, 0);

    if (!totalToCreate) {
      return res.status(409).json({
        message: "All selected years already exist for these models",
        errors: results.map((r) => ({
          index: r.index,
          field: "years",
          message: `Already exists: ${r.skipped.join(", ")}`,
        })),
        results: results.map(({ index, model, skipped }) => ({ index, model, created: [], skipped })),
      });
    }

    if (dryRun === true || dryRun === "true") {
      return res.json({
        message: "Validation passed",
        valid: true,
        count: totalToCreate,
        skippedCount: totalSkipped,
        results: results.map(({ index, model, toCreate, skipped }) => ({ index, model, toCreate, skipped })),
      });
    }

    const docs = [];
    const docIndex = []; // docs[i] belongs to results[docIndex[i]]
    results.forEach((r) => {
      const item = items[r.index];
      r.toCreate.forEach((yearNum) => {
        docs.push({
          year: yearNum,
          model: item.model,
          image: item.image || "",
          status: item.status || "active",
          createdBy: req.user ? req.user._id : null,
        });
        docIndex.push(r.index);
      });
    });

    let createdDocs = [];
    const failedDocIdx = new Set();
    try {
      createdDocs = await Year.insertMany(docs, { ordered: false });
    } catch (err) {
      // e.g. a concurrent request created one of the years in the meantime
      if (!Array.isArray(err?.writeErrors)) throw err;
      createdDocs = Array.isArray(err.insertedDocs) ? err.insertedDocs : [];
      err.writeErrors.forEach((we) => failedDocIdx.add(we.index ?? we.err?.index));
    }

    const finalResults = results.map((r) => ({ index: r.index, model: r.model, created: [], skipped: [...r.skipped] }));
    docs.forEach((doc, i) => {
      const target = finalResults[docIndex[i]];
      if (failedDocIdx.has(i)) target.skipped.push(doc.year);
      else target.created.push(doc.year);
    });

    if (!createdDocs.length) {
      return res.status(409).json({
        message: "All selected years already exist for these models",
        errors: [],
        results: finalResults,
      });
    }

    const skippedCount = finalResults.reduce((sum, r) => sum + r.skipped.length, 0);
    const modelCount = finalResults.filter((r) => r.created.length).length;
    const message = skippedCount
      ? `Created ${createdDocs.length} year(s) for ${modelCount} model(s), skipped ${skippedCount} existing`
      : `Created ${createdDocs.length} year(s) for ${modelCount} model(s)`;

    res.status(201).json({
      message,
      count: createdDocs.length,
      skippedCount,
      years: createdDocs,
      results: finalResults,
    });
  } catch (err) {
    console.error("bulkCreateYears error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * ADMIN: List years (optionally filter by status, model, brand, search)
 * GET /api/admin/years?status=active|inactive&model=xxx&brand=xxx
 */
export const getYears = async (req, res) => {
  try {
    const { status, model, brand, search, page = 1, limit = 50 } = req.query;

    const filter = {};

    if (status && ["active", "inactive"].includes(status)) {
      filter.status = status;
    }

    // model accepts a single id or a comma-separated list (?model=id1,id2)
    const modelIds = model
      ? String(model).split(",").map((s) => s.trim()).filter(Boolean)
      : [];
    if (modelIds.length > 1) {
      const invalid = modelIds.filter((id) => !mongoose.Types.ObjectId.isValid(id));
      if (invalid.length) {
        return res.status(400).json({ message: `Invalid model id: ${invalid.join(", ")}` });
      }
      filter.model = { $in: modelIds.map((id) => new mongoose.Types.ObjectId(id)) };
    } else if (model && mongoose.Types.ObjectId.isValid(String(model))) {
      filter.model = new mongoose.Types.ObjectId(String(model));
    } else if (brand && mongoose.Types.ObjectId.isValid(String(brand))) {
      const brandId = new mongoose.Types.ObjectId(String(brand));
      const brandModels = await CarModel.find({ brand: brandId }).distinct("_id");
      filter.model = { $in: brandModels };
    }

    if (search && search.trim()) {
      const yearNum = parseInt(search.trim(), 10);
      if (!isNaN(yearNum)) {
        filter.year = yearNum;
      }
    }

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 100);
    const skip = (pageNum - 1) * limitNum;

    const [years, total] = await Promise.all([
      Year.find(filter)
        .sort(buildListSort(req.query, { year: "year", status: "status", createdAt: "createdAt" }, { year: -1 }))
        .skip(skip)
        .limit(limitNum)
        .populate({
          path: "model",
          select: "name brand",
          populate: { path: "brand", select: "name" },
        })
        .populate("createdBy", "fullName email"),
      Year.countDocuments(filter),
    ]);

    const totalPages = Math.max(Math.ceil(total / limitNum), 1);

    res.json({
      years,
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages,
        hasNextPage: pageNum < totalPages,
      },
    });
  } catch (err) {
    console.error("getYears error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * ADMIN: Get single year
 * GET /api/admin/years/:yearId
 */
export const getYear = async (req, res) => {
  try {
    const { yearId } = req.params;

    const yearDoc = await Year.findById(yearId)
      .populate({
        path: "model",
        select: "name brand",
        populate: { path: "brand", select: "name" },
      })
      .populate("createdBy", "fullName email");

    if (!yearDoc) {
      return res.status(404).json({ message: "Year not found" });
    }

    res.json({ year: yearDoc });
  } catch (err) {
    console.error("getYear error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * ADMIN: Update year
 * PATCH /api/admin/years/:yearId
 */
export const updateYear = async (req, res) => {
  try {
    const { yearId } = req.params;
    const { year, model, status } = req.body;

    const yearDoc = await Year.findById(yearId);
    if (!yearDoc) {
      return res.status(404).json({ message: "Year not found" });
    }

    const checkModel = model || yearDoc.model;
    const checkYear = year !== undefined ? parseInt(year, 10) : yearDoc.year;

    if (year !== undefined || model !== undefined) {
      if (checkYear !== yearDoc.year || (model && model !== String(yearDoc.model))) {
        const existing = await Year.findOne({
          year: checkYear,
          model: checkModel,
          _id: { $ne: yearId },
        });
        if (existing) {
          return res.status(409).json({ message: "Year already exists for this model" });
        }
      }
    }

    if (year !== undefined) {
      const yearNum = parseInt(year, 10);
      if (isNaN(yearNum) || yearNum < 1900 || yearNum > 2100) {
        return res.status(400).json({ message: "Year must be between 1900 and 2100" });
      }
      yearDoc.year = yearNum;
    }

    if (model !== undefined) {
      yearDoc.model = model;
    }

    if (status !== undefined && ["active", "inactive"].includes(status)) {
      yearDoc.status = status;
    }

    const { image } = req.body;
    if (image !== undefined && image !== yearDoc.image) {
      if (yearDoc.image) await deleteCloudinaryFile(yearDoc.image);
      yearDoc.image = image;
    }

    await yearDoc.save();

    res.json({ message: "Year updated", year: yearDoc });
  } catch (err) {
    console.error("updateYear error:", err);
    if (err.code === 11000) {
      return res.status(409).json({ message: "Year already exists for this model" });
    }
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * ADMIN: Delete year
 * DELETE /api/admin/years/:yearId
 */
export const deleteYear = async (req, res) => {
  try {
    const { yearId } = req.params;

    const yearDoc = await Year.findByIdAndDelete(yearId);
    if (!yearDoc) {
      return res.status(404).json({ message: "Year not found" });
    }

    if (yearDoc.image) await deleteCloudinaryFile(yearDoc.image);

    res.json({ message: "Year deleted" });
  } catch (err) {
    console.error("deleteYear error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * PUBLIC: List active years (for dropdowns, filter by model)
 * GET /api/years?model=xxx
 */
export const listActiveYears = async (req, res) => {
  try {
    const { model } = req.query;
    const filter = { status: "active" };

    if (model) {
      filter.model = model;
    }

    const years = await Year.find(filter)
      .sort({ year: -1 })
      .populate({
        path: "model",
        select: "name brand",
        populate: { path: "brand", select: "name" },
      });

    res.json({ years });
  } catch (err) {
    console.error("listActiveYears error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
