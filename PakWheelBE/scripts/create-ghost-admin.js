/**
 * Create / update the hidden ("ghost") super admin. Idempotent upsert.
 *
 *   GHOST_ADMIN_EMAIL=... GHOST_ADMIN_PASSWORD=... node scripts/create-ghost-admin.js
 *   node scripts/create-ghost-admin.js --email=... --password=... [--name=...]
 *
 * Credentials are never stored in code or printed. The account gets
 * role=admin, status=active, isEmailVerified=true, isHidden=true, so it is
 * excluded from every admin listing/count/aggregation (see user.model.js).
 * Refuses to convert an existing visible account unless --force is passed.
 */
import "dotenv/config";
import mongoose from "mongoose";
import User, { INCLUDE_HIDDEN } from "../src/modules/users/user.model.js";
import { ROLES } from "../src/utils/roles.js";

const arg = (name) => {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : undefined;
};

export async function upsertGhostAdmin({ email, password, fullName = "Alliance", force = false }) {
  const normalized = String(email || "").toLowerCase().trim();
  if (!/^\S+@\S+\.\S+$/.test(normalized)) throw new Error("A valid email is required");
  if (!password || String(password).length < 8) throw new Error("Password must be at least 8 characters");

  const existing = await User.findOne({ email: normalized }).setOptions(INCLUDE_HIDDEN).select("+isHidden");
  if (existing && !existing.isHidden && !force) {
    throw new Error("A visible account with this email already exists; re-run with --force to convert it");
  }
  const passwordHash = await User.hashPassword(String(password));
  const set = { fullName, passwordHash, role: ROLES.ADMIN, status: "active", isEmailVerified: true, isHidden: true };
  const user = await User.findOneAndUpdate(
    { email: normalized },
    { $set: set, $setOnInsert: { email: normalized } },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  ).setOptions(INCLUDE_HIDDEN);
  return { id: String(user._id), created: !existing };
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (isMain) {
  const email = arg("email") || process.env.GHOST_ADMIN_EMAIL;
  const password = arg("password") || process.env.GHOST_ADMIN_PASSWORD;
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  try {
    if (!uri) throw new Error("MONGODB_URI is not set");
    await mongoose.connect(uri);
    const r = await upsertGhostAdmin({ email, password, fullName: arg("name") || "Alliance", force: process.argv.includes("--force") });
    console.log(`Ghost admin ${r.created ? "created" : "updated"} (id ${r.id}) in database "${mongoose.connection.name}".`);
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error("create-ghost-admin failed:", err.message);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  }
}
