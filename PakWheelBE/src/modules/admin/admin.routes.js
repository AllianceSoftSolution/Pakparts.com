// import express from "express";
// import { authenticate, authorize } from "../../middlewares/auth.middleware.js";
// import { ROLES } from "../../utils/roles.js";

// import {
//   listMerchants,
//   getMerchantDetails,
//   approveMerchant,
//   suspendMerchant,
//   rejectMerchant,
// } from "../admin/adminMerchant.controller.js";

// import {
//   createBrand,
//   getBrands,
//   getBrand,
//   updateBrand,
//   updateBrandStatus,
//   deleteBrand,
// } from "../brands/brands.controller.js";

// import { listMerchantShops } from "./adminUserManagement.controller.js";

// import {
//   createBrandValidation,
//   updateBrandValidation,
//   updateBrandStatusValidation,
//   brandIdParamValidation,
// } from "../../validators/brand.validator.js";

// import { validateRequest } from "../../middlewares/validate.middleware.js";

// import {
//   resetUserPassword,
//   getShopDocuments,
// } from "../admin/adminUserActions.controller.js";

// import {
//   merchantIdParamValidation,
//   userIdParamValidation,
//   merchantShopDocsParamValidation,
// } from "../../validators/admin.validator.js";

// import {
//   createNotification,
//   listNotifications,
//   getNotificationById,
//   deleteNotification,
// } from "../notifications/notification.controller.js";

// import {
//   createNotificationValidation,
//   notificationIdParamValidation,
//   listNotificationsValidation,
// } from "../../validators/notification.validator.js";

// import {
//   createIndustrialArea,
//   listIndustrialAreas,
//   getIndustrialAreaById,
//   updateIndustrialArea,
//   deleteIndustrialArea,
// } from "../industrial-area/industrialArea.controller.js";

// import {
//   createIndustrialAreaValidation,
//   updateIndustrialAreaValidation,
//   industrialAreaIdParamValidation,
//   listIndustrialAreasValidation,
// } from "../../validators/industrialArea.validator.js";

// const router = express.Router();

// // All admin routes require admin role
// router.use(authenticate, authorize(ROLES.ADMIN));

// /**
//  * =================== SHOPS (ADMIN) ===================
//  */
// router.get("/users/shops", listMerchantShops);

// /**
//  * =================== MERCHANTS (ADMIN) ===================
//  */
// router.get("/merchants", listMerchants);

// router.get(
//   "/merchants/:merchantId",
//   merchantIdParamValidation,
//   validateRequest,
//   getMerchantDetails
// );

// router.patch(
//   "/merchants/:merchantId/approve",
//   merchantIdParamValidation,
//   validateRequest,
//   approveMerchant
// );

// router.patch(
//   "/merchants/:merchantId/suspend",
//   merchantIdParamValidation,
//   validateRequest,
//   suspendMerchant
// );

// router.patch(
//   "/merchants/:merchantId/reject",
//   merchantIdParamValidation,
//   validateRequest,
//   rejectMerchant
// );

// /**
//  * Reset password for a user (merchant / user)
//  */
// router.post(
//   "/users/:userId/reset-password",
//   userIdParamValidation,
//   validateRequest,
//   resetUserPassword
// );

// /**
//  * Get documents for a merchant's shop
//  */
// router.get(
//   "/merchants/:merchantId/shops/:shopId/documents",
//   merchantShopDocsParamValidation,
//   validateRequest,
//   getShopDocuments
// );

// /**
//  * =================== BRANDS (ADMIN) ===================
//  */
// router
//   .route("/brands")
//   .get(getBrands)
//   .post(createBrandValidation, validateRequest, createBrand);

// router
//   .route("/brands/:brandId")
//   .get(brandIdParamValidation, validateRequest, getBrand)
//   .patch(
//     [...brandIdParamValidation, ...updateBrandValidation],
//     validateRequest,
//     updateBrand
//   )
//   .delete(brandIdParamValidation, validateRequest, deleteBrand);

// router.patch(
//   "/brands/:brandId/status",
//   [...brandIdParamValidation, ...updateBrandStatusValidation],
//   validateRequest,
//   updateBrandStatus
// );

