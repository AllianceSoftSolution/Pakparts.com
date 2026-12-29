/**
 * Orphan cleanup: shops without an existing merchant, and merchants without a shop.
 *
 * DRY RUN (default, read-only):   node scripts/cleanup-orphans.js
 * EXECUTE (deletes, after backup): node scripts/cleanup-orphans.js --execute
 *
 * --execute first writes a JSON backup of every record it will delete to
 * backups/orphans-<timestamp>.json, then deletes, mirroring the existing
 * deleteShop cascade (shop Cloudinary files + shop; merchant avatar + user)
 * and additionally removing records that point at the deleted docs
 * (shop reviews, shop reactions, shop analytics).
 * (c) also removes analytics / reviews / reactions / admin inbox entries whose
 * shop no longer exists (left behind by older deletes).
 */
import "dotenv/config";
import { getAllShopDocumentUrls } from "../src/utils/shopDocuments.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";

import User from "../src/modules/users/user.model.js";
import Shop from "../src/modules/shops/shop.model.js";
import ShopReview from "../src/modules/reviews/shopReview.model.js";
import ShopReaction from "../src/modules/shop-reactions/shopReaction.model.js";
import ShopAnalytics from "../src/modules/shops/shopAnalytics.model.js";
import AdminNotification from "../src/modules/admin-notifications/adminNotification.model.js";
import { ROLES } from "../src/utils/roles.js";

const EXECUTE = process.argv.includes("--execute");
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const isCloudinary = (url) => typeof url === "string" && url.includes("cloudinary.com");
const fmtDate = (d) => (d ? new Date(d).toISOString() : "-");

