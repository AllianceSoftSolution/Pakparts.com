// modules/reviews/review.model.js
import mongoose from "mongoose";

const { Schema } = mongoose;

const ratingsSchema = new Schema(
  {
    amenities: { type: Number, min: 1, max: 5, required: true },
    communication: { type: Number, min: 1, max: 5, required: true },
    valueForMoney: { type: Number, min: 1, max: 5, required: true },
    hygiene: { type: Number, min: 1, max: 5, required: true },
  },
  { _id: false }
);

const shopReviewSchema = new Schema(
  {
    shop: {
      type: Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      index: true,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    ratings: {
      type: ratingsSchema,
      required: true,
    },
    reviewDetail: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
  },
  { timestamps: true }
);

// user can review a shop only once
shopReviewSchema.index({ shop: 1, user: 1 }, { unique: true });
shopReviewSchema.index({ shop: 1, createdAt: -1 });

const ShopReview = mongoose.model("ShopReview", shopReviewSchema);
export default ShopReview;