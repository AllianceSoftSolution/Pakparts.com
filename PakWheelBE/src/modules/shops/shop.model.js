// shop.model.js
import mongoose from "mongoose";

const docUrlSchemaType = { type: String, trim: true, maxlength: 500 };
const maxDocFiles = {
  validator: (v) => !Array.isArray(v) || v.length <= 5,
  message: "A maximum of 5 files is allowed per document category.",
};

const { Schema } = mongoose;

// GeoJSON location schema: [lng, lat]
const locationSchema = new Schema(
  {
    type: {
      type: String,
      enum: ["Point"],
      default: "Point",
    },
    coordinates: {
      type: [Number], // [lng, lat]
      required: true,
    },
    formattedAddress: {
      type: String,
      trim: true,
      maxlength: 300,
    },
  },
  { _id: false }
);

const shopSchema = new Schema(
  {
    merchant: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // ✅ MULTI BRANDS (required, min 1)
    brands: [
      {
        type: Schema.Types.ObjectId,
        ref: "Brand",
        required: true,
      },
    ],

    // ✅ MULTI INDUSTRIAL AREAS
    industrialAreas: [
      {
        type: Schema.Types.ObjectId,
        ref: "IndustrialArea",
      },
    ],

    // ✅ MULTI MODELS (car models linked to brands)
    models: [
      {
        type: Schema.Types.ObjectId,
        ref: "CarModel",
      },
    ],

    // ✅ MULTI YEARS (manufacturing years linked to models)
    years: [
      {
        type: Schema.Types.ObjectId,
        ref: "Year",
      },
    ],

    shopName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    businessType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    shortDescription: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    // ✅ contact phone shown in your flows
    contactPhone: {
      type: String,
      trim: true,
      maxlength: 30,
    },

    // optional convenience fields (can keep)
    industrialAreaName: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    fullAddress: {
      type: String,
      trim: true,
      maxlength: 300,
    },

    // ✅ GeoJSON location (+ 2dsphere index)
    location: {
      type: locationSchema,
      required: true,
    },

    // documents (file paths / URLs)
    tradeLicense: { type: String, trim: true, maxlength: 500 },
    nationalId: { type: String, trim: true, maxlength: 500 },
    shopFrontPhoto: { type: String, trim: true, maxlength: 500 },

    // Multiple files per document category. The single fields above mirror the
    // first file (kept for the mobile app and older shops).
    tradeLicenseFiles: { type: [docUrlSchemaType], default: undefined, validate: maxDocFiles },
    nationalIdFiles: { type: [docUrlSchemaType], default: undefined, validate: maxDocFiles },
    shopFrontPhotoFiles: { type: [docUrlSchemaType], default: undefined, validate: maxDocFiles },

    status: {
      type: String,
      enum: ["pending", "active", "suspended", "rejected"],
      default: "pending",
      index: true,
    },

    documentationStatus: {
      type: String,
      enum: ["verified", "unverified"],
      default: "unverified",
      index: true,
    },

    // ✅ admin toggle
    isMostPopular: {
      type: Boolean,
      default: false,
      index: true,
    },

    // ✅ reactions counters (source-of-truth will be ShopReaction later)
    likesCount: { type: Number, default: 0, min: 0 },
    dislikesCount: { type: Number, default: 0, min: 0 },

    // ✅ reviews/ratings aggregates
    reviewCount: { type: Number, default: 0, min: 0 },

    avgAmenitiesRating: { type: Number, default: 0, min: 0, max: 5 },
    avgCommunicationRating: { type: Number, default: 0, min: 0, max: 5 },
    avgValueForMoneyRating: { type: Number, default: 0, min: 0, max: 5 },
    avgHygieneRating: { type: Number, default: 0, min: 0, max: 5 },
  },
  { timestamps: true }
);

// ✅ Enforce at least 1 brand
shopSchema.path("brands").validate(
  (v) => Array.isArray(v) && v.length >= 1,
  "At least one brand is required"
);

// indexes
shopSchema.index({ location: "2dsphere" });
shopSchema.index({ brands: 1 });
shopSchema.index({ industrialAreas: 1 });
shopSchema.index({ models: 1 });
shopSchema.index({ years: 1 });

const Shop = mongoose.model("Shop", shopSchema);
export default Shop;