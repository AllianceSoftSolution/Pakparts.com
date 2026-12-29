// import Brand from "./brands.model.js";

// /**
//  * ADMIN: Create brand
//  * POST /api/admin/brands
//  */
// export const createBrand = async (req, res) => {
//   try {
//     let { name, description, image, status } = req.body;

//     if (!name || !name.trim()) {
//       return res.status(400).json({ message: "Brand name is required" });
//     }

//     const normalizedName = name.trim();

//     const existing = await Brand.findOne({ name: normalizedName });
//     if (existing) {
//       return res.status(409).json({ message: "Brand name already exists" });
//     }

//     const brand = await Brand.create({
//       name: normalizedName,
//       description,
//       image,
//       status: status || "active",
//       createdBy: req.user ? req.user._id : null,
//     });

//     res.status(201).json({ message: "Brand created", brand });
//   } catch (err) {
//     console.error(err);
//     if (err.code === 11000) {
//       // either name or slug unique index hit
//       return res.status(409).json({ message: "Brand name already exists" });
//     }
//     res.status(500).json({ message: "Server error" });
//   }
// };

// /**
//  * ADMIN: List brands (optionally filter by status)
//  * GET /api/admin/brands?status=active|inactive
//  */
// export const getBrands = async (req, res) => {
//   try {
//     const { status } = req.query;
//     const filter = {};
//     if (status && ["active", "inactive"].includes(status)) {
//       filter.status = status;
//     }

//     const brands = await Brand.find(filter).sort({ createdAt: -1 });

//     res.json({ brands });
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ message: "Server error" });
//   }
// };

// /**
//  * ADMIN: Get single brand
//  * GET /api/admin/brands/:brandId
//  */
// export const getBrand = async (req, res) => {
//   try {
//     const { brandId } = req.params;
//     const brand = await Brand.findById(brandId);
//     if (!brand) {
//       return res.status(404).json({ message: "Brand not found" });
//     }
//     res.json({ brand });
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ message: "Server error" });
//   }
// };

// /**
//  * ADMIN: Update brand
//  * PATCH /api/admin/brands/:brandId
//  */
// export const updateBrand = async (req, res) => {
//   try {
//     const { brandId } = req.params;
//     const updates = {};

//     ["name", "description", "image", "status"].forEach((field) => {
//       if (req.body[field] !== undefined) updates[field] = req.body[field];
//     });

//     const brand = await Brand.findByIdAndUpdate(brandId, updates, {
//       new: true,
//       runValidators: true,
//     });

//     if (!brand) {
//       return res.status(404).json({ message: "Brand not found" });
//     }

//     res.json({ message: "Brand updated", brand });
//   } catch (err) {
//     console.error(err);
//     if (err.code === 11000) {
//       return res.status(409).json({ message: "Brand name already exists" });
//     }
//     res.status(500).json({ message: "Server error" });
//   }
// };

// /**
//  * ADMIN: Update brand status only
//  * PATCH /api/admin/brands/:brandId/status
//  */
// export const updateBrandStatus = async (req, res) => {
//   try {
//     const { brandId } = req.params;
//     const { status } = req.body;

//     const brand = await Brand.findByIdAndUpdate(
//       brandId,
//       { status },
//       { new: true, runValidators: true }
//     );

//     if (!brand) {
//       return res.status(404).json({ message: "Brand not found" });
//     }

//     res.json({ message: "Brand status updated", brand });
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ message: "Server error" });
//   }
// };

// /**
//  * ADMIN: Delete brand (hard delete; you can convert to soft delete later)
//  * DELETE /api/admin/brands/:brandId
//  */
// export const deleteBrand = async (req, res) => {
//   try {
//     const { brandId } = req.params;

//     const brand = await Brand.findByIdAndDelete(brandId);
//     if (!brand) {
//       return res.status(404).json({ message: "Brand not found" });
//     }

//     res.json({ message: "Brand deleted" });
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ message: "Server error" });
//   }
// };

// /**
//  * PUBLIC: List active brands (for dropdowns, etc.)
//  * GET /api/brands
//  */
// export const listActiveBrands = async (req, res) => {
//   try {
//     const brands = await Brand.find({ status: "active" }).sort({ name: 1 });

//     res.json({ brands });
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ message: "Server error" });
//   }
// };



// modules/brands/brands.controller.js
import Brand from "./brands.model.js";
import { deleteFromCloudinary, extractPublicId } from "../../services/cloudinary.service.js";
import { buildListSort } from "../../utils/listSort.js";

/**
 * Helper: Delete Cloudinary file if it's a Cloudinary URL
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
 * ADMIN: Create brand
 * POST /api/admin/brands
 */
