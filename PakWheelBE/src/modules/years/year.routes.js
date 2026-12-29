import express from "express";
import { listActiveYears } from "./year.controller.js";

const router = express.Router();

// GET /api/years - List active years (with optional model filter)
router.get("/", listActiveYears);

export default router;
