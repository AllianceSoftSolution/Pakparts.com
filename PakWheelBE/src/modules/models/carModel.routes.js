import express from "express";
import { listActiveCarModels } from "./carModel.controller.js";

const router = express.Router();

// GET /api/models - List active models (with optional brand filter)
router.get("/", listActiveCarModels);

export default router;
