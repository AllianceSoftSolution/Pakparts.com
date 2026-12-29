import mongoose from "mongoose";
import ShopReview from "./shopReview.model.js"; 
import Shop from "../shops/shop.model.js";
import { ROLES } from "../../utils/roles.js";
import { notifyAdmins } from "../admin-notifications/adminNotification.service.js";

export const recalcShopRatings = async (shopId) => {
  const [stats] = await ShopReview.aggregate([
    { $match: { shop: new mongoose.Types.ObjectId(shopId) } },
    {
      $group: {
        _id: "$shop",
        count: { $sum: 1 },
        avgAmenitiesRating: { $avg: "$ratings.amenities" },
        avgCommunicationRating: { $avg: "$ratings.communication" },
        avgValueForMoneyRating: { $avg: "$ratings.valueForMoney" },
        avgHygieneRating: { $avg: "$ratings.hygiene" },
      },
    },
  ]);

  const update = stats
    ? {
        reviewCount: stats.count,
        avgAmenitiesRating: Number(stats.avgAmenitiesRating?.toFixed(2) || 0),
        avgCommunicationRating: Number(stats.avgCommunicationRating?.toFixed(2) || 0),
        avgValueForMoneyRating: Number(stats.avgValueForMoneyRating?.toFixed(2) || 0),
        avgHygieneRating: Number(stats.avgHygieneRating?.toFixed(2) || 0),
      }
    : {
        reviewCount: 0,
        avgAmenitiesRating: 0,
        avgCommunicationRating: 0,
        avgValueForMoneyRating: 0,
        avgHygieneRating: 0,
      };

  await Shop.findByIdAndUpdate(shopId, update, { new: false });
};

export const listShopReviews = async (req, res) => {
  try {
    const { shopId } = req.params;

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
    const skip = (page - 1) * limit;

    const [reviews, total] = await Promise.all([
      ShopReview.find({ shop: shopId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("user", "fullName email"), // ✅ likely correct for your schema
      ShopReview.countDocuments({ shop: shopId }),
    ]);

    return res.json({
      data: reviews,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(Math.ceil(total / limit), 1),
      },
    });
  } catch (err) {
    console.error("listShopReviews error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

// PATCH /api/reviews/:reviewId  (owner only)
export const updateReview = async (req, res) => {
  try {
    const user = req.user;
    const { reviewId } = req.params;

    const review = await ShopReview.findById(reviewId);
    if (!review) return res.status(404).json({ message: "Review not found." });

    // if (review.user.toString() !== user._id.toString()) {
    //   return res.status(403).json({ message: "You are not allowed to update this review." });
    // }

    const { ratings, reviewDetail } = req.body;

    if (ratings) review.ratings = ratings;
    if (reviewDetail !== undefined) review.reviewDetail = reviewDetail;

    await review.save();
    await recalcShopRatings(review.shop);

    return res.json({ message: "Review updated", review });
  } catch (err) {
    console.error("updateReview error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

// DELETE /api/reviews/:reviewId  (admin OR owner)
export const deleteReview = async (req, res) => {
  try {
    const user = req.user;
    const { reviewId } = req.params;

    const review = await ShopReview.findById(reviewId);
    if (!review) return res.status(404).json({ message: "Review not found." });

    const isOwner = review.user.toString() === user._id.toString();
    const isAdmin = [ROLES.ADMIN, ROLES.SUB_ADMIN].includes(user.role);

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: "You are not allowed to delete this review." });
    }

    const shopId = review.shop.toString();

    await ShopReview.findByIdAndDelete(reviewId);
    await recalcShopRatings(shopId);

    return res.json({ message: "Review deleted" });
  } catch (err) {
    console.error("deleteReview error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

// POST /api/reviews
export const createReview = async (req, res) => {
  try {
    const user = req.user;

    // Only signed/registered USER can review
    if (user.role !== ROLES.USER) {
      return res.status(403).json({ message: "Only users can add a review." });
    }

    // ✅ Accept 'sentiment' and 'reason' from mobile app
    const { shopId, sentiment, reason } = req.body;

    const shop = await Shop.findById(shopId).select("_id status shopName merchant");
    if (!shop) return res.status(404).json({ message: "Shop not found." });

    // Check for existing review
    const existing = await ShopReview.findOne({ shop: shopId, user: user._id });
    if (existing) {
      return res.status(400).json({ message: "You have already reviewed this shop." });
    }

    // ✅ LOGIC: Map simple sentiment to detailed ratings if 'ratings' is missing
    let finalRatings ;
    let finalDetail =  reason || "";

    if (!finalRatings && sentiment) {
      if (sentiment === 'up') {
        // Thumbs Up -> 5 stars across the board
        finalRatings = {
          amenities: 5,
          communication: 5,
          valueForMoney: 5,
          hygiene: 5
        };
        shop.likesCount = (shop.likesCount || 0) + 1; // Increment likes count
        await shop.save();
      } else {
        // Thumbs Down -> 1 star (or maybe 2)
        finalRatings = {
          amenities: 1,
          communication: 1,
          valueForMoney: 1,
          hygiene: 1
        };
        shop.dislikesCount = (shop.dislikesCount || 0) + 1; // Increment dislikes count
        await shop.save();
      }
    }

    // Validation fallback
    if (!finalRatings) {
        return res.status(400).json({ message: "Ratings or sentiment required." });
    }

    const review = await ShopReview.create({
      shop: shopId,
      user: user._id,
      ratings: finalRatings,
      reviewDetail: finalDetail,
    });

    await recalcShopRatings(shopId);

    notifyAdmins("review_created", {
      merchantId: shop.merchant,
      shopId: shop._id,
      reviewId: review._id,
      userId: user._id,
      name: user.fullName || user.email,
      shopName: shop.shopName,
      sentiment: sentiment === "up" ? "up" : "down",
    });

    return res.status(201).json({ message: "Review added", review });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(400).json({ message: "You have already reviewed this shop." });
    }
    console.error("createReview error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * GET /api/reviews/shop/:shopId/mine  (logged-in)
 * Lets the app skip "How was your visit?" reminders for shops already reviewed.
 */
export const getMyShopReview = async (req, res) => {
  try {
    const { shopId } = req.params;
    if (!mongoose.isValidObjectId(shopId)) return res.status(400).json({ message: "Invalid shop id" });
    const r = await ShopReview.findOne({ shop: shopId, user: req.user._id }).select("_id createdAt").lean();
    return res.json({ reviewed: Boolean(r), reviewId: r?._id || null, createdAt: r?.createdAt || null });
  } catch (err) {
    console.error("getMyShopReview error:", err?.message);
    return res.status(500).json({ message: "Server error" });
  }
};
