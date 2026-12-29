// src/modules/admin/adminDashboard.controller.js

import User from "../users/user.model.js";
import Shop from "../shops/shop.model.js";

/**
 * Helper: Get date range based on period
 */
const getDateRange = (period, startDate, endDate) => {
  const now = new Date();
  let start, end;

  switch (period) {
    case "7d":
      start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      end = now;
      break;
    case "1m":
      start = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
      end = now;
      break;
    case "3m":
      start = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
      end = now;
      break;
    case "6m":
      start = new Date(now.getFullYear(), now.getMonth() - 6, now.getDate());
      end = now;
      break;
    case "1y":
      start = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
      end = now;
      break;
    case "custom":
      start = startDate
        ? new Date(startDate)
        : new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      end = endDate ? new Date(endDate) : now;
      // Set end to end of day
      end.setHours(23, 59, 59, 999);
      break;
    default:
      start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      end = now;
  }

  return { start, end };
};

/**
 * Helper: Get "this week" date range (Monday to now)
 */
const getThisWeekRange = () => {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const diff = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
  const monday = new Date(now.getFullYear(), now.getMonth(), diff);
  monday.setHours(0, 0, 0, 0);
  return { start: monday, end: new Date() };
};

/**
 * Get User statistics (role: "user")
 */
const getUserStats = async (dateRange) => {
  const thisWeek = getThisWeekRange();

  const [total, active, pending, suspended, rejected, newThisWeek] =
    await Promise.all([
      // Total users
      User.countDocuments({
        role: "user",
        createdAt: { $lte: dateRange.end },
      }),

      // Active users
      User.countDocuments({
        role: "user",
        status: "active",
        createdAt: { $lte: dateRange.end },
      }),

      // Pending users
      User.countDocuments({
        role: "user",
        status: "pending",
        createdAt: { $lte: dateRange.end },
      }),

      // Suspended users
      User.countDocuments({
        role: "user",
        status: "suspended",
        createdAt: { $lte: dateRange.end },
      }),

      // Rejected users
      User.countDocuments({
        role: "user",
        status: "rejected",
        createdAt: { $lte: dateRange.end },
      }),

      // New users this week
      User.countDocuments({
        role: "user",
        createdAt: { $gte: thisWeek.start, $lte: thisWeek.end },
      }),
    ]);

  // Inactive = pending + suspended + rejected
  const inactive = pending + suspended + rejected;

  return {
    total,
    active,
    inactive,
    pending,
    suspended,
    rejected,
    newThisWeek,
  };
};

/**
 * Get Shop statistics
 */
const getShopStats = async (dateRange) => {
  const thisWeek = getThisWeekRange();

  const [
    total,
    active,
    pending,
    suspended,
    rejected,
    verified,
    unverified,
    newThisWeek,
  ] = await Promise.all([
    // Total shops
    Shop.countDocuments({
      createdAt: { $lte: dateRange.end },
    }),

    // Active shops
    Shop.countDocuments({
      status: "active",
      createdAt: { $lte: dateRange.end },
    }),

    // Pending shops
    Shop.countDocuments({
      status: "pending",
      createdAt: { $lte: dateRange.end },
    }),

    // Suspended shops
    Shop.countDocuments({
      status: "suspended",
      createdAt: { $lte: dateRange.end },
    }),

    // Rejected shops
    Shop.countDocuments({
      status: "rejected",
      createdAt: { $lte: dateRange.end },
    }),

    // Verified documentation
    Shop.countDocuments({
      documentationStatus: "verified",
      createdAt: { $lte: dateRange.end },
    }),

    // Unverified documentation
    Shop.countDocuments({
      documentationStatus: "unverified",
      createdAt: { $lte: dateRange.end },
    }),

    // New shops this week
    Shop.countDocuments({
      createdAt: { $gte: thisWeek.start, $lte: thisWeek.end },
    }),
  ]);

  // Inactive = pending + suspended + rejected
  const inactive = pending + suspended + rejected;

  return {
    total,
    active,
    inactive,
    pending,
    suspended,
    rejected,
    verified,
    unverified,
    newThisWeek,
  };
};

/**
 * Get Merchant statistics (role: "merchant")
 */
const getMerchantStats = async (dateRange) => {
  const thisWeek = getThisWeekRange();

  const [total, active, pending, suspended, rejected, newThisWeek] =
    await Promise.all([
      // Total merchants
      User.countDocuments({
        role: "merchant",
        createdAt: { $lte: dateRange.end },
      }),

      // Active merchants
      User.countDocuments({
        role: "merchant",
        status: "active",
        createdAt: { $lte: dateRange.end },
      }),

      // Pending merchants
      User.countDocuments({
        role: "merchant",
        status: "pending",
        createdAt: { $lte: dateRange.end },
      }),

      // Suspended merchants
      User.countDocuments({
        role: "merchant",
        status: "suspended",
        createdAt: { $lte: dateRange.end },
      }),

      // Rejected merchants
      User.countDocuments({
        role: "merchant",
        status: "rejected",
        createdAt: { $lte: dateRange.end },
      }),

      // New merchants this week
      User.countDocuments({
        role: "merchant",
        createdAt: { $gte: thisWeek.start, $lte: thisWeek.end },
      }),
    ]);

  // Inactive = pending + suspended + rejected
  const inactive = pending + suspended + rejected;

  return {
    total,
    active,
    inactive,
    pending,
    suspended,
    rejected,
    newThisWeek,
  };
};

/**
 * @desc    Get dashboard statistics
 * @route   GET /api/admin/dashboard/stats
 * @access  Private (Admin only)
 */
export const getDashboardStats = async (req, res) => {
  try {
    const { period = "7d", startDate, endDate, type = "all" } = req.query;

    // Get date range
    const dateRange = getDateRange(period, startDate, endDate);

    const responseData = {
      type,
      period,
      dateRange: {
        start: dateRange.start.toISOString(),
        end: dateRange.end.toISOString(),
      },
    };

    // Fetch stats based on type
    switch (type) {
      case "users":
        responseData.users = await getUserStats(dateRange);
        break;

      case "shops":
        responseData.shops = await getShopStats(dateRange);
        break;

      case "merchants":
        responseData.merchants = await getMerchantStats(dateRange);
        break;

      case "all":
      default:
        // Fetch all stats in parallel
        const [users, shops, merchants] = await Promise.all([
          getUserStats(dateRange),
          getShopStats(dateRange),
          getMerchantStats(dateRange),
        ]);

        responseData.users = users;
        responseData.shops = shops;
        responseData.merchants = merchants;
        break;
    }

    res.status(200).json({
      success: true,
      data: responseData,
    });
  } catch (error) {
    console.error("Dashboard stats error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard statistics",
      error: error.message,
    });
  }
};