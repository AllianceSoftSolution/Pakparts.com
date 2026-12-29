// src/validators/dashboard.validator.js

import { query } from "express-validator";

export const dashboardStatsValidation = [
  query("period")
    .optional()
    .isIn(["7d", "1m", "3m", "6m", "1y", "custom"])
    .withMessage("Period must be one of: 7d, 1m, 3m, 6m, 1y, custom"),

  query("type")
    .optional()
    .isIn(["all", "users", "shops", "merchants"])
    .withMessage("Type must be one of: all, users, shops, merchants"),

  query("startDate")
    .optional()
    .isISO8601()
    .withMessage("startDate must be a valid ISO 8601 date"),

  query("endDate")
    .optional()
    .isISO8601()
    .withMessage("endDate must be a valid ISO 8601 date"),

  // Custom validation: if period is custom, startDate and endDate are required
  query("startDate").custom((value, { req }) => {
    if (req.query.period === "custom" && !value) {
      throw new Error("startDate is required when period is custom");
    }
    return true;
  }),

  query("endDate").custom((value, { req }) => {
    if (req.query.period === "custom" && !value) {
      throw new Error("endDate is required when period is custom");
    }
    return true;
  }),

  // Validate date range
  query("endDate").custom((value, { req }) => {
    if (value && req.query.startDate) {
      const start = new Date(req.query.startDate);
      const end = new Date(value);
      if (end < start) {
        throw new Error("endDate must be after startDate");
      }
    }
    return true;
  }),
];