// /**
//  * =================== NOTIFICATIONS (ADMIN) ===================
//  */
// router
//   .route("/notifications")
//   .get(listNotificationsValidation, validateRequest, listNotifications)
//   .post(createNotificationValidation, validateRequest, createNotification);

// router
//   .route("/notifications/:notificationId")
//   .get(notificationIdParamValidation, validateRequest, getNotificationById)
//   .delete(notificationIdParamValidation, validateRequest, deleteNotification);

// /**
//  * =================== INDUSTRIAL AREAS (ADMIN) ===================
//  */
// router
//   .route("/industrial-areas")
//   .get(listIndustrialAreasValidation, validateRequest, listIndustrialAreas)
//   .post(createIndustrialAreaValidation, validateRequest, createIndustrialArea);

// router
//   .route("/industrial-areas/:industrialAreaId")
//   .get(industrialAreaIdParamValidation, validateRequest, getIndustrialAreaById)
//   .patch(
//     [...industrialAreaIdParamValidation, ...updateIndustrialAreaValidation],
//     validateRequest,
//     updateIndustrialArea
//   )
//   .delete(industrialAreaIdParamValidation, validateRequest, deleteIndustrialArea);

// export default router;


// src/routes/admin.routes.js

import express from "express";
import { authenticate, authorize } from "../../middlewares/auth.middleware.js";
import { ROLES } from "../../utils/roles.js";

// =================== EXISTING IMPORTS ===================
import {
  listMerchants,
  getMerchantDetails,
  approveMerchant,
  suspendMerchant,
  rejectMerchant,
} from "../admin/adminMerchant.controller.js";

import {
  createBrand,
  getBrands,
  getBrand,
  updateBrand,
  updateBrandStatus,
  deleteBrand,
} from "../brands/brands.controller.js";

import { listMerchantShops } from "./adminUserManagement.controller.js";

import {
  createBrandValidation,
  updateBrandValidation,
  updateBrandStatusValidation,
  brandIdParamValidation,
} from "../../validators/brand.validator.js";

import { validateRequest } from "../../middlewares/validate.middleware.js";

import {
  resetUserPassword,
  getShopDocuments,
  downloadShopDocuments,
} from "../admin/adminUserActions.controller.js";

import {
  merchantIdParamValidation,
  userIdParamValidation,
  merchantShopDocsParamValidation,
} from "../../validators/admin.validator.js";

import {
  listCustomers,
  getCustomersSummary,
  getCustomer,
  updateCustomer,
  setCustomerStatus,
  deleteCustomer,
  bulkCustomers,
  setCustomerPassword,
} from "./adminCustomers.controller.js";
import { adminSetCustomerPasswordValidation } from "../../validators/auth.validator.js";
import {
  createNotification,
  listNotifications,
  getNotificationById,
  deleteNotification,
  bulkDeleteNotifications,
  deleteAllNotifications,
} from "../notifications/notification.controller.js";

import {
  createNotificationValidation,
  notificationIdParamValidation,
  bulkDeleteNotificationsValidation,
  deleteAllNotificationsValidation,
  listNotificationsValidation,
} from "../../validators/notification.validator.js";

import {
  createIndustrialArea,
  listIndustrialAreas,
  getIndustrialAreaById,
  updateIndustrialArea,
  deleteIndustrialArea,
} from "../industrial-area/industrialArea.controller.js";

import {
  createIndustrialAreaValidation,
  updateIndustrialAreaValidation,
  industrialAreaIdParamValidation,
  listIndustrialAreasValidation,
} from "../../validators/industrialArea.validator.js";

// =================== NEW DASHBOARD IMPORTS ===================
import { getDashboardStats } from "../admin/adminDashboard.controller.js";
import { getDashboardOverview } from "../admin/adminDashboardOverview.controller.js";
import {
  listAdminNotifications,
  getAdminUnreadCount,
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
} from "../admin-notifications/adminNotification.controller.js";
import { dashboardStatsValidation } from "../../validators/dashboard.validator.js";

// =================== SHOP ANALYTICS IMPORTS (ADMIN) ===================
import {
  getShopAnalyticsAdmin,
  getAnalyticsSummary,
  resetShopAnalytics,
} from "../shops/shopAnalytics.controller.js";

