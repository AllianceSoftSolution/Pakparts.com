// src/modules/users/user.model.js
import mongoose from "mongoose";
import bcrypt from "bcrypt";

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      trim: true,
      default: "", // optional (admin can create a shop owner without a name)
    },
    lastName: {
      type: String,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    location: {
      type: String,
      trim: true,
    },
    // ✅ Add avatar/profile image field
    avatar: {
      type: String,
      default: null,
    },
    // ✅ Optional: Store Cloudinary public ID for easy deletion
    avatarPublicId: {
      type: String,
      default: null,
    },
    passwordHash: {
      type: String,
      required: false,
      select: false,
    },
    role: {
      type: String,
      enum: ["admin", "sub-admin", "user", "merchant"],
      default: "user",
      index: true,
    },
    status: {
      type: String,
      enum: ["pending", "active", "suspended", "rejected"],
      default: "pending",
      index: true,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    googleId: {
      type: String,
      default: null,
      sparse: true,
      index: true,
    },
    appleId: {
      type: String,
      default: null,
      sparse: true,
      index: true,
    },
    expoPushToken: {
      type: String,
      default: null,
      sparse: true,
      index: true,
    },
    // "Mark all as read" in the app: notifications created up to this time count as read.
    notificationsReadAllAt: {
      type: Date,
      default: null,
      select: false,
    },
    notificationBadgeCount: {
      type: Number,
      default: 0,
    },
    lastLoginAt: {
      type: Date,
    },
    // Set when an admin resets the password; tokens issued before it are rejected.
    passwordChangedAt: {
      type: Date,
      default: null,
      select: false,
    },
    passwordResetOtp: {
      type: String,
      default: null,
      select: false,
    },
    passwordResetOtpExpiry: {
      type: Date,
      default: null,
      select: false,
    },    // Hidden ("ghost") account: excluded from every query unless the query
    // opts in with .setOptions({ includeHidden: true }). Never sent to clients.
    isHidden: {
      type: Boolean,
      default: false,
      select: false,
    },
  },
  { timestamps: true }
);

/* ---------- Hidden-account filter ----------
 * Every query/aggregation on users skips isHidden accounts by default, so
 * hidden users never appear in admin lists, counts, searches, dashboards,
 * populates or lookups by id. Code that must reach them (auth, the user's
 * own profile) passes { includeHidden: true } via setOptions / aggregate options.
 */
export const INCLUDE_HIDDEN = Object.freeze({ includeHidden: true });
const NOT_HIDDEN = { isHidden: { $ne: true } };
const QUERY_OPS = [
  "find", "findOne", "countDocuments", "distinct",
  "findOneAndUpdate", "findOneAndDelete", "findOneAndReplace",
  "updateOne", "updateMany", "replaceOne", "deleteOne", "deleteMany",
];
userSchema.pre(QUERY_OPS, { document: false, query: true }, function () {
  const opts = this.getOptions();
  const include = opts.includeHidden === true;
  if ("includeHidden" in opts) delete this.options.includeHidden;
  if (!include) this.where(NOT_HIDDEN);
});
// estimatedDocumentCount can't be filtered; count with the filter instead.
userSchema.pre("estimatedDocumentCount", function () {
  throw new Error("Use countDocuments() on User (hidden accounts must be excluded)");
});
userSchema.pre("aggregate", function () {
  const include = this.options?.includeHidden === true;
  if (this.options && "includeHidden" in this.options) delete this.options.includeHidden;
  if (!include) this.pipeline().unshift({ $match: NOT_HIDDEN });
});

userSchema.methods.comparePassword = async function (plainPassword) {
  return bcrypt.compare(plainPassword, this.passwordHash);
};

userSchema.statics.hashPassword = async function (plainPassword) {
  const saltRounds = 10;
  return bcrypt.hash(plainPassword, saltRounds);
};

const User = mongoose.model("User", userSchema);

export default User;