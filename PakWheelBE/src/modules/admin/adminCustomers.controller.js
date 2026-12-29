// Admin "Users" module: customers = role "user" (same definition as the
// dashboard Customers stat card). Hidden accounts are excluded by the User
// model's query middleware, so they never appear here.
import mongoose from "mongoose";
import User, { INCLUDE_HIDDEN } from "../users/user.model.js";
import ShopReview from "../reviews/shopReview.model.js";
import ShopReaction from "../shop-reactions/shopReaction.model.js";
import { ROLES } from "../../utils/roles.js";
import { buildListSort } from "../../utils/listSort.js";
import { recalcShopRatings } from "../reviews/review.controller.js";
import { deleteUserActivity, runInTransaction } from "../../utils/shopCascade.js";
import { deleteFromCloudinary } from "../../services/cloudinary.service.js";

export const CUSTOMER_MATCH = Object.freeze({ role: ROLES.USER });
export const CUSTOMER_STATUSES = ["active", "suspended"];
export const CUSTOMER_PROVIDERS = ["email", "google", "apple"];
const BULK_MAX = 100;

const escapeRegex = (v) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const isId = (id) => mongoose.isValidObjectId(id) && /^[a-f\d]{24}$/i.test(String(id));
const has = (field) => ({ [field]: { $nin: [null, ""] } });
const toDate = (v, endOfDay = false) => {
  if (!v) return null;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return undefined;
  if (endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(String(v))) d.setUTCHours(23, 59, 59, 999);
  return d;
};

export const providerOf = (u) => (u.googleId ? "google" : u.appleId ? "apple" : "email");

/** List filters. Returns { filter } or { error }. */
export const buildCustomerFilter = (q = {}) => {
  const and = [{ ...CUSTOMER_MATCH }];
  const status = String(q.status || "").toLowerCase();
  if (status) {
    if (!CUSTOMER_STATUSES.includes(status)) return { error: "status must be active or suspended" };
    and.push({ status });
  }
  const verified = String(q.verified || "").toLowerCase();
  if (verified) {
    if (!["true", "false"].includes(verified)) return { error: "verified must be true or false" };
    and.push(verified === "true" ? { isEmailVerified: true } : { isEmailVerified: { $ne: true } });
  }
  const provider = String(q.provider || "").toLowerCase();
  if (provider) {
    if (!CUSTOMER_PROVIDERS.includes(provider)) return { error: "provider must be email, google or apple" };
    if (provider === "google") and.push(has("googleId"));
    if (provider === "apple") and.push(has("appleId"), { googleId: { $in: [null, ""] } });
    if (provider === "email") and.push({ googleId: { $in: [null, ""] } }, { appleId: { $in: [null, ""] } });
  }
  const from = toDate(q.from), to = toDate(q.to, true);
  if (from === undefined || to === undefined) return { error: "from/to must be valid dates" };
  if (from || to) and.push({ createdAt: { ...(from ? { $gte: from } : {}), ...(to ? { $lte: to } : {}) } });
  const search = String(q.search || "").trim().slice(0, 200);
  if (search) {
    const rx = new RegExp(escapeRegex(search), "i");
    and.push({ $or: [{ fullName: rx }, { lastName: rx }, { email: rx }, { phone: rx }, { location: rx }] });
  }
  return { filter: and.length === 1 ? and[0] : { $and: and } };
};

const SORTS = { name: "fullName", email: "email", status: "status", createdAt: "createdAt", lastLogin: "lastLoginAt", verified: "isEmailVerified" };
const LIST_FIELDS = "fullName lastName email phone location avatar status isEmailVerified googleId appleId createdAt lastLoginAt";

const shapeCustomer = (u, stats = {}) => ({
  id: String(u._id),
  fullName: u.fullName || "",
  lastName: u.lastName || "",
  email: u.email,
  phone: u.phone || "",
  location: u.location || "",
  avatar: u.avatar || null,
  status: u.status,
  isEmailVerified: Boolean(u.isEmailVerified),
  provider: providerOf(u),
  createdAt: u.createdAt,
  lastLoginAt: u.lastLoginAt || null,
  reviewsCount: stats.reviews || 0,
  reactionsCount: stats.reactions || 0,
});

const countBy = async (Model, ids) => {
  if (!ids.length) return {};
  const rows = await Model.aggregate([{ $match: { user: { $in: ids } } }, { $group: { _id: "$user", n: { $sum: 1 } } }]);
  return Object.fromEntries(rows.map((r) => [String(r._id), r.n]));
};