export const createBrand = async (req, res) => {
  try {
    let { name, description, image, status } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Brand name is required" });
    }

    const normalizedName = name.trim();

    const existing = await Brand.findOne({ name: normalizedName });
    if (existing) {
      return res.status(409).json({ message: "Brand name already exists" });
    }

    const brand = await Brand.create({
      name: normalizedName,
      description: description?.trim() || "",
      image: image || "", // Cloudinary URL or empty
      status: status || "active",
      createdBy: req.user ? req.user._id : null,
    });

    res.status(201).json({ message: "Brand created", brand });
  } catch (err) {
    console.error("createBrand error:", err);
    if (err.code === 11000) {
      return res.status(409).json({ message: "Brand name already exists" });
    }
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * ADMIN: List brands (optionally filter by status)
 * GET /api/admin/brands?status=active|inactive
 */
export const getBrands = async (req, res) => {
  try {
    const { status, search, page = 1, limit = 50 } = req.query;
    
    const filter = {};
    
    if (status && ["active", "inactive"].includes(status)) {
      filter.status = status;
    }

    // Optional search
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      filter.$or = [
        { name: regex },
        { description: regex },
      ];
    }

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 100);
    const skip = (pageNum - 1) * limitNum;

    const [brands, total] = await Promise.all([
      Brand.find(filter)
        .sort(buildListSort(req.query, { name: "name", status: "status", createdAt: "createdAt" }, { createdAt: -1 }))
        .skip(skip)
        .limit(limitNum)
        .populate("createdBy", "fullName email"),
      Brand.countDocuments(filter),
    ]);

    const totalPages = Math.max(Math.ceil(total / limitNum), 1);

    res.json({ 
      brands,
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages,
        hasNextPage: pageNum < totalPages,
      },
    });
  } catch (err) {
    console.error("getBrands error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * ADMIN: Get single brand
 * GET /api/admin/brands/:brandId
 */
export const getBrand = async (req, res) => {
  try {
    const { brandId } = req.params;
    
    const brand = await Brand.findById(brandId)
      .populate("createdBy", "fullName email");
    
    if (!brand) {
      return res.status(404).json({ message: "Brand not found" });
    }
    
    res.json({ brand });
  } catch (err) {
    console.error("getBrand error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * ADMIN: Update brand
 * PATCH /api/admin/brands/:brandId
 * 
 * - Automatically deletes old Cloudinary image when replaced
 */
export const updateBrand = async (req, res) => {
  try {
    const { brandId } = req.params;
    const { name, description, image, status } = req.body;

    const brand = await Brand.findById(brandId);
    if (!brand) {
      return res.status(404).json({ message: "Brand not found" });
    }

    // Check for duplicate name (if name is being changed)
    if (name !== undefined && name.trim() !== brand.name) {
      const existing = await Brand.findOne({ 
        name: name.trim(),
        _id: { $ne: brandId },
      });
      if (existing) {
        return res.status(409).json({ message: "Brand name already exists" });
      }
      brand.name = name.trim();
    }

    // Update description
    if (description !== undefined) {
      brand.description = description.trim();
    }

    // Update image - delete old Cloudinary file if replaced
    if (image !== undefined && image !== brand.image) {
      // Delete old image from Cloudinary
      if (brand.image) {
        await deleteCloudinaryFile(brand.image);
      }
      brand.image = image;
    }

    // Update status
    if (status !== undefined && ["active", "inactive"].includes(status)) {
      brand.status = status;
    }

    await brand.save();

    res.json({ message: "Brand updated", brand });
  } catch (err) {
    console.error("updateBrand error:", err);
    if (err.code === 11000) {
      return res.status(409).json({ message: "Brand name already exists" });
    }
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * ADMIN: Update brand status only
 * PATCH /api/admin/brands/:brandId/status
 */
export const updateBrandStatus = async (req, res) => {
  try {
    const { brandId } = req.params;
    const { status } = req.body;

    if (!status || !["active", "inactive"].includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    const brand = await Brand.findByIdAndUpdate(
      brandId,
      { status },
      { new: true, runValidators: true }
    );

    if (!brand) {
      return res.status(404).json({ message: "Brand not found" });
    }

    res.json({ message: "Brand status updated", brand });
  } catch (err) {
    console.error("updateBrandStatus error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * ADMIN: Delete brand
 * DELETE /api/admin/brands/:brandId
 * 
 * - Automatically deletes Cloudinary image
 */
export const deleteBrand = async (req, res) => {
  try {
    const { brandId } = req.params;

    const brand = await Brand.findById(brandId);
    if (!brand) {
      return res.status(404).json({ message: "Brand not found" });
    }

    // Delete image from Cloudinary
    if (brand.image) {
      await deleteCloudinaryFile(brand.image);
    }

    await Brand.findByIdAndDelete(brandId);

    res.json({ message: "Brand deleted" });
  } catch (err) {
    console.error("deleteBrand error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * PUBLIC: List active brands (for dropdowns, mobile app, etc.)
 * GET /api/brands?letter=A&page=1&limit=20
 */
export const listActiveBrands = async (req, res) => {
  try {
    const { letter, page = 1, limit = 50, search } = req.query;

    const filter = { status: "active" };

    // Filter by starting letter
    if (letter && letter !== "All") {
      filter.name = new RegExp(`^${letter}`, "i");
    }

    // Search filter
    if (search && search.trim()) {
      filter.name = new RegExp(search.trim(), "i");
    }

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 100);
    const skip = (pageNum - 1) * limitNum;

    const [brands, total] = await Promise.all([
      Brand.find(filter)
        .select("name description image status createdAt")
        .sort({ name: 1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Brand.countDocuments(filter),
    ]);

    const totalPages = Math.max(Math.ceil(total / limitNum), 1);
    // Public list: let the CDN (Vercel edge) serve it for a minute and refresh in the
    // background, so app launches don't wait on a cold function + DB connect.
    if (!req.headers.authorization) res.set("Cache-Control", "public, max-age=0, s-maxage=60, stale-while-revalidate=600");

    res.json({ 
      brands,
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages,
        hasNextPage: pageNum < totalPages,
      },
    });
  } catch (err) {
    console.error("listActiveBrands error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * PUBLIC: Get popular brands
 * GET /api/brands/popular?limit=10
 */
export const getPopularBrands = async (req, res) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);

    // For now, just return active brands sorted by name
    // Later you can add a "priority" or "popularity" field
    const brands = await Brand.find({ status: "active" })
      .select("name description image")
      .sort({ name: 1 })
      .limit(limit);

    res.json({ brands });
  } catch (err) {
    console.error("getPopularBrands error:", err);
    res.status(500).json({ message: "Server error" });
  }
};