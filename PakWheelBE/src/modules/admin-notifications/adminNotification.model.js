import mongoose from "mongoose";

// Admin-panel inbox (separate from the broadcast `Notification` sent to the apps).
// One document per event, shared by all admins; `readBy` tracks per-admin read state.
export const ADMIN_NOTIFICATION_TYPES = [
  "merchant_registered",
  "shop_created",
  "documents_uploaded",
  "review_created",
  "customer_registered",
];

const adminNotificationSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ADMIN_NOTIFICATION_TYPES, required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    message: { type: String, default: "", trim: true, maxlength: 1000 },
    // Ids / names the panel uses to localise the text and build the link
    data: {
      merchantId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      shopId: { type: mongoose.Schema.Types.ObjectId, ref: "Shop" },
      userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      reviewId: { type: mongoose.Schema.Types.ObjectId },
      name: { type: String, trim: true, maxlength: 200 },
      shopName: { type: String, trim: true, maxlength: 200 },
      sentiment: { type: String, trim: true, maxlength: 20 },
      categories: [{ type: String, trim: true, maxlength: 60 }],
    },
    link: { type: String, default: null },
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

adminNotificationSchema.index({ createdAt: -1 });

const AdminNotification = mongoose.model("AdminNotification", adminNotificationSchema);
export default AdminNotification;
