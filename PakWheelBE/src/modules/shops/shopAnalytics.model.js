// shop-analytics.model.js
import mongoose from "mongoose";

const { Schema } = mongoose;

const shopAnalyticsSchema = new Schema(
  {
    shop: {
      type: Schema.Types.ObjectId,
      ref: "Shop",
      required: true,
      unique: true,
      index: true,
    },

    // Button click tracking
    callButtonClicks: {
      type: Number,
      default: 0,
      min: 0,
    },

    directionsButtonClicks: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Click history (optional - for detailed analytics)
    clickHistory: [
      {
        buttonType: {
          type: String,
          enum: ["call", "directions"],
          required: true,
        },
        clickedAt: {
          type: Date,
          default: Date.now,
          index: true,
        },
        userRole: {
          type: String,
          enum: ["customer", "guest"], // Only track non-merchants
          default: "guest",
        },
      },
    ],

    // Summary stats
    totalClicks: {
      type: Number,
      default: 0,
      min: 0,
    },

    lastClickedAt: {
      type: Date,
      index: true,
    },
  },
  { 
    timestamps: true,
    // Auto-calculate totalClicks whenever document changes
  }
);

// ✅ Middleware to calculate totalClicks
shopAnalyticsSchema.pre("save", function (next) {
  this.totalClicks = this.callButtonClicks + this.directionsButtonClicks;
  if (this.callButtonClicks > 0 || this.directionsButtonClicks > 0) {
    this.lastClickedAt = new Date();
  }
//   next();
});

const ShopAnalytics = mongoose.model("ShopAnalytics", shopAnalyticsSchema);

export default ShopAnalytics;
