// shop-analytics.controller.js
import Shop from "./shop.model.js";
import ShopAnalytics from "./shopAnalytics.model.js";
import { ROLES } from "../../utils/roles.js";

/**
 * POST /api/shops/:shopId/analytics/track
 * Track a button click (call or directions)
 * Only for customers/guests (non-authenticated or non-merchant)
 */
export const trackButtonClick = async (req, res) => {
  try {
    const { shopId } = req.params;
    const { buttonType } = req.body; // "call" or "directions"

    // Validate button type
    if (!["call", "directions"].includes(buttonType)) {
      return res.status(400).json({
        message: 'buttonType must be "call" or "directions"',
      });
    }

    // Verify shop exists
    const shop = await Shop.findById(shopId).lean();
    if (!shop) {
      return res.status(404).json({ message: "Shop not found" });
    }

    // Get or create analytics document
    let analytics = await ShopAnalytics.findOne({ shop: shopId });
    if (!analytics) {
      analytics = new ShopAnalytics({ shop: shopId });
    }

    // Increment the appropriate counter
    if (buttonType === "call") {
      analytics.callButtonClicks += 1;
    } else if (buttonType === "directions") {
      analytics.directionsButtonClicks += 1;
    }

    // Add to click history
    analytics.clickHistory.push({
      buttonType,
      clickedAt: new Date(),
      userRole: "guest", // Always "guest" since no authentication required
    });

    // Keep only last 1000 clicks in history to avoid huge documents
    if (analytics.clickHistory.length > 1000) {
      analytics.clickHistory = analytics.clickHistory.slice(-1000);
    }

    await analytics.save();

    return res.json({
      message: "Click tracked successfully",
      analytics: {
        callButtonClicks: analytics.callButtonClicks,
        directionsButtonClicks: analytics.directionsButtonClicks,
        totalClicks: analytics.totalClicks,
      },
    });
  } catch (err) {
    console.error("trackButtonClick error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * GET /api/shops/:shopId/analytics
 * Get analytics for a specific shop
 * Accessible by:
 * - Admin (can view any shop)
 * - Shop owner (can only view their own shop)
 * - Public (anonymous) - limited data
 */
export const getShopAnalytics = async (req, res) => {
  try {
    const { shopId } = req.params;
    const user = req.user; // Can be undefined for public access

    // Verify shop exists
    const shop = await Shop.findById(shopId).lean();
    if (!shop) {
      return res.status(404).json({ message: "Shop not found" });
    }

    // Get analytics
    let analytics = await ShopAnalytics.findOne({ shop: shopId }).lean();

    if (!analytics) {
      // Return empty analytics if document doesn't exist yet
      analytics = {
        shop: shopId,
        callButtonClicks: 0,
        directionsButtonClicks: 0,
        totalClicks: 0,
        lastClickedAt: null,
        clickHistory: [],
      };
    }

    // Authorization check
    if (user) {
        const isAdmin = [ROLES.ADMIN, ROLES.SUB_ADMIN].includes(user.role);
      const isOwner =
        user.role === ROLES.MERCHANT &&
        shop.merchant.toString() === user._id.toString();

      if (!isAdmin && !isOwner) {
        // Non-admin, non-owner: return limited data only
        return res.json({
          analytics: {
            callButtonClicks: analytics.callButtonClicks,
            directionsButtonClicks: analytics.directionsButtonClicks,
            totalClicks: analytics.totalClicks,
          },
          isOwner: false,
          isAdmin: false,
        });
      }

      // Owner or Admin: return full data
      return res.json({
        analytics,
        isOwner,
        isAdmin,
      });
    }

    // Public/anonymous: return limited data
    return res.json({
      analytics: {
        callButtonClicks: analytics.callButtonClicks,
        directionsButtonClicks: analytics.directionsButtonClicks,
        totalClicks: analytics.totalClicks,
      },
      isOwner: false,
      isAdmin: false,
    });
  } catch (err) {
    console.error("getShopAnalytics error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * GET /api/admin/shops/:shopId/analytics
 * Get full analytics for admin (requires authentication as admin)
 */
export const getShopAnalyticsAdmin = async (req, res) => {
  try {
    const { shopId } = req.params;
    const user = req.user;

    // Admin check
      if (!user || ![ROLES.ADMIN, ROLES.SUB_ADMIN].includes(user.role)) {
      return res.status(403).json({ message: "Forbidden - Admin only" });
    }

    // Verify shop exists
    const shop = await Shop.findById(shopId)
      .select("shopName merchant")
      .populate("merchant", "fullName email")
      .lean();

    if (!shop) {
      return res.status(404).json({ message: "Shop not found" });
    }

    // Get analytics
    let analytics = await ShopAnalytics.findOne({ shop: shopId }).lean();

    if (!analytics) {
      analytics = {
        shop: shopId,
        callButtonClicks: 0,
        directionsButtonClicks: 0,
        totalClicks: 0,
        lastClickedAt: null,
        clickHistory: [],
      };
    }

    return res.json({
      shop,
      analytics,
    });
  } catch (err) {
    console.error("getShopAnalyticsAdmin error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * GET /api/admin/analytics/summary
 * Get analytics summary for all shops (paginated)
 * For dashboard/admin overview
 */
export const getAnalyticsSummary = async (req, res) => {
  try {
    const user = req.user;

    // Admin check
      if (!user || ![ROLES.ADMIN, ROLES.SUB_ADMIN].includes(user.role)) {
      return res.status(403).json({ message: "Forbidden - Admin only" });
    }

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const skip = (page - 1) * limit;

    const [analytics, total] = await Promise.all([
      ShopAnalytics.find()
        .populate("shop", "shopName merchant")
        .populate({
          path: "shop",
          populate: { path: "merchant", select: "fullName email" },
        })
        .sort({ lastClickedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ShopAnalytics.countDocuments(),
    ]);

    const totalPages = Math.max(Math.ceil(total / limit), 1);

    return res.json({
      data: analytics,
      meta: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
      },
    });
  } catch (err) {
    console.error("getAnalyticsSummary error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * Reset analytics for a shop (admin only)
 * DELETE /api/admin/shops/:shopId/analytics
 */
export const resetShopAnalytics = async (req, res) => {
  try {
    const { shopId } = req.params;
    const user = req.user;

    // Admin check (allow sub-admin)
    if (!user || ![ROLES.ADMIN, ROLES.SUB_ADMIN].includes(user.role)) {
      return res.status(403).json({ message: "Forbidden - Admin only" });
    }

    // Verify shop exists
    const shop = await Shop.findById(shopId).lean();
    if (!shop) {
      return res.status(404).json({ message: "Shop not found" });
    }

    // Reset analytics
    await ShopAnalytics.findOneAndUpdate(
      { shop: shopId },
      {
        callButtonClicks: 0,
        directionsButtonClicks: 0,
        totalClicks: 0,
        clickHistory: [],
        lastClickedAt: null,
      },
      { upsert: true, new: true }
    );

    return res.json({
      message: "Analytics reset successfully",
    });
  } catch (err) {
    console.error("resetShopAnalytics error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};