const main = async () => {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is not set");
  await mongoose.connect(process.env.MONGODB_URI);

  console.log(`\n=== Orphan cleanup (${EXECUTE ? "EXECUTE" : "DRY RUN - nothing will be changed"}) ===`);
  console.log(`Database: ${mongoose.connection.name}\n`);

  // (a) shops whose merchant user doesn't exist (or isn't a merchant)
  const shops = await Shop.find({}).lean();
  const merchantIds = [...new Set(shops.map((s) => String(s.merchant)).filter(Boolean))];
  const existingMerchants = await User.find({
    _id: { $in: merchantIds.filter((id) => mongoose.isValidObjectId(id)) },
    role: ROLES.MERCHANT,
  }).select("_id").lean();
  const existingSet = new Set(existingMerchants.map((u) => String(u._id)));
  const orphanShops = shops.filter((s) => !s.merchant || !existingSet.has(String(s.merchant)));

  // (b) merchant users with no shop
  const shopOwnerSet = new Set(shops.map((s) => String(s.merchant)));
  const merchants = await User.find({ role: ROLES.MERCHANT }).select("-passwordHash").lean();
  const orphanMerchants = merchants.filter((m) => !shopOwnerSet.has(String(m._id)));

  const orphanShopIds = orphanShops.map((s) => s._id);

  // (c) dependents whose shop no longer exists at all
  const allShopIds = new Set(shops.map((s) => String(s._id)));
  const danglingOf = async (Model) =>
    (await Model.find({}).select("_id shop").lean()).filter((d) => !d.shop || !allShopIds.has(String(d.shop)));
  const [danglingAnalytics, danglingReviews, danglingReactions] = await Promise.all([
    danglingOf(ShopAnalytics), danglingOf(ShopReview), danglingOf(ShopReaction),
  ]);
  // inbox entries for missing shops or for shops deleted in (a)
  const orphanShopSet = new Set(orphanShopIds.map(String));
  const danglingInbox = (await AdminNotification.find({ "data.shopId": { $exists: true, $ne: null } }).select("_id data.shopId").lean())
    .filter((n) => !allShopIds.has(String(n.data.shopId)) || orphanShopSet.has(String(n.data.shopId)));
  const orphanMerchantIds = orphanMerchants.map((m) => m._id);

  // dependent records
  const [shopReviews, shopReactions, shopAnalytics, merchantReviews, merchantReactions] =
    await Promise.all([
      ShopReview.find({ shop: { $in: orphanShopIds } }).lean(),
      ShopReaction.find({ shop: { $in: orphanShopIds } }).lean(),
      ShopAnalytics.find({ shop: { $in: orphanShopIds } }).lean(),
      ShopReview.find({ user: { $in: orphanMerchantIds } }).lean(),
      ShopReaction.find({ user: { $in: orphanMerchantIds } }).lean(),
    ]);

  console.log(`(a) Shops without an existing merchant: ${orphanShops.length}`);
  orphanShops.forEach((s, i) => {
    const sid = String(s._id);
    const files = getAllShopDocumentUrls(s);
    const analytics = shopAnalytics.find((a) => String(a.shop) === sid);
    console.log(
      `  ${i + 1}. ${sid}  "${s.shopName}"  status=${s.status}  createdAt=${fmtDate(s.createdAt)}  merchantRef=${s.merchant || "-"}`
    );
    console.log(
      `     reviews=${shopReviews.filter((r) => String(r.shop) === sid).length}  reactions=${shopReactions.filter((r) => String(r.shop) === sid).length}  analytics=${analytics ? `yes (${analytics.totalClicks || 0} clicks, ${analytics.clickHistory?.length || 0} history)` : "no"}`
    );
    console.log(`     files=${files.length} (${files.filter(isCloudinary).length} on Cloudinary)`);
    files.forEach((f) => console.log(`       - ${f}`));
  });

  console.log(`\n(b) Merchant users without a shop: ${orphanMerchants.length}`);
  orphanMerchants.forEach((m, i) => {
    const mid = String(m._id);
    console.log(
      `  ${i + 1}. ${mid}  "${m.fullName}"  <${m.email}>  status=${m.status}  createdAt=${fmtDate(m.createdAt)}  lastLogin=${fmtDate(m.lastLoginAt)}`
    );
    console.log(
      `     reviewsWritten=${merchantReviews.filter((r) => String(r.user) === mid).length}  reactions=${merchantReactions.filter((r) => String(r.user) === mid).length}  avatar=${m.avatar ? (isCloudinary(m.avatar) ? "cloudinary" : "external") : "none"}`
    );
  });

  console.log(`\n(c) Records pointing at a missing shop: analytics=${danglingAnalytics.length} reviews=${danglingReviews.length} reactions=${danglingReactions.length} inbox=${danglingInbox.length}`);
  danglingAnalytics.forEach((a) => console.log(`     analytics ${a._id} -> missing shop ${a.shop}`));

  console.log("\nDependent records that would be deleted:");
  console.log(`  shop reviews:     ${shopReviews.length + merchantReviews.length}`);
  console.log(`  shop reactions:   ${shopReactions.length + merchantReactions.length}`);
  console.log(`  shop analytics:   ${shopAnalytics.length}`);
  console.log("  notifications:    0 (notifications are admin broadcasts, not linked to merchants/shops)");

  if (!EXECUTE) {
    console.log("\nDRY RUN complete. Nothing was changed.");
    console.log("To delete the records above run:  node scripts/cleanup-orphans.js --execute\n");
    await mongoose.disconnect();
    return;
  }

  // ---------- EXECUTE ----------
  const backupDir = path.resolve(__dirname, "../backups");
  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupFile = path.join(backupDir, `orphans-${stamp}.json`);
  fs.writeFileSync(
    backupFile,
    JSON.stringify(
      {
        createdAt: new Date().toISOString(),
        database: mongoose.connection.name,
        orphanShops,
        orphanMerchants,
        shopReviews: [...shopReviews, ...merchantReviews],
        shopReactions: [...shopReactions, ...merchantReactions],
        shopAnalytics,
        dangling: {
          analytics: await ShopAnalytics.find({ _id: { $in: danglingAnalytics.map((d) => d._id) } }).lean(),
          reviews: await ShopReview.find({ _id: { $in: danglingReviews.map((d) => d._id) } }).lean(),
          reactions: await ShopReaction.find({ _id: { $in: danglingReactions.map((d) => d._id) } }).lean(),
          inbox: await AdminNotification.find({ _id: { $in: danglingInbox.map((d) => d._id) } }).lean(),
        },
      },
      null,
      2
    )
  );
  console.log(`\nBackup written: ${backupFile}`);

  // Cloudinary cleanup (same approach as shop.controller deleteShop)
  const { deleteFromCloudinary, extractPublicId } = await import("../src/services/cloudinary.service.js");
  const cloudFiles = [
    ...orphanShops.flatMap((s) => getAllShopDocumentUrls(s)),
    ...orphanMerchants.map((m) => m.avatar),
  ].filter(isCloudinary);
  const results = await Promise.allSettled(
    cloudFiles.map(async (url) => {
      const publicId = extractPublicId(url);
      if (publicId) await deleteFromCloudinary(publicId);
    })
  );
  console.log(`Cloudinary files: ${results.filter((r) => r.status === "fulfilled").length}/${cloudFiles.length} deleted`);

  const reviewIds = [...shopReviews, ...merchantReviews].map((r) => r._id);
  const reactionIds = [...shopReactions, ...merchantReactions].map((r) => r._id);
  const del = await Promise.all([
    ShopReview.deleteMany({ _id: { $in: reviewIds } }),
    ShopReaction.deleteMany({ _id: { $in: reactionIds } }),
    ShopAnalytics.deleteMany({ shop: { $in: orphanShopIds } }),
    Shop.deleteMany({ _id: { $in: orphanShopIds } }),
    User.deleteMany({ _id: { $in: orphanMerchantIds }, role: ROLES.MERCHANT }),
    ShopAnalytics.deleteMany({ _id: { $in: danglingAnalytics.map((d) => d._id) } }),
    ShopReview.deleteMany({ _id: { $in: danglingReviews.map((d) => d._id) } }),
    ShopReaction.deleteMany({ _id: { $in: danglingReactions.map((d) => d._id) } }),
    AdminNotification.deleteMany({ _id: { $in: danglingInbox.map((d) => d._id) } }),
  ]);
  console.log(
    `Deleted: reviews=${del[0].deletedCount} reactions=${del[1].deletedCount} analytics=${del[2].deletedCount} shops=${del[3].deletedCount} merchants=${del[4].deletedCount} dangling analytics/reviews/reactions/inbox=${del[5].deletedCount}/${del[6].deletedCount}/${del[7].deletedCount}/${del[8].deletedCount}\n`
  );
  await mongoose.disconnect();
};

main().catch(async (err) => {
  console.error("cleanup-orphans failed:", err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
