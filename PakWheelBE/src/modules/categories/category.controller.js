// modules/categories/category.controller.js
import Category from "./category.model.js";
import {
  success,
  created,
  badRequest,
  notFound,
} from "../../utils/apiResponse.js";

// POST /api/categories
export const createCategory = async (req, res, next) => {
  try {
    const { name, description, parent, isActive, sortOrder } = req.body;

    const existing = await Category.findOne({
      name: { $regex: new RegExp(`^${name}$`, "i") },
    });

    if (existing) {
      return badRequest(res, "Category with this name already exists");
    }

    const category = await Category.create({
      name,
      description,
      parent: parent || null,
      isActive,
      sortOrder,
    });

    return created(res, "Category created successfully", category);
  } catch (err) {
    next(err);
  }
};

// GET /api/categories
export const getCategories = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      search = "",
      isActive,
      parent,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = req.query;

    const query = {};

    if (search) {
      query.name = { $regex: search, $options: "i" };
    }

    if (isActive !== undefined) {
      query.isActive = isActive === "true";
    }

    if (parent) {
      query.parent = parent;
    }

    const sort = { [sortBy]: sortOrder === "desc" ? -1 : 1 };
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [categories, total] = await Promise.all([
      Category.find(query)
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit))
        .populate("parent", "name slug"),
      Category.countDocuments(query),
    ]);

    return success(res, "Categories fetched successfully", {
      categories,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / parseInt(limit)),
        totalItems: total,
        itemsPerPage: parseInt(limit),
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/categories/:id
export const getCategoryById = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id).populate(
      "parent",
      "name slug"
    );

    if (!category) {
      return notFound(res, "Category not found");
    }

    return success(res, "Category fetched successfully", category);
  } catch (err) {
    next(err);
  }
};

// PUT /api/categories/:id
export const updateCategory = async (req, res, next) => {
  try {
    const { name, description, parent, isActive, sortOrder } = req.body;

    let category = await Category.findById(req.params.id);

    if (!category) {
      return notFound(res, "Category not found");
    }

    if (name && name !== category.name) {
      const existing = await Category.findOne({
        name: { $regex: new RegExp(`^${name}$`, "i") },
        _id: { $ne: req.params.id },
      });

      if (existing) {
        return badRequest(res, "Category with this name already exists");
      }
    }

    category.name = name || category.name;
    category.description =
      description !== undefined ? description : category.description;
    category.parent =
      parent !== undefined ? parent || null : category.parent;
    category.isActive =
      isActive !== undefined ? isActive : category.isActive;
    category.sortOrder =
      sortOrder !== undefined ? sortOrder : category.sortOrder;

    await category.save();

    return success(res, "Category updated successfully", category);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/categories/:id
export const deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return notFound(res, "Category not found");
    }

    await Category.findByIdAndDelete(req.params.id);

    return success(res, "Category deleted successfully", null);
  } catch (err) {
    next(err);
  }
};

// GET /api/categories/active
export const getActiveCategories = async (req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true })
      .select("name slug parent sortOrder")
      .sort({ sortOrder: 1, name: 1 });

    return success(res, "Active categories fetched successfully", categories);
  } catch (err) {
    next(err);
  }
};