import { shopIdParamValidation } from "../../validators/shop.validator.js";

// =================== CAR MODELS IMPORTS (ADMIN) ===================
import {
  createCarModel,
  bulkCreateCarModels,
  getCarModels,
  getCarModel,
  updateCarModel,
  deleteCarModel,
} from "../models/carModel.controller.js";

import {
  createCarModelValidation,
  bulkCreateCarModelValidation,
  updateCarModelValidation,
  modelIdParamValidation,
} from "../../validators/carModel.validator.js";

// =================== YEARS IMPORTS (ADMIN) ===================
import {
  createYear,
  bulkCreateYears,
  getYears,
  getYear,
  updateYear,
  deleteYear,
} from "../years/year.controller.js";

import {
  createYearValidation,
  bulkCreateYearValidation,
  updateYearValidation,
  yearIdParamValidation,
} from "../../validators/year.validator.js";

const router = express.Router();

// All admin routes require admin or sub-admin role
router.use(authenticate, authorize(ROLES.ADMIN, ROLES.SUB_ADMIN));

/**
 * =================== DASHBOARD (ADMIN) ===================
 */
// Aggregated, read-only overview for the redesigned admin dashboard
router.get("/dashboard/overview", getDashboardOverview);

// Admin inbox (bell). Static paths before the :id route.
router.get("/inbox", listAdminNotifications);
router.get("/inbox/unread-count", getAdminUnreadCount);
router.patch("/inbox/read-all", markAllAdminNotificationsRead);
router.patch("/inbox/:id/read", markAdminNotificationRead);

router.get(
  "/dashboard/stats",
  dashboardStatsValidation,
  validateRequest,
  getDashboardStats
);

/**
 * =================== SHOPS (ADMIN) ===================
 */
router.get("/users/shops", listMerchantShops);

/**
 * =================== SHOP ANALYTICS (ADMIN) ===================
 */

// Get detailed analytics for a specific shop
// GET /api/admin/shops/:shopId/analytics
router.get(
  "/shops/:shopId/analytics",
  shopIdParamValidation,
  validateRequest,
  getShopAnalyticsAdmin
);

// Get analytics summary for all shops (paginated)
// GET /api/admin/analytics/summary
router.get(
  "/analytics/summary",
  getAnalyticsSummary
);

// Reset/clear analytics for a shop
// DELETE /api/admin/shops/:shopId/analytics
router.delete(
  "/shops/:shopId/analytics",
  shopIdParamValidation,
  validateRequest,
  resetShopAnalytics
);

/**
 * =================== MERCHANTS (ADMIN) ===================
 */
router.get("/merchants", listMerchants);

router.get(
  "/merchants/:merchantId",
  merchantIdParamValidation,
  validateRequest,
  getMerchantDetails
);

router.patch(
  "/merchants/:merchantId/approve",
  merchantIdParamValidation,
  validateRequest,
  approveMerchant
);

router.patch(
  "/merchants/:merchantId/suspend",
  merchantIdParamValidation,
  validateRequest,
  suspendMerchant
);

router.patch(
  "/merchants/:merchantId/reject",
  merchantIdParamValidation,
  validateRequest,
  rejectMerchant
);

/**
 * Reset password for a user (merchant / user)
 */
router.post(
  "/users/:userId/reset-password",
  userIdParamValidation,
  validateRequest,
  resetUserPassword
);

/**
 * Get documents for a merchant's shop
 */
router.get(
  "/merchants/:merchantId/shops/:shopId/documents",
  merchantShopDocsParamValidation,
  validateRequest,
  getShopDocuments
);

/**
 * Download every document of a shop as a single ZIP
 * GET /api/admin/shops/:shopId/documents/download
 */
router.get(
  "/shops/:shopId/documents/download",
  shopIdParamValidation,
  validateRequest,
  downloadShopDocuments
);

/**
 * =================== BRANDS (ADMIN) ===================
 */
router
  .route("/brands")
  .get(getBrands)
  .post(createBrandValidation, validateRequest, createBrand);

router
  .route("/brands/:brandId")
  .get(brandIdParamValidation, validateRequest, getBrand)
  .patch(
    [...brandIdParamValidation, ...updateBrandValidation],
    validateRequest,
    updateBrand
  )
  .delete(brandIdParamValidation, validateRequest, deleteBrand);

