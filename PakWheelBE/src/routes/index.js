import { Router } from "express";
import authRoutes from "../modules/auth/auth.routes.js";
import brandsRoutes from '../modules/brands/brands.routes.js';
import categoriesRoutes from "../modules/categories/categories.routes.js";
import adminRoutes from "../modules/admin/admin.routes.js";
import merchantRoutes from "../modules/merchant/merchant.routes.js";
import shopPublicRoutes from "../modules/shops/shop.routes.js";
import industrialAreaPublicRoutes from "../modules/industrial-area/industrialArea.routes.js";
import uploadRoutes from "../modules/uploadMedia/upload.routes.js";
import reviewRoutes from "../modules/reviews/review.routes.js";
import shopReactionRoutes from "../modules/shop-reactions/shopReaction.routes.js";
import notificationRoutes from "../modules/notifications/notification.routes.js";
import userRoutes from "../modules/users/user.routes.js";
import carModelRoutes from "../modules/models/carModel.routes.js";
import yearRoutes from "../modules/years/year.routes.js";
const router = Router();

router.use("/auth", authRoutes);
router.use('/brands', brandsRoutes);
router.use("/categories", categoriesRoutes);
router.use("/admin", adminRoutes);
router.use("/merchant", merchantRoutes);
router.use("/shops", shopPublicRoutes);
router.use("/notifications", notificationRoutes);
router.use("/industrial-areas", industrialAreaPublicRoutes);
router.use("/reviews", reviewRoutes);
router.use("/shop-reactions", shopReactionRoutes);
router.use("/users", userRoutes);
router.use("/upload", uploadRoutes);
router.use("/models", carModelRoutes);
router.use("/years", yearRoutes);



export default router;
