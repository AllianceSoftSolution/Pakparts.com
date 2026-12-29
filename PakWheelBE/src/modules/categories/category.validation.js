// modules/categories/category.validation.js
import { body, param } from "express-validator";

const categoryValidation = {
  create: [
    body("name")
      .trim()
      .notEmpty()
      .withMessage("Category name is required")
      .isLength({ min: 2, max: 100 })
      .withMessage("Category name must be between 2 and 100 characters"),
    body("description")
      .optional()
      .isLength({ max: 500 })
      .withMessage("Description cannot exceed 500 characters"),
    body("parent")
      .optional({ nullable: true })
      .isMongoId()
      .withMessage("Parent must be a valid category ID"),
    body("isActive")
      .optional()
      .isBoolean()
      .withMessage("isActive must be a boolean")
      .toBoolean(),
    body("sortOrder")
      .optional()
      .isInt({ min: 0 })
      .withMessage("sortOrder must be a positive integer")
      .toInt(),
  ],

  update: [
    param("id").isMongoId().withMessage("Invalid category ID"),
    body("name")
      .optional()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage("Category name must be between 2 and 100 characters"),
    body("description")
      .optional()
      .isLength({ max: 500 })
      .withMessage("Description cannot exceed 500 characters"),
    body("parent")
      .optional({ nullable: true })
      .isMongoId()
      .withMessage("Parent must be a valid category ID"),
    body("isActive")
      .optional()
      .isBoolean()
      .withMessage("isActive must be a boolean")
      .toBoolean(),
    body("sortOrder")
      .optional()
      .isInt({ min: 0 })
      .withMessage("sortOrder must be a positive integer")
      .toInt(),
  ],

  getById: [
    param("id").isMongoId().withMessage("Invalid category ID"),
  ],

  delete: [
    param("id").isMongoId().withMessage("Invalid category ID"),
  ],
};

export default categoryValidation;