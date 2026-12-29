// Records that belong to a shop and must go when the shop is deleted:
// analytics (call/directions clicks), reviews, reactions and admin inbox entries.
// Plus helpers for deleting a user's own activity and running in a transaction.
import mongoose from "mongoose";
import ShopAnalytics from "../modules/shops/shopAnalytics.model.js";
import ShopReview from "../modules/reviews/shopReview.model.js";
import ShopReaction from "../modules/shop-reactions/shopReaction.model.js";
import Shop from "../modules/shops/shop.model.js";
import AdminNotification from "../modules/admin-notifications/adminNotification.model.js";

/**
 * Delete analytics / reviews / reactions / admin inbox entries of the given
 * shop id(s). Pass `session` to run inside an existing transaction.
 * Returns deleted counts per collection.
 */
export const deleteShopDependents = async (shopIds, { session } = {}) => {
  const ids = (Array.isArray(shopIds) ? shopIds : [shopIds]).filter(Boolean);
  if (!ids.length) return { analytics: 0, reviews: 0, reactions: 0, inbox: 0 };
  const opts = session ? { session } : {};
  const filter = { shop: { $in: ids } };
  // Sequential: a session must not run operations in parallel.
  const a = await ShopAnalytics.deleteMany(filter, opts);
  const r = await ShopReview.deleteMany(filter, opts);
  const x = await ShopReaction.deleteMany(filter, opts);
  const n = await AdminNotification.deleteMany({ "data.shopId": { $in: ids } }, opts);
  return { analytics: a.deletedCount || 0, reviews: r.deletedCount || 0, reactions: x.deletedCount || 0, inbox: n.deletedCount || 0 };
};

/**
 * Remove a (customer) user's reviews and reactions and keep the shops'
 * counters consistent: reactions undo their like/dislike count (same as
 * un-reacting), reviews are removed and the shop ratings are recalculated
 * afterwards by the caller via `affectedShopIds` (same as deleteReview).
 */
export const deleteUserActivity = async (userId, { session } = {}) => {
  const opts = session ? { session } : {};
  const q = (query) => (session ? query.session(session) : query);
  const reactions = await q(ShopReaction.find({ user: userId }).select("shop type").lean());
  const inc = {};
  for (const r of reactions) {
    const k = String(r.shop);
    inc[k] ||= { likesCount: 0, dislikesCount: 0 };
    if (r.type === "like") inc[k].likesCount -= 1;
    if (r.type === "dislike") inc[k].dislikesCount -= 1;
  }
  for (const [shopId, $inc] of Object.entries(inc)) {
    await Shop.updateOne({ _id: shopId }, { $inc }, opts);
    // never leave negative counters behind
    await Shop.updateOne({ _id: shopId, likesCount: { $lt: 0 } }, { $set: { likesCount: 0 } }, opts);
    await Shop.updateOne({ _id: shopId, dislikesCount: { $lt: 0 } }, { $set: { dislikesCount: 0 } }, opts);
  }
  const reviewShops = await q(ShopReview.find({ user: userId }).distinct("shop"));
  const x = await ShopReaction.deleteMany({ user: userId }, opts);
  const r = await ShopReview.deleteMany({ user: userId }, opts);
  return { reviews: r.deletedCount || 0, reactions: x.deletedCount || 0, affectedShopIds: reviewShops.map(String) };
};

const isTransactionUnsupported = (err) =>
  err?.code === 20 ||
  /replica set|Transaction numbers|transactions are not supported/i.test(err?.message || "");

/**
 * Run `work(session)` in a transaction; on a standalone mongod (no
 * transactions) run `work(null)` sequentially instead.
 */
export const runInTransaction = async (work) => {
  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => { result = await work(session); });
    return result;
  } catch (err) {
    if (!isTransactionUnsupported(err)) throw err;
  } finally {
    await session.endSession();
  }
  return work(null);
};
