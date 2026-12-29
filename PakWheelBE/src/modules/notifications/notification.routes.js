// modules/notifications/notification.routes.js
import express from "express";
import { authenticate, optionalAuthenticate } from "../../middlewares/auth.middleware.js";
import { getMyNotifications, markNotificationsRead, deleteMyNotifications } from "./notification.controller.js";

const router = express.Router();

/**
 * GET /api/notifications
 * Get notifications for logged-in user (filtered by role)
 */
// router.get("/", authenticate, getMyNotifications);
// router.get("/", getMyNotifications);
router.get("/", optionalAuthenticate, getMyNotifications);
// Per-user bulk actions (logged-in app users). Broadcast records are never deleted here.
router.post("/read-bulk", authenticate, markNotificationsRead);
router.post("/delete-bulk", authenticate, deleteMyNotifications);
export default router;