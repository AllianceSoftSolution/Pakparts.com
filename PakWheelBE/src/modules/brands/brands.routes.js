// import express from "express";
// import { listActiveBrands } from "./brands.controller.js";

// const router = express.Router();

// // GET /api/brands  -> only active brands, no auth required
// router.get("/", listActiveBrands);

// export default router;


// modules/brands/brands.routes.js
import express from "express";
import { listActiveBrands, getPopularBrands } from "./brands.controller.js";

const router = express.Router();

// GET /api/brands - List active brands (with pagination, letter filter)
router.get("/", listActiveBrands);

// GET /api/brands/popular - Get popular brands
router.get("/popular", getPopularBrands);

export default router;