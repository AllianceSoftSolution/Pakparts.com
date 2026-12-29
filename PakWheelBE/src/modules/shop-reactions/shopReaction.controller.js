import mongoose from "mongoose";
import Shop from "../shops/shop.model.js";
import ShopReaction from "./shopReaction.model.js";
import { ROLES } from "../../utils/roles.js";

/**
 * POST /api/shop-reactions/:shopId
 * body: { type: "like" | "dislike" }
 *
 * Behavior:
 * - no existing reaction -> create, increment relevant count
 * - existing reaction same type -> remove it, decrement count
 * - existing reaction different type -> switch, decrement old + increment new
 */
export const reactToShop = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const user = req.user;
    const { shopId } = req.params;
    const { type } = req.body;

    // only normal users can react
    if (user.role !== ROLES.USER) {
      return res.status(403).json({ message: "Only users can like/dislike shops." });
    }

    session.startTransaction();

    const shop = await Shop.findById(shopId).session(session);
    if (!shop) {
      await session.abortTransaction();
      return res.status(404).json({ message: "Shop not found." });
    }

    const existing = await ShopReaction.findOne({
      shop: shopId,
      user: user._id,
    }).session(session);

    let action = "added";
    let newType = type; // type after operation, null if removed

    // build inc updates
    let inc = { likesCount: 0, dislikesCount: 0 };

    if (!existing) {
      // add new reaction
      await ShopReaction.create(
        [{ shop: shopId, user: user._id, type }],
        { session }
      );

      if (type === "like") inc.likesCount = 1;
      if (type === "dislike") inc.dislikesCount = 1;
    } else if (existing.type === type) {
      // toggle off (remove)
      action = "removed";
      newType = null;

      await ShopReaction.deleteOne({ _id: existing._id }).session(session);

      if (type === "like") inc.likesCount = -1;
      if (type === "dislike") inc.dislikesCount = -1;
    } else {
      // switch reaction
      action = "updated";

      const prevType = existing.type;
      existing.type = type;
      await existing.save({ session });

      if (prevType === "like") inc.likesCount = -1;
      if (prevType === "dislike") inc.dislikesCount = -1;

      if (type === "like") inc.likesCount += 1;
      if (type === "dislike") inc.dislikesCount += 1;
    }

    // Ensure we never go negative
    const updatedShop = await Shop.findByIdAndUpdate(
      shopId,
      {
        $inc: inc,
      },
      { new: true, session }
    );

    await session.commitTransaction();

    return res.json({
      message: `Reaction ${action}`,
      data: {
        shopId,
        reaction: newType, // "like" | "dislike" | null
        likesCount: updatedShop.likesCount,
        dislikesCount: updatedShop.dislikesCount,
      },
    });
  } catch (err) {
    await session.abortTransaction();

    // Unique index race fallback
    if (err?.code === 11000) {
      return res.status(409).json({
        message: "Reaction already exists. Please try again.",
      });
    }

    console.error("reactToShop error:", err);
    return res.status(500).json({ message: "Server error" });
  } finally {
    session.endSession();
  }
};

/**
 * GET /api/shop-reactions/:shopId/me
 * returns the current user's reaction: like/dislike/null
 */
export const getMyShopReaction = async (req, res) => {
  try {
    const user = req.user;
    const { shopId } = req.params;

    if (user.role !== ROLES.USER) {
      return res.status(403).json({ message: "Only users can access reactions." });
    }

    const reaction = await ShopReaction.findOne({
      shop: shopId,
      user: user._id,
    }).select("type");

    return res.json({
      data: {
        shopId,
        reaction: reaction?.type || null,
      },
    });
  } catch (err) {
    console.error("getMyShopReaction error:", err);
    return res.status(500).json({ message: "Server error" });
  }
};