router.patch(
  "/brands/:brandId/status",
  [...brandIdParamValidation, ...updateBrandStatusValidation],
  validateRequest,
  updateBrandStatus
);

/**
 * =================== NOTIFICATIONS (ADMIN) ===================
 */
router
  .route("/notifications")
  .get(listNotificationsValidation, validateRequest, listNotifications)
  .post(createNotificationValidation, validateRequest, createNotification);

/**
 * =================== USERS / CUSTOMERS (ADMIN) ===================
 * Customers = role "user" (same set as the dashboard Customers card).
 */
router.get("/customers", listCustomers);
router.get("/customers/summary", getCustomersSummary);
router.post("/customers/bulk", bulkCustomers);
router.get("/customers/:customerId", getCustomer);
router.patch("/customers/:customerId", updateCustomer);
router.patch("/customers/:customerId/status", setCustomerStatus);
router.patch("/customers/:customerId/password", adminSetCustomerPasswordValidation, validateRequest, setCustomerPassword);
router.delete("/customers/:customerId", deleteCustomer);

// Bulk / delete-all (static paths, registered before :notificationId)
router.post("/notifications/bulk-delete", bulkDeleteNotificationsValidation, validateRequest, bulkDeleteNotifications);
router.post("/notifications/delete-all", deleteAllNotificationsValidation, validateRequest, deleteAllNotifications);

router
  .route("/notifications/:notificationId")
  .get(notificationIdParamValidation, validateRequest, getNotificationById)
  .delete(notificationIdParamValidation, validateRequest, deleteNotification);

/**
 * =================== INDUSTRIAL AREAS (ADMIN ONLY) ===================
 */
// Restrict industrial areas to ADMIN role only
router
  .route("/industrial-areas")
  .get(
    // Allow admin and sub-admin to view/list industrial areas
    authorize(ROLES.ADMIN, ROLES.SUB_ADMIN),
    listIndustrialAreasValidation,
    validateRequest,
    listIndustrialAreas
  )
  .post(
    authorize(ROLES.ADMIN),
    createIndustrialAreaValidation,
    validateRequest,
    createIndustrialArea
  );

router
  .route("/industrial-areas/:industrialAreaId")
  .get(
    // Allow admin and sub-admin to view a single industrial area
    authorize(ROLES.ADMIN, ROLES.SUB_ADMIN),
    industrialAreaIdParamValidation,
    validateRequest,
    getIndustrialAreaById
  )
  .patch(
    authorize(ROLES.ADMIN),
    industrialAreaIdParamValidation,
    ...updateIndustrialAreaValidation,
    validateRequest,
    updateIndustrialArea
  )
  .delete(
    authorize(ROLES.ADMIN),
    industrialAreaIdParamValidation,
    validateRequest,
    deleteIndustrialArea
  );

/**
 * =================== CAR MODELS (ADMIN) ===================
 */
router
  .route("/models")
  .get(getCarModels)
  .post(createCarModelValidation, validateRequest, createCarModel);

// Bulk create several models under one brand (admin panel "Add Model" modal)
router.post("/models/bulk", bulkCreateCarModelValidation, validateRequest, bulkCreateCarModels);

router
  .route("/models/:modelId")
  .get(modelIdParamValidation, validateRequest, getCarModel)
  .patch(
    [...modelIdParamValidation, ...updateCarModelValidation],
    validateRequest,
    updateCarModel
  )
  .delete(modelIdParamValidation, validateRequest, deleteCarModel);

/**
 * =================== YEARS (ADMIN) ===================
 */
router
  .route("/years")
  .get(getYears)
  .post(createYearValidation, validateRequest, createYear);

// Bulk create years for several models (admin panel "Add Year" modal)
router.post("/years/bulk", bulkCreateYearValidation, validateRequest, bulkCreateYears);

router
  .route("/years/:yearId")
  .get(yearIdParamValidation, validateRequest, getYear)
  .patch(
    [...yearIdParamValidation, ...updateYearValidation],
    validateRequest,
    updateYear
  )
  .delete(yearIdParamValidation, validateRequest, deleteYear);

export default router;