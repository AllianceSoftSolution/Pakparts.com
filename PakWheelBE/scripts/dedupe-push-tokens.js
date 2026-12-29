// Dedupe Expo push tokens shared by several accounts (one device = one owner).
// Keeps the token on the most recently updated account, clears it on the others.
//
//   node scripts/dedupe-push-tokens.js            # DRY RUN (default) — read-only, prints counts
//   node scripts/dedupe-push-tokens.js --apply    # writes (needs explicit approval for Atlas)
//
// Never prints tokens, emails or the connection string.
import "dotenv/config";
import mongoose from "mongoose";

const APPLY = process.argv.includes("--apply");
const uri = process.env.MONGODB_URI;
if (!uri) { console.error("MONGODB_URI missing"); process.exit(1); }

await mongoose.connect(uri);
const users = mongoose.connection.db.collection("users");
const groups = await users.aggregate([
  { $match: { expoPushToken: { $type: "string", $ne: "" } } },
  { $sort: { updatedAt: -1 } },
  { $group: { _id: "$expoPushToken", ids: { $push: "$_id" }, roles: { $push: "$role" }, n: { $sum: 1 } } },
  { $match: { n: { $gt: 1 } } },
]).toArray();

const toClear = groups.flatMap((g) => g.ids.slice(1));
console.log(JSON.stringify({
  mode: APPLY ? "APPLY" : "DRY-RUN",
  sharedTokens: groups.length,
  accountsOnSharedTokens: groups.reduce((a, g) => a + g.n, 0),
  tokensToClear: toClear.length,
  groups: groups.map((g, i) => ({ group: i + 1, accounts: g.n, rolesNewestFirst: g.roles, keep: String(g.ids[0]), clear: g.ids.slice(1).map(String) })),
}, null, 2));

if (APPLY && toClear.length) {
  const r = await users.updateMany({ _id: { $in: toClear } }, { $set: { expoPushToken: null } });
  console.log(`Cleared expoPushToken on ${r.modifiedCount} account(s).`);
}
await mongoose.disconnect();
