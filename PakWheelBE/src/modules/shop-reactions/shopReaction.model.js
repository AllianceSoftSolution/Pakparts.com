import mongoose from "mongoose";

const { Schema } = mongoose;

const shopReactionSchema = new Schema(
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
    type: {
      type: String,
      enum: ["like", "dislike"],
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

// ✅ one reaction per user per shop
shopReactionSchema.index({ shop: 1, user: 1 }, { unique: true });

const ShopReaction = mongoose.model("ShopReaction", shopReactionSchema);
export default ShopReaction;