import express from "express";
import {
  listIndustrialAreas,
  getIndustrialAreaById,
} from "./industrialArea.controller.js";

import {
  listIndustrialAreasValidation,
  industrialAreaIdParamValidation,
} from "../../validators/industrialArea.validator.js";

import { validateRequest } from "../../middlewares/validate.middleware.js";

const router = express.Router();

// PUBLIC list for dropdowns
router.get("/", listIndustrialAreasValidation, validateRequest, listIndustrialAreas);

// PUBLIC single (optional)
router.get(
  "/:industrialAreaId",
  industrialAreaIdParamValidation,
  validateRequest,
  getIndustrialAreaById
);

export default router;