/** GET /api/admin/customers */
export const listCustomers = async (req, res) => {
  try {
    const { filter, error } = buildCustomerFilter(req.query);
    if (error) return res.status(400).json({ message: error });
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const [items, total] = await Promise.all([
      User.find(filter).sort(buildListSort(req.query, SORTS, { createdAt: -1, _id: -1 })).skip((page - 1) * limit).limit(limit).select(LIST_FIELDS).lean(),
      User.countDocuments(filter),
    ]);
    const ids = items.map((u) => u._id);
    const [reviews, reactions] = await Promise.all([countBy(ShopReview, ids), countBy(ShopReaction, ids)]);
    res.json({
      data: items.map((u) => shapeCustomer(u, { reviews: reviews[String(u._id)], reactions: reactions[String(u._id)] })),
      meta: { page, limit, total, totalPages: Math.max(Math.ceil(total / limit), 1) },
    });
  } catch (err) {
    console.error("listCustomers error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/** GET /api/admin/customers/summary  (total == dashboard Customers card) */
export const getCustomersSummary = async (req, res) => {
  try {
    const since = new Date(Date.now() - 30 * 24 * 3600 * 1000);
    const c = (extra) => User.countDocuments({ ...CUSTOMER_MATCH, ...extra });
    const [total, active, suspended, verified, newLast30Days, google, apple] = await Promise.all([
      c({}), c({ status: "active" }), c({ status: "suspended" }), c({ isEmailVerified: true }),
      c({ createdAt: { $gte: since } }), c(has("googleId")), c({ ...has("appleId"), googleId: { $in: [null, ""] } }),
    ]);
    res.json({ total, active, suspended, verified, unverified: total - verified, newLast30Days, providers: { google, apple, email: total - google - apple } });
  } catch (err) {
    console.error("getCustomersSummary error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

const findCustomer = (id) => User.findOne({ _id: id, ...CUSTOMER_MATCH });

/** GET /api/admin/customers/:customerId */
export const getCustomer = async (req, res) => {
  try {
    const { customerId } = req.params;
    if (!isId(customerId)) return res.status(400).json({ message: "Invalid customer id" });
    const u = await findCustomer(customerId).select(LIST_FIELDS).lean();
    if (!u) return res.status(404).json({ message: "Customer not found" });
    const [reviewsCount, likes, dislikes, recent] = await Promise.all([
      ShopReview.countDocuments({ user: u._id }),
      ShopReaction.countDocuments({ user: u._id, type: "like" }),
      ShopReaction.countDocuments({ user: u._id, type: "dislike" }),
      ShopReview.find({ user: u._id }).sort({ createdAt: -1 }).limit(5).populate("shop", "shopName").lean(),
    ]);
    const avg = (r) => { const v = Object.values(r || {}).filter((x) => typeof x === "number"); return v.length ? Number((v.reduce((a, b) => a + b, 0) / v.length).toFixed(1)) : null; };
    res.json({
      customer: shapeCustomer(u, { reviews: reviewsCount, reactions: likes + dislikes }),
      activity: {
        reviews: reviewsCount, likes, dislikes,
        recentReviews: recent.map((r) => ({ id: String(r._id), shop: r.shop ? { id: String(r.shop._id), name: r.shop.shopName || "" } : null, rating: avg(r.ratings), reviewDetail: r.reviewDetail || "", createdAt: r.createdAt })),
      },
    });
  } catch (err) {
    console.error("getCustomer error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/** PATCH /api/admin/customers/:customerId  { fullName, lastName, email, phone, location, isEmailVerified } */
export const updateCustomer = async (req, res) => {
  try {
    const { customerId } = req.params;
    if (!isId(customerId)) return res.status(400).json({ message: "Invalid customer id" });
    const b = req.body || {};
    const errors = {}; const set = {};
    const str = (k, max, { required = false, re } = {}) => {
      if (b[k] === undefined) return;
      if (typeof b[k] !== "string") { errors[k] = `${k} must be text`; return; }
      const v = b[k].trim();
      if (required && !v) errors[k] = `${k} is required`;
      else if (v.length > max) errors[k] = `${k} must be at most ${max} characters`;
      else if (v && re && !re.test(v)) errors[k] = `${k} is invalid`;
      else set[k] = k === "email" ? v.toLowerCase() : v;
    };
    str("fullName", 100, { required: true });
    str("lastName", 100);
    str("email", 254, { required: true, re: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ });
    str("phone", 30, { re: /^\+?[\d\s()-]{6,30}$/ });
    str("location", 200);
    if (b.isEmailVerified !== undefined) {
      if (typeof b.isEmailVerified !== "boolean") errors.isEmailVerified = "isEmailVerified must be true or false";
      else set.isEmailVerified = b.isEmailVerified;
    }
    if (Object.keys(errors).length) return res.status(400).json({ message: Object.values(errors)[0], errors });
    const u = await findCustomer(customerId);
    if (!u) return res.status(404).json({ message: "Customer not found" });
    if (set.email && set.email !== u.email) {
      const taken = await User.exists({ email: set.email, _id: { $ne: u._id } }).setOptions(INCLUDE_HIDDEN);
      if (taken) return res.status(409).json({ message: "Email already in use", errors: { email: "Email already in use" } });
    }
    Object.assign(u, set);
    await u.save();
    res.json({ message: "Customer updated", customer: shapeCustomer(u.toObject()) });
  } catch (err) {
    if (err?.code === 11000) return res.status(409).json({ message: "Email already in use", errors: { email: "Email already in use" } });
    console.error("updateCustomer error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/** PATCH /api/admin/customers/:customerId/status  { status: "active" | "suspended" } */
export const setCustomerStatus = async (req, res) => {
  try {
    const { customerId } = req.params;
    const { status } = req.body || {};
    if (!isId(customerId)) return res.status(400).json({ message: "Invalid customer id" });
    if (!CUSTOMER_STATUSES.includes(status)) return res.status(400).json({ message: "status must be active or suspended" });
    const u = await User.findOneAndUpdate({ _id: customerId, ...CUSTOMER_MATCH }, { $set: { status } }, { new: true }).select(LIST_FIELDS).lean();
    if (!u) return res.status(404).json({ message: "Customer not found" });
    res.json({ message: status === "suspended" ? "Customer suspended" : "Customer activated", customer: shapeCustomer(u) });
  } catch (err) {
    console.error("setCustomerStatus error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * PATCH /api/admin/customers/:customerId/password  { newPassword, confirmPassword }
 * Sets (or, for Google/Apple sign-ups, adds) an email-login password and
 * invalidates the customer's existing sessions. The password is never logged or returned.
 */
export const setCustomerPassword = async (req, res) => {
  try {
    const { customerId } = req.params;
    if (!isId(customerId)) return res.status(404).json({ message: "Customer not found" });
    const u = await findCustomer(customerId).select("googleId appleId");
    if (!u) return res.status(404).json({ message: "Customer not found" });
    const passwordHash = await User.hashPassword(req.body.newPassword);
    // Whole-second precision to match JWT iat, so the fresh login token is accepted.
    const changedAt = new Date(Math.floor(Date.now() / 1000) * 1000);
    await User.updateOne(
      { _id: u._id, ...CUSTOMER_MATCH },
      { $set: { passwordHash, passwordChangedAt: changedAt }, $unset: { passwordResetOtp: 1, passwordResetOtpExpiry: 1 } }
    );
    res.json({ message: "Password updated", provider: providerOf(u), sessionsRevoked: true });
  } catch (err) {
    console.error("setCustomerPassword error:", err?.message);
    res.status(500).json({ message: "Server error" });
  }
};

// Same cascade as the customer self-delete (DELETE /api/users/me).
const deleteCustomerCascade = async (u) => {
  const outcome = await runInTransaction(async (session) => {
    const activity = await deleteUserActivity(u._id, { session });
    await User.deleteOne({ _id: u._id, ...CUSTOMER_MATCH }, session ? { session } : {});
    return activity;
  });
  if (u.avatarPublicId) await deleteFromCloudinary(u.avatarPublicId).catch((e) => console.error("avatar delete failed:", e?.message));
  await Promise.allSettled((outcome?.affectedShopIds || []).map((id) => recalcShopRatings(id)));
  return outcome;
};

/** DELETE /api/admin/customers/:customerId */
export const deleteCustomer = async (req, res) => {
  try {
    const { customerId } = req.params;
    if (!isId(customerId)) return res.status(400).json({ message: "Invalid customer id" });
    const u = await findCustomer(customerId).select("_id avatarPublicId").lean();
    if (!u) return res.status(404).json({ message: "Customer not found" });
    const r = await deleteCustomerCascade(u);
    res.json({ message: "Customer deleted", removed: { reviews: r?.reviews || 0, reactions: r?.reactions || 0 } });
  } catch (err) {
    console.error("deleteCustomer error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/** POST /api/admin/customers/bulk  { action: "suspend" | "activate" | "delete", ids: [..] (1-100) } */
export const bulkCustomers = async (req, res) => {
  try {
    const { action, ids } = req.body || {};
    if (!["suspend", "activate", "delete"].includes(action)) return res.status(400).json({ message: "action must be suspend, activate or delete" });
    if (!Array.isArray(ids) || ids.length < 1 || ids.length > BULK_MAX) return res.status(400).json({ message: `ids must be an array of 1 to ${BULK_MAX} ids` });
    if (!ids.every(isId)) return res.status(400).json({ message: "Each id must be a valid ObjectId" });
    const unique = [...new Set(ids.map(String))];
    if (action !== "delete") {
      const status = action === "suspend" ? "suspended" : "active";
      const r = await User.updateMany({ _id: { $in: unique }, ...CUSTOMER_MATCH }, { $set: { status } });
      return res.json({ message: "Customers updated", action, requested: unique.length, matched: r.matchedCount || 0, modified: r.modifiedCount || 0 });
    }
    const users = await User.find({ _id: { $in: unique }, ...CUSTOMER_MATCH }).select("_id avatarPublicId").lean();
    let deleted = 0;
    for (const u of users) { await deleteCustomerCascade(u); deleted += 1; }
    res.json({ message: "Customers deleted", action, requested: unique.length, deletedCount: deleted });
  } catch (err) {
    console.error("bulkCustomers error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
