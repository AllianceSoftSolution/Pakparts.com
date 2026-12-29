// src/modules/admin/adminDashboardOverview.controller.js
// Read-only aggregated dashboard data for the admin panel.
// GET /api/admin/dashboard/overview?range=7d|30d|90d|custom&from=&to=&tz=
import User from "../users/user.model.js";
import Shop from "../shops/shop.model.js";
import ShopAnalytics from "../shops/shopAnalytics.model.js";
import ShopReview from "../reviews/shopReview.model.js";
import Brand from "../brands/brands.model.js";
import CarModel from "../models/carModel.model.js";
import Year from "../years/year.model.js";
import Notification from "../notifications/notification.model.js";

const DAY = 24 * 60 * 60 * 1000;
const RANGES = { "7d": 7, "30d": 30, "90d": 90 };
const MAX_CUSTOM_DAYS = 366;

const isValidTz = (tz) => {
  try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); return true; } catch { return false; }
};

/** Resolve the current and previous (same length) windows. Exported for tests. */
export const resolveRange = ({ range = "30d", from, to } = {}, now = new Date()) => {
  let end = now;
  let start;
  if (range === "custom") {
    const f = new Date(from);
    const t = to ? new Date(to) : now;
    if (Number.isNaN(f.getTime()) || Number.isNaN(t.getTime())) throw Object.assign(new Error("Invalid custom range"), { status: 400 });
    if (t < f) throw Object.assign(new Error("'to' must be after 'from'"), { status: 400 });
    start = f;
    end = new Date(Math.min(t.getTime() + (to && to.length <= 10 ? DAY - 1 : 0), now.getTime()));
    if ((end - start) / DAY > MAX_CUSTOM_DAYS) throw Object.assign(new Error(`Custom range is limited to ${MAX_CUSTOM_DAYS} days`), { status: 400 });
  } else {
    const days = RANGES[range];
    if (!days) throw Object.assign(new Error("range must be one of 7d, 30d, 90d, custom"), { status: 400 });
    start = new Date(now.getTime() - days * DAY);
  }
  const len = end.getTime() - start.getTime();
  const prevEnd = new Date(start.getTime());
  const prevStart = new Date(start.getTime() - len);
  const days = Math.max(1, Math.ceil(len / DAY));
  const bucket = days > 120 ? "week" : "day";
  return { start, end, prevStart, prevEnd, days, bucket };
};

const pct = (cur, prev) => (prev ? Math.round(((cur - prev) / prev) * 1000) / 10 : cur ? null : 0);
const trend = (cur, prev) => ({ value: cur, previous: prev, changePct: pct(cur, prev) });
const groupToObj = (rows) => Object.fromEntries(rows.map((r) => [r._id ?? "unknown", r.count]));

// Count docs created in [a,b) for a model + filter (uses createdAt).
const createdBetween = (Model, filter, a, b) => Model.countDocuments({ ...filter, createdAt: { $gte: a, $lt: b } });

// Analytics docs can outlive their shop (deleting a shop does not remove its
// ShopAnalytics doc). Join on ShopAnalytics.shop -> shops._id and drop orphans.
const existingShopStages = () => [
  { $lookup: { from: Shop.collection.name, localField: "shop", foreignField: "_id", as: "s", pipeline: [{ $project: { shopName: 1, status: 1, merchant: 1 } }] } },
  { $match: { "s.0": { $exists: true } } },
];

// Clicks (call/directions) inside a window, from the click history.
const clicksBetween = async (a, b) => {
  const rows = await ShopAnalytics.aggregate([
    { $match: { "clickHistory.clickedAt": { $gte: a, $lt: b } } },
    ...existingShopStages(),
    { $unwind: "$clickHistory" },
    { $match: { "clickHistory.clickedAt": { $gte: a, $lt: b } } },
    { $group: { _id: "$clickHistory.buttonType", count: { $sum: 1 } } },
  ]);
  const o = groupToObj(rows);
  return { call: o.call || 0, directions: o.directions || 0 };
};

