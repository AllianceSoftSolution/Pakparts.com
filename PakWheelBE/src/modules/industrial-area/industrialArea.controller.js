import IndustrialArea from "./industrialArea.model.js";
import Shop from "../shops/shop.model.js";
import { buildListSort } from "../../utils/listSort.js";

/**
 * ADMIN: Create industrial area
 * POST /api/admin/industrial-areas
 */
export const createIndustrialArea = async (req, res) => {
  try {
    const { name, city, country } = req.body;

    const exists = await IndustrialArea.findOne({
      name: new RegExp(`^${name}$`, "i"),
    });

    if (exists) {
      return res
        .status(409)
        .json({ message: "Industrial area with this name already exists" });
    }

    const area = await IndustrialArea.create({ name, city, country });

    return res.status(201).json({ message: "Industrial area created", area });
  } catch (err) {
    console.error("createIndustrialArea error:", err);
    if (err.code === 11000) {
      return res
        .status(409)
        .json({ message: "Industrial area with this name already exists" });
    }
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * ADMIN/PUBLIC: List industrial areas
 * GET /api/admin/industrial-areas?search=&page=&limit=
 * GET /api/industrial-areas?search=&page=&limit=
 */
export const listIndustrialAreas = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const skip = (page - 1) * limit;
    const search = (req.query.search || "").trim();

    const filter = {};
    if (search) {
      const regex = new RegExp(search, "i");
      filter.$or = [{ name: regex }, { city: regex }, { country: regex }];
    }

    const [items, total] = await Promise.all([
      IndustrialArea.find(filter).sort(buildListSort(req.query, { name: "name", city: "city", country: "country", createdAt: "createdAt" }, { createdAt: -1 })).skip(skip).limit(limit),
      IndustrialArea.countDocuments(filter),
    ]);

    const totalPages = Math.max(Math.ceil(total / limit), 1);

    return res.json({
      data: items.map((a) => ({
        id: a._id,
        name: a.name,
        city: a.city,
        country: a.country,
        createdAt: a.createdAt,
      })),
      meta: { page, limit, total, totalPages },
    });
  } catch (err) {
    console.error("listIndustrialAreas error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * ADMIN/PUBLIC: Get single industrial area
 * GET /api/admin/industrial-areas/:industrialAreaId
 * GET /api/industrial-areas/:industrialAreaId
 */
export const getIndustrialAreaById = async (req, res) => {
  try {
    const { industrialAreaId } = req.params;
    const area = await IndustrialArea.findById(industrialAreaId);

    if (!area) {
      return res.status(404).json({ message: "Industrial area not found" });
    }

    return res.json({ area });
  } catch (err) {
    console.error("getIndustrialAreaById error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * ADMIN: Update industrial area
 * PATCH /api/admin/industrial-areas/:industrialAreaId
 */
export const updateIndustrialArea = async (req, res) => {
  try {
    const { industrialAreaId } = req.params;
    const updates = {};

    ["name", "city", "country"].forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    // Optional: case-insensitive duplicate check when updating name
    if (updates.name) {
      const exists = await IndustrialArea.findOne({
        _id: { $ne: industrialAreaId },
        name: new RegExp(`^${updates.name}$`, "i"),
      });
      if (exists) {
        return res
          .status(409)
          .json({ message: "Industrial area with this name already exists" });
      }
    }

    const area = await IndustrialArea.findByIdAndUpdate(
      industrialAreaId,
      updates,
      { new: true, runValidators: true }
    );

    if (!area) {
      return res.status(404).json({ message: "Industrial area not found" });
    }

    return res.json({ message: "Industrial area updated", area });
  } catch (err) {
    console.error("updateIndustrialArea error:", err);
    if (err.code === 11000) {
      return res
        .status(409)
        .json({ message: "Industrial area with this name already exists" });
    }
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * ADMIN: Delete industrial area
 * DELETE /api/admin/industrial-areas/:industrialAreaId
 * Safety: prevent deletion if shops reference this area
 */
export const deleteIndustrialArea = async (req, res) => {
  try {
    const { industrialAreaId } = req.params;

    // ✅ UPDATED for new Shop model (industrialAreas: [ObjectId])
    const shopsUsingArea = await Shop.countDocuments({
      industrialAreas: industrialAreaId,
    });

    if (shopsUsingArea > 0) {
      return res.status(400).json({
        message:
          "Cannot delete this industrial area because there are shops linked to it.",
      });
    }

    const deleted = await IndustrialArea.findByIdAndDelete(industrialAreaId);
    if (!deleted) {
      return res.status(404).json({ message: "Industrial area not found" });
    }

    return res.json({ message: "Industrial area deleted" });
  } catch (err) {
    console.error("deleteIndustrialArea error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};