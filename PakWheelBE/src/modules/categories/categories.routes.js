// modules/categories/categories.routes.js
import { Router } from "express";
import {
  createCategory,
  getCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
  getActiveCategories,
} from "./category.controller.js";
import categoryValidation from "./category.validation.js";
import {validateRequest} from '../../middlewares/validate.middleware.js';

const router = Router();

// Public
router.get("/active", getActiveCategories);
router.get("/", getCategories);
router.get("/:id", categoryValidation.getById, validateRequest, getCategoryById);

// Admin-only ideally (add auth middleware when ready)
router.post("/", categoryValidation.create, validateRequest, createCategory);
router.put("/:id", categoryValidation.update, validateRequest, updateCategory);
router.delete("/:id", categoryValidation.delete, validateRequest, deleteCategory);

export default router;