const seriesFor = (Model, match, field, r, tz) =>
  Model.aggregate([
    { $match: { ...match, [field]: { $gte: r.start, $lte: r.end } } },
    {
      $group: {
        _id: r.bucket === "week"
          ? { $dateToString: { format: "%G-W%V", date: `$${field}`, timezone: tz } }
          : { $dateToString: { format: "%Y-%m-%d", date: `$${field}`, timezone: tz } },
        count: { $sum: 1 },
      },
    },
  ]);

/** Build the list of bucket keys so charts have zero-filled points. */
export const bucketKeys = (r, tz) => {
  const keys = [];
  const fmtDay = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" });
  const isoWeek = (d) => {
    const [y, m, dd] = fmtDay.format(d).split("-").map(Number);
    const t = new Date(Date.UTC(y, m - 1, dd));
    const dow = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - dow);
    const yStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    const wk = Math.ceil(((t - yStart) / DAY + 1) / 7);
    return `${t.getUTCFullYear()}-W${String(wk).padStart(2, "0")}`;
  };
  for (let t = r.start.getTime(); t <= r.end.getTime() + 1; t += DAY) {
    const k = r.bucket === "week" ? isoWeek(new Date(t)) : fmtDay.format(new Date(t));
    if (keys[keys.length - 1] !== k) keys.push(k);
  }
  const last = r.bucket === "week" ? isoWeek(r.end) : fmtDay.format(r.end);
  if (keys[keys.length - 1] !== last) keys.push(last);
  return keys;
};

export const getDashboardOverview = async (req, res) => {
  try {
    const tz = isValidTz(req.query.tz) ? req.query.tz : "UTC";
    let r;
    try { r = resolveRange(req.query); } catch (e) { return res.status(e.status || 400).json({ success: false, message: e.message }); }
    const { start, end, prevStart, prevEnd } = r;
    const endX = new Date(end.getTime() + 1);

    const MERCHANT = { role: "merchant" };
    const CUSTOMER = { role: "user" };

    const [
      shopsByStatus, shopsByDoc, merchantsByStatus, customersTotal, customersActive,
      brands, models, years,
      reviewAgg,
      clicksTotalAgg,
      notificationsTotal,
      newShops, newShopsPrev, newMerchants, newMerchantsPrev, newCustomers, newCustomersPrev,
      newReviews, newReviewsPrev, notifs, notifsPrev,
      clicksCur, clicksPrev,
      sCustomers, sShops, sReviews,
      sClicks,
      topBrands, businessTypes, topShops,
      recentShops, recentUsers, recentReviews, recentNotifs,
      recentRegistrations,
    ] = await Promise.all([
      Shop.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Shop.aggregate([{ $group: { _id: "$documentationStatus", count: { $sum: 1 } } }]),
      User.aggregate([{ $match: MERCHANT }, { $group: { _id: "$status", count: { $sum: 1 } } }]),
      User.countDocuments(CUSTOMER),
      User.countDocuments({ ...CUSTOMER, status: "active" }),
      Brand.countDocuments({}),
      CarModel.countDocuments({}),
      Year.countDocuments({}),
      ShopReview.aggregate([
        { $group: {
          _id: null,
          count: { $sum: 1 },
          avg: { $avg: { $avg: ["$ratings.amenities", "$ratings.communication", "$ratings.valueForMoney", "$ratings.hygiene"] } },
        } },
      ]),
      ShopAnalytics.aggregate([...existingShopStages(), { $group: { _id: null, call: { $sum: "$callButtonClicks" }, directions: { $sum: "$directionsButtonClicks" } } }]),
      Notification.countDocuments({}),
      createdBetween(Shop, {}, start, endX), createdBetween(Shop, {}, prevStart, prevEnd),
      createdBetween(User, MERCHANT, start, endX), createdBetween(User, MERCHANT, prevStart, prevEnd),
      createdBetween(User, CUSTOMER, start, endX), createdBetween(User, CUSTOMER, prevStart, prevEnd),
      createdBetween(ShopReview, {}, start, endX), createdBetween(ShopReview, {}, prevStart, prevEnd),
      createdBetween(Notification, {}, start, endX), createdBetween(Notification, {}, prevStart, prevEnd),
      clicksBetween(start, endX), clicksBetween(prevStart, prevEnd),
      seriesFor(User, CUSTOMER, "createdAt", r, tz),
      seriesFor(Shop, {}, "createdAt", r, tz),
      seriesFor(ShopReview, {}, "createdAt", r, tz),
      ShopAnalytics.aggregate([
        { $match: { "clickHistory.clickedAt": { $gte: start, $lte: end } } },
        ...existingShopStages(),
        { $unwind: "$clickHistory" },
        { $match: { "clickHistory.clickedAt": { $gte: start, $lte: end } } },
        { $group: {
          _id: {
            k: r.bucket === "week"
              ? { $dateToString: { format: "%G-W%V", date: "$clickHistory.clickedAt", timezone: tz } }
              : { $dateToString: { format: "%Y-%m-%d", date: "$clickHistory.clickedAt", timezone: tz } },
            t: "$clickHistory.buttonType",
          },
          count: { $sum: 1 },
        } },
      ]),
      Shop.aggregate([
        { $unwind: "$brands" },
        { $group: { _id: "$brands", count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $limit: 8 },
        { $lookup: { from: Brand.collection.name, localField: "_id", foreignField: "_id", as: "b", pipeline: [{ $project: { name: 1 } }] } },
        { $project: { _id: 0, id: "$_id", name: { $ifNull: [{ $first: "$b.name" }, "—"] }, count: 1 } },
      ]),
      Shop.aggregate([
        { $group: { _id: { $ifNull: ["$businessType", "Other"] }, count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 8 },
        { $project: { _id: 0, name: "$_id", count: 1 } },
      ]),
      // Same numbers as the Shops page Analytics popup: callButtonClicks /
      // directionsButtonClicks of the shop's analytics doc; total = their sum.
      ShopAnalytics.aggregate([
        { $project: { shop: 1, calls: { $ifNull: ["$callButtonClicks", 0] }, directions: { $ifNull: ["$directionsButtonClicks", 0] } } },
        { $addFields: { total: { $add: ["$calls", "$directions"] } } },
        { $match: { total: { $gt: 0 } } },
        ...existingShopStages(),
        { $sort: { total: -1, calls: -1, _id: 1 } },
        { $limit: 5 },
        { $project: { _id: 0, shopId: "$shop", name: { $ifNull: [{ $first: "$s.shopName" }, ""] }, merchantId: { $first: "$s.merchant" }, status: { $first: "$s.status" }, calls: 1, directions: 1, total: 1 } },
      ]),
      Shop.find({}).sort({ createdAt: -1 }).limit(6).select("shopName status createdAt merchant").lean(),
      User.find({ role: { $in: ["user", "merchant"] } }).sort({ createdAt: -1 }).limit(6).select("fullName role createdAt").lean(),
      ShopReview.find({}).sort({ createdAt: -1 }).limit(6).select("shop ratings createdAt").populate("shop", "shopName").lean(),
      Notification.find({}).sort({ createdAt: -1 }).limit(4).select("title audience createdAt").lean(),
      User.aggregate([
        { $match: { role: "merchant" } },
        { $sort: { createdAt: -1 } },
        { $limit: 8 },
        { $lookup: { from: Shop.collection.name, localField: "_id", foreignField: "merchant", as: "s", pipeline: [{ $sort: { createdAt: -1 } }, { $limit: 1 }, { $project: { shopName: 1, status: 1, documentationStatus: 1 } }] } },
        { $project: { _id: 0, id: "$_id", fullName: 1, email: 1, status: 1, createdAt: 1, shop: { $first: "$s" } } },
      ]),
    ]);

    const shopStatus = groupToObj(shopsByStatus);
    const docStatus = groupToObj(shopsByDoc);
    const merchStatus = groupToObj(merchantsByStatus);
    const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
    const rv = reviewAgg[0] || { count: 0, avg: 0 };
    const ct = clicksTotalAgg[0] || { call: 0, directions: 0 };

    const keys = bucketKeys(r, tz);
    const map = (rows) => Object.fromEntries(rows.map((x) => [x._id, x.count]));
    const mc = map(sCustomers), ms = map(sShops), mr = map(sReviews);
    const clickMap = {};
    for (const x of sClicks) { (clickMap[x._id.k] ||= { call: 0, directions: 0 })[x._id.t] = x.count; }
    const series = keys.map((k) => ({
      key: k,
      // Shop and owner are one entity, so registrations = shops + customers.
      customers: mc[k] || 0, shops: ms[k] || 0, reviews: mr[k] || 0,
      calls: clickMap[k]?.call || 0, directions: clickMap[k]?.directions || 0,
    }));

    const activity = [
      ...recentShops.map((s) => ({ type: "shop", title: s.shopName, status: s.status, at: s.createdAt, refId: s._id, merchantId: s.merchant })),
      ...recentUsers.map((u) => ({ type: u.role === "merchant" ? "merchant" : "customer", title: u.fullName, at: u.createdAt, refId: u._id })),
      ...recentReviews.map((v) => {
        const vals = Object.values(v.ratings || {}).filter((n) => typeof n === "number");
        return { type: "review", title: v.shop?.shopName || "—", rating: vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10 : null, at: v.createdAt, refId: v._id };
      }),
      ...recentNotifs.map((n) => ({ type: "notification", title: n.title, audience: n.audience, at: n.createdAt, refId: n._id })),
    ].sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 10);

    return res.status(200).json({
      success: true,
      data: {
        range: { key: req.query.range || "30d", start, end, previousStart: prevStart, previousEnd: prevEnd, bucket: r.bucket, tz },
        kpis: {
          shops: { total: sum(shopStatus), active: shopStatus.active || 0, suspended: shopStatus.suspended || 0, pending: shopStatus.pending || 0, rejected: shopStatus.rejected || 0, new: trend(newShops, newShopsPrev) },
          merchants: { total: sum(merchStatus), active: merchStatus.active || 0, suspended: merchStatus.suspended || 0, pending: merchStatus.pending || 0, new: trend(newMerchants, newMerchantsPrev) },
          customers: { total: customersTotal, active: customersActive, new: trend(newCustomers, newCustomersPrev) },
          catalog: { brands, models, years },
          reviews: { total: rv.count, avgRating: rv.avg ? Math.round(rv.avg * 10) / 10 : 0, new: trend(newReviews, newReviewsPrev) },
          clicks: {
            totalCalls: ct.call, totalDirections: ct.directions,
            calls: trend(clicksCur.call, clicksPrev.call),
            directions: trend(clicksCur.directions, clicksPrev.directions),
          },
          notifications: { total: notificationsTotal, sent: trend(notifs, notifsPrev) },
          pendingDocs: docStatus.unverified || 0,
        },
        charts: {
          series,
          shopsByStatus: ["active", "pending", "suspended", "rejected"].map((s) => ({ name: s, count: shopStatus[s] || 0 })),
          shopsByDocStatus: ["verified", "unverified"].map((s) => ({ name: s, count: docStatus[s] || 0 })),
          topBrands, businessTypes, topShops,
        },
        activity,
        recentRegistrations,
      },
    });
  } catch (error) {
    console.error("Dashboard overview error:", error);
    return res.status(500).json({ success: false, message: "Failed to load dashboard overview" });
